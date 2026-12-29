const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const origin = "https://zzclass.cc";
const root = path.resolve(__dirname, "../docs");

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    const events = [],
      errors = [];
    let enabled = false,
      day = "2026-01-01";
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      document.addEventListener("click", (e) => {
        if (e.target.closest("a")) e.preventDefault();
      });
    });
    await page.route("**/*", (r) => {
      const req = r.request();
      const url = new URL(req.url());
      if (url.origin !== origin) return r.abort();
      if (url.pathname.startsWith("/_ldstats/")) {
        const h = req.headers();
        if (h.referer || h.cookie || url.search)
          errors.push("unexpected metadata");
        if (url.pathname === "/_ldstats/status.json")
          return r.fulfill({ json: { enabled, day } });
        if (
          h.origin !== origin ||
          req.method() !== "POST" ||
          url.pathname !== "/_ldstats/event"
        )
          errors.push("unexpected request " + h.origin);
        events.push(req.postData());
        return r.fulfill({ status: 204 });
      }
      const file = path.join(
        root,
        url.pathname === "/" ? "index.html" : url.pathname,
      );
      return file.startsWith(root + path.sep) && fs.existsSync(file)
        ? r.fulfill({ path: file })
        : r.abort();
    });
    page.setDefaultTimeout(4500);
    const wait = async (code) => {
      for (let i = 0; i < 80 && !events.includes(code); i++)
        await page.waitForTimeout(25);
      assert(events.includes(code), JSON.stringify({ code, events, errors }));
    };
    await page.goto(origin);
    await page.click("#installer");
    assert.deepEqual(events, []);
    enabled = true;
    await page.goto(origin + "/?q=never-send");
    await wait("home|new");
    await page.click("#installer");
    await wait("mac");
    await page.click("#installer-win");
    await wait("win");
    await page.goto(origin + "/resources.html?lesson=words");
    await wait("shelf|0");
    await page.locator(".resource-actions a[download]").first().click();
    await wait("words");
    await page.click(".resource-actions button");
    await wait("preview");
    day = "2026-01-10";
    await page.goto(origin + "/resources.html?lesson=daily");
    await wait("daily");
    await wait("shelf|7");
    await page.goto(origin);
    await wait("home|0");
    await page.click("#usage-toggle");
    await page.click("#installer-win");
    await page.reload();
    await page.click("#installer");
    assert.deepEqual(
      await page.evaluate(() =>
        Object.keys(localStorage).filter((k) => k.startsWith("ld.metrics")),
      ),
      ["ld.metrics.off"],
    );
    assert.deepEqual(events, [
      "home|new",
      "mac",
      "win",
      "shelf|0",
      "words",
      "preview",
      "shelf|7",
      "daily",
      "home|0",
    ]);
    await page.click("#usage-toggle");
    await page.addInitScript(() =>
      Object.defineProperty(navigator, "globalPrivacyControl", { value: true }),
    );
    await page.reload();
    assert(await page.isDisabled("#usage-toggle"));
    const count = events.length;
    await page.click("#installer");
    await page.waitForTimeout(120);
    assert.equal(events.length, count);
    assert.deepEqual(errors, []);
    console.log(
      "PASS anonymous page gaps, download clicks, preview, series, opt-out and GPC",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
