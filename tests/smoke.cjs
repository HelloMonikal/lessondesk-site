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
  let data = [];
  await page.route("**/*", route => {
    const url = route.request().url();
    if (url === "https://api.github.com/repos/HelloMonikal/lessondesk-site/releases?per_page=10") {
      if (data === "network") return route.abort();
      if (data === "timeout") return;
      if (data === "limit") return route.fulfill({ status: 403, json: {} });
      return route.fulfill({ json: data });
    }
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
    await page.getByText(/安装包准备中，发布后/).waitFor();
    assert.equal(await $("#installer").isVisible(), false);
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
    assert.equal(await $("details[open]").count(), 5);
    await $('.actions a[href="#download"]').click();
    assert(page.url().endsWith("#download"));
    await fits();
    await $(".back").click();
    assert(page.url().endsWith("#top"));
    console.log(width + "x" + height, "navigation / lesson / FAQ / layout OK");
  }

  const name = "LessonDesk-1.0.0-alpha.6-arm64.dmg";
  const asset = { name, size: 100000000, state: "uploaded", browser_download_url: releases + "/download/v1/" + name };
  const release = { published_at: "2026-12-15", tag_name: "v1", draft: false, prerelease: true, assets: [asset] };
  data = [{ ...release, draft: true },{ ...release, assets: [
    { ...asset, name: "LessonDesk-x64.dmg" },
    { ...asset, name: "LessonDesk-arm64.dmg.sha256" },
    { ...asset, browser_download_url: "https://example.com/app" },
    { ...asset, size: 0 },
  ]}];
  await page.goto(site);
  await page.getByText(/安装包准备中，发布后/).waitFor();
  assert(await $("#installer").isHidden());
  data = [release];
  await page.goto(site);
  await $("#installer").waitFor();
  assert.equal(await $("#installer").getAttribute("href"), asset.browser_download_url);
  assert.match(await $("#release-state").innerText(), /预发布版 v1/);
  for (const mode of ["network","limit","timeout"]) {
    data = mode;
    await page.goto(site);
    await page.getByText(/暂时无法查询/).waitFor({ timeout: 7500 });
    assert(await $("#installer").isHidden());
    assert(await $("#releases").isVisible());
  }
  console.log("Release filtering / DMG / offline / rate limit / timeout OK");
  const plain = await browser.newPage({ javaScriptEnabled: false, viewport: {width: 390, height: 844} });
  await plain.route("**/*", route => {
    const url = route.request().url();
    if (!url.startsWith(site)) return route.abort();
    const file = path.resolve(root, url.slice(site.length) || "index.html");
    return file.startsWith(root + path.sep) ? route.fulfill({ path: file }) : route.abort();
  });
  await plain.goto(site);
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
