const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const root = path.resolve(__dirname, "../docs");
const site = "https://hellomonikal.github.io/lessondesk-site/";
const releases = "https://github.com/HelloMonikal/lessondesk-site/releases";
const screenshots = process.env.LESSONDESK_SCREENSHOTS;
const shot = async (target, name, options = {}) => {
  if (!screenshots) return;
  fs.mkdirSync(screenshots, { recursive: true });
  await target.screenshot({ path: path.join(screenshots, name + ".png"), ...options });
};

async function run(browser) {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.setDefaultTimeout(3500);
  page.on("pageerror", error => errors.push(error.message));
  const fallback = "1.0.0-beta.1.6";
  const primary = suffix => "https://dl.zzclass.cc/LessonDesk-" + fallback + "-" + suffix;
  async function verifyLinks(target) {
    const download = await target.locator("#download").evaluate((node) => ({
      top: node.getBoundingClientRect().top + scrollY,
      bottom: node.getBoundingClientRect().bottom + scrollY,
    }));
    const guideTop = await target
      .locator("#install-guide")
      .evaluate((node) => node.getBoundingClientRect().top + scrollY);
    const featuresTop = await target
      .locator("#features")
      .evaluate((node) => node.getBoundingClientRect().top + scrollY);
    const heroTop = await target
      .locator(".hero")
      .evaluate((node) => node.getBoundingClientRect().top + scrollY);
    assert.equal(download.top, heroTop);
    assert.equal(await target.locator("#download.hero").count(), 1);
    assert(guideTop < featuresTop, "安装必读应在产品功能之前");
    assert(guideTop >= download.bottom && guideTop - download.bottom <= 80,
      "安装必读应紧跟首屏标题区");
    assert.equal(await target.locator('a[href="#download"]').count(), 0);
    assert.match(
      await target.locator('#nav a[href="./resources.html"]').innerText(),
      /教学资源\s*（自用课件）/,
    );
    assert.deepEqual(
      (await target.locator(".hero .actions .btn").allInnerTexts()).map((text) =>
        text.replace(/\s+/g, " ").trim()),
      ["下载 Mac 版", "下载 Windows 版", "体验示例课"],
    );
    const direct = target.locator("[data-download-auto]");
    const expectedPlatform = await target.evaluate(() =>
      /Windows/i.test(navigator.userAgent) &&
      document.querySelector("[data-download-auto]")?.dataset.download === "win"
        ? "x64.exe"
        : "arm64.dmg");
    if (await direct.first().getAttribute("data-download"))
      assert.equal(
        await direct.first().getAttribute("data-download"),
        expectedPlatform === "x64.exe" ? "win" : "mac",
      );
    assert.equal(await direct.count(), 2);
    for (let i = 0; i < 2; i++)
      assert.equal(await direct.nth(i).getAttribute("href"), primary(expectedPlatform));
    for (const [id, suffix] of [["#installer","arm64.dmg"],["#installer-win","x64.exe"]]) {
      const link = target.locator(id);
      assert(await link.isVisible());
      assert.equal(await link.getAttribute("href"), primary(suffix));
    }
    assert((await target.locator("#release-state").innerText()).endsWith("v" + fallback));
    assert.equal(await target.locator('a[href*="pan.quark.cn"]').count(), 0);
    const guide = target.locator("#install-guide");
    assert(await guide.isVisible());
    assert.equal(await guide.getAttribute("href"), "https://my.feishu.cn/wiki/LdEMwWwzLiNNWrkoynDcSdiB6Hd");
    assert.equal(await target.locator('script[data-cf-beacon]').count(), 1);
    const plans = await target.locator("#plans").innerText();
    assert.match(plans, /50 份个人课件和 5 本教材/);
    assert.match(plans, /¥49\s*一次买断 V1/);
    assert.doesNotMatch(plans, /月付|¥69|¥99/);
  }
  await page.route("**/*", route => {
    const url = route.request().url();
    if (url === "https://static.cloudflareinsights.com/beacon.min.js")
      return route.fulfill({ status: 200, contentType: "application/javascript", body: "" });
    if (url.startsWith(site)) {
      const name = url.slice(site.length) || "index.html";
      const file = path.resolve(root, name);
      if (file.startsWith(root + path.sep) && fs.existsSync(file)) return route.fulfill({ path: file });
    }
    errors.push(url);
    return route.abort();
  });
  const $ = selector => page.locator(selector);
  for (const [width, height] of [[1440,900],[1024,768],[768,1024],[390,844],[320,640]]) {
    await page.setViewportSize({ width, height });
    await page.goto(site);
    await verifyLinks(page);
    await shot($("#download"), "download-" + width);
    assert.equal(await $("#releases").getAttribute("href"), releases);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].filter(a => !document.querySelector(a.hash)).map(a => a.hash)), []);
    assert(await page.evaluate(() => [...document.images].every(i => i.complete && i.naturalWidth > 0)));
    const fits = async () => assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "overflow at " + width);
    await fits();
    await shot(page, "home-" + width);
    if ([1440,390].includes(width)) await shot(page, "page-" + width, {fullPage:true});
    if (width < 760) {
      await $(".toggle").focus();
      await page.keyboard.press("Enter");
      assert(await $("#nav").isVisible());
      assert(await $("#nav a").first().evaluate(a => a === document.activeElement));
      await page.keyboard.press("Escape");
      assert(await $("#nav").isHidden());
      await $(".toggle").click();
    }
    await $('#nav a[href="#demo"]').click();
    assert(page.url().endsWith("#demo"));
    await $('[data-open="2"]').click();
    await $(".quiz button").first().click();
    assert.match(await $("#feedback").innerText(), /再试/);
    await $(".quiz button").nth(1).click();
    await $('[data-page="1"]').click();
    await $('[data-page="2"]').click();
    assert.match(await $("#feedback").innerText(), /答对/);
    await fits();
    if ([1024,390].includes(width)) await shot($(".window"), "quiz-" + width);
    await $("#forward").click();
    assert.match(await $("#note").innerText(), /会用/);
    assert.match(await $("#count").innerText(), /3 \/ 8/);
    await $("#forward").click();
    assert.match(await $("#count").innerText(), /4 \/ 8/);
    assert.match(await $("#next-lesson").innerText(), /第 5 课/);
    await $("#forward").click();
    assert(await $("#prepare").isVisible());
    await $("#forward").click();
    assert(await $(".slide").first().isVisible());
    await $("#restart").click();
    await $('[data-step="2"]').click();
    assert.match(await $("#count").innerText(), /3 \/ 8/);
    for (const item of await $("summary").all()) await item.click();
    assert.equal(await $("details[open]").count(), 6);
    await $("#activation summary").click();
    await $('a[href="#activation"]').click();
    await $("#activation[open]").waitFor();
    if ([1440,390].includes(width)) await shot($("#plans"), "plans-" + width);
    await fits();
    await $(".back").click();
    assert(page.url().endsWith("#top"));
    console.log(width + "x" + height, "navigation / lesson / FAQ / layout OK");
  }

  await page.addInitScript(() =>
    Object.defineProperty(navigator, "userAgent", {
      value: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0",
    }),
  );
  await page.goto(site);
  assert.equal(
    await $(".site-header [data-download-auto]").getAttribute("href"),
    primary("x64.exe"),
  );
  assert.equal(
    await $(".site-header [data-download-auto]").getAttribute("data-download"),
    "win",
  );
  console.log("Windows user-agent picks the EXE download");

  const plain = await browser.newPage({ javaScriptEnabled: false, viewport: {width: 390, height: 844} });
  await plain.route("**/*", route => {
    const url = route.request().url();
    if (!url.startsWith(site)) return route.abort();
    const file = path.resolve(root, url.slice(site.length) || "index.html");
    return file.startsWith(root + path.sep) ? route.fulfill({ path: file }) : route.abort();
  });
  await plain.goto(site);
  await verifyLinks(plain);
  assert(await plain.locator("#nav").isVisible());
  assert(await plain.locator("#lesson").isHidden());
  assert.equal(await plain.locator("#releases").getAttribute("href"), releases);
  console.log("No-JavaScript navigation and Releases fallback OK");
  assert.deepEqual(errors, []);
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try { await run(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
