const { chromium } = require("playwright");
const path = require("node:path"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const root = path.resolve(__dirname, "../test-results/public-preview");
const pages = pathToFileURL(path.join(root, "resources.html")).href;
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      reducedMotion: "reduce",
      acceptDownloads: true,
    });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route(/^https?:/, (r) => {
      errors.push(r.request().url());
      return r.abort();
    });
    const el = (s) => page.locator(s);
    await page.goto(pathToFileURL(path.join(root, "index.html")).href);
    await el('nav a[href="./resources.html"]').click();
    for (const [width, height] of [
      [1440, 940],
      [1024, 768],
      [768, 1024],
      [390, 844],
      [320, 640],
    ]) {
      await page.setViewportSize({ width, height });
      await page.mouse.move(1, 1);
      await el(".material").first().waitFor();
      assert.match(await el(".intro-row h1").innerText(), /自用课件/);
      assert.equal(await el(".material").count(), 5);
      assert(
        await el(".material-cover")
          .first()
          .evaluate(
            (e) =>
              e.offsetWidth > e.parentElement.clientWidth - 2 &&
              e.clientHeight > 120,
          ),
      );
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await page.screenshot({
        path: path.join(root, "..", "resources-" + width + ".png"),
        fullPage: width === 1440,
      });
    }
    await page.setViewportSize({ width: 1024, height: 768 });
    await el('[data-kind="series"]').click();
    assert.equal(await el(".material").count(), 2);
    await el(".material").first().click();
    await el(".notice").waitFor();
    assert.equal(await el(".contents li").count(), 8);
    assert.equal(await el(".shop").count(), 0);
    await page.screenshot({ path: path.join(root, "..", "series.png") });
    assert.equal(
      await el(".detail a, .detail iframe, .detail button").count(),
      0,
    );
    await el("dialog form button").click();
    await el("dialog").waitFor({ state: "hidden" });
    await el(".clear").click();
    await el("#search").fill("课堂找不到的内容");
    assert(await el(".empty").isVisible());
    await el(".clear").click();
    await el("#topic").selectOption("汉字");
    await el("#level").selectOption("零基础");
    await el("#format").selectOption("PDF");
    assert.equal(await el(".material").count(), 1);
    await el(".material").click();
    assert(page.url().endsWith("?lesson=pairs"));
    await page.screenshot({ path: path.join(root, "..", "free.png") });
    const list = await page.evaluate(() => materials.filter((x) => x.files));
    const allowed = ["milk-tea.pptx", "pairs.pdf", "words.bin"];
    assert.deepEqual(
      list.flatMap((x) => x.files.map((f) => f[1])).sort(),
      allowed,
    );
    assert.deepEqual(
      fs.readdirSync(path.resolve(__dirname, "../docs/samples")).sort(),
      allowed,
    );
    for (const item of list) {
      await page.goto(pages + "?lesson=" + item.id);
      await el("#resource-title").waitFor();
      for (const [fmt, file] of item.files) {
        const [download] = await Promise.all([
          page.waitForEvent("download"),
          page.getByText("下载 " + fmt, { exact: true }).click(),
        ]);
        assert(
          fs
            .readFileSync(await download.path())
            .equals(fs.readFileSync(path.join(root, "samples", file))),
        );
        if (fmt === "HTML")
          assert(download.suggestedFilename().endsWith(".html"));
        console.log("download", file);
      }
      if (item.files[0][0] === "HTML") {
        await el(".resource-actions button").click();
        const frame = page.frameLocator("iframe");
        await frame.locator("#root button").first().waitFor();
        assert((await frame.locator("body").innerText()).trim().length > 10);
        await page.screenshot({
          path: path.join(root, "..", "preview-" + item.id + ".png"),
        });
        await el(".player-bar button").click();
        assert.equal(await el("iframe").count(), 0);
      }
    }
    await page.goto(pages + "?lesson=tones");
    await page.evaluate(() => {
      materials.find((m) => m.id === "tones").shop =
        "https://www.xiaohongshu.com/test-only";
      showDetails();
    });
    assert.equal(
      await el(".shop").getAttribute("href"),
      "https://www.xiaohongshu.com/test-only",
    );
    assert.equal(
      await page.evaluate(() =>
        shopUrl("https://xiaohongshu.com.other.example/item"),
      ),
      "",
    );
    await page.goto(pages);
    await page.evaluate(() => {
      window.history.replaceState(null, "", "?lesson=words");
      showDetails();
    });
    await page.getByText("在线试课").click();
    await page.frameLocator("iframe").locator("body").waitFor();
    await page.keyboard.press("Escape");
    await el("dialog").waitFor({ state: "hidden" });
    // Exercise the deployed fetch path, including retry, without external traffic.
    let requests = 0;
    const site = path.resolve(__dirname, "../docs");
    await page.route("https://test.invalid/**", (route) => {
      const name = new URL(route.request().url()).pathname.slice(1);
      if (name === "samples/words.bin" && ++requests === 1)
        return route.fulfill({ status: 503, body: "Unavailable" });
      return route.fulfill({ path: path.join(site, name) });
    });
    await page.route("https://static.cloudflareinsights.com/**", (route) =>
      route.abort(),
    );
    await page.goto("https://test.invalid/resources.html?lesson=words");
    await page.getByText("重新加载").click();
    const [lesson] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("link", { name: "下载 HTML", exact: true }).click(),
    ]);
    assert.equal(lesson.suggestedFilename(), "一字多词·互动汉字课.html");
    assert.deepEqual(
      fs.readFileSync(await lesson.path()),
      fs.readFileSync(path.join(site, "samples/words.bin")),
    );
    await page.getByText("在线试课").click();
    await page.frameLocator("iframe").locator("#root button").first().waitFor();
    assert.equal(requests, 2);
    assert.deepEqual(errors, []);
    console.log(
      "PASS local lesson shelf, preview, downloads, filters, shop, deep links and layout",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
