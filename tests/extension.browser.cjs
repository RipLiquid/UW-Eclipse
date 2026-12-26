"use strict";

const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { createHash, generateKeyPairSync } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright-core");

const root = path.resolve(__dirname, "..");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "uw-eclipse-extension-"));
const extension = path.join(temp, "extension");
const profile = path.join(temp, "profile");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json")));
const assets = [...new Set([
  "manifest.json", manifest.action.default_popup, "popup.css", "popup.js",
  ...Object.values(manifest.icons),
  ...manifest.content_scripts.flatMap(script => [...(script.css || []), ...(script.js || [])])
])];
const key = generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "der" });
const extensionId = createHash("sha256").update(key).digest("hex").slice(0, 32).replace(/./g, digit => String.fromCharCode(97 + parseInt(digit, 16)));
const origin = "https://learn.uwaterloo.ca";
const demo = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Course content — demo</title>
<style>
*{box-sizing:border-box}body{margin:0;background:white;color:#202122;font:18px Arial,sans-serif}
.d2l-navigation-s{padding:28px 60px;border-bottom:1px solid #d0d5dc}
.brand{font-weight:800;font-size:25px;letter-spacing:-1px}
nav{display:flex;gap:32px;padding:18px 60px;border-bottom:1px solid #d0d5dc}
main{display:grid;grid-template-columns:280px 1fr;max-width:1150px;margin:auto;min-height:650px}
aside{padding:30px 22px;border-right:1px solid #d0d5dc;background:#f6f7f8}
aside a{display:block;padding:18px 0;border-bottom:1px solid var(--d2l-theme-border-color-standard,#d0d5dc)}section{padding:28px 40px}
h1{font-size:38px;font-weight:500;margin:0 0 22px}h2{font-weight:500}a{color:#006fbf}
.d2l-datalist-item{padding:25px 0;border-bottom:1px solid #d0d5dc}
.d2l-button{padding:12px 22px;border:1px solid #ccd4dd;background:#e3e9f1;border-radius:7px}
.d2l-input{padding:10px;border:1px solid #bbc5d0;border-radius:6px;width:100%}
small{font-size:15px}.demo-label{font-size:13px;float:right;letter-spacing:.05em}
</style></head><body>
<header class="d2l-navigation-s"><span class="brand">LEARN · Course workspace</span><span class="demo-label">DEMONSTRATION COURSE</span></header>
<nav class="d2l-navigation-s"><span>Course Home</span><span>Content</span><span>Grades</span><span>Connect</span><span>Submit</span><span>Resources</span></nav>
<main><aside class="d2l-twopanelselector-side"><input class="d2l-input" aria-label="Search topics" placeholder="Search topics"><a class="d2l-link" href="#overview">Overview</a><a class="d2l-link" href="#bookmarks">Bookmarks</a><a class="d2l-link" href="#schedule">Course Schedule</a><h2>Table of Contents</h2><a class="d2l-link" href="#week1">Week 1 — Introduction</a><a class="d2l-link" href="#week2">Week 2 — Reading</a><a class="d2l-link vui-selected" href="#week3">Week 3 — Resources</a></aside>
<section><h1>Week 3 — Resources</h1><button class="d2l-button">Download</button><p>Course learning materials and practice activities.</p>
<div class="d2l-datalist-item"><a class="d2l-link" href="#lecture">Lecture notes</a><p><small>PDF document</small></p></div>
<div class="d2l-datalist-item"><a class="d2l-link" href="#practice">Practice worksheet</a><p><small>Document</small></p></div>
<div class="d2l-datalist-item"><a class="d2l-link" href="#reading">Supplementary reading</a><p><small>Web page</small></p></div>
</section></main></body></html>`;

function install(revision) {
  for (const asset of assets) {
    const destination = path.join(extension, asset);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, revision ? execFileSync("git", ["show", revision + ":" + asset], { cwd: root }) : fs.readFileSync(path.join(root, asset)));
  }
  const installed = JSON.parse(fs.readFileSync(path.join(extension, "manifest.json")));
  installed.key = key.toString("base64");
  fs.writeFileSync(path.join(extension, "manifest.json"), JSON.stringify(installed));
}

async function launch(profilePath = profile) {
  const context = await chromium.launchPersistentContext(profilePath, {
    channel: "chromium", headless: true, viewport: { width: 1280, height: 800 },
    args: ["--disable-extensions-except=" + extension, "--load-extension=" + extension]
  });
  await context.route(origin + "/**", route => route.fulfill({ contentType: "text/html", body: demo }));
  return context;
}

async function expectTheme(page, theme) {
  await page.waitForFunction(value => document.documentElement.getAttribute("data-uw-learn-theme") === value, theme);
}

async function openPopup(context) {
  const page = await context.newPage();
  await page.goto("chrome-extension://" + extensionId + "/popup.html");
  await page.waitForFunction(() => document.querySelector('input[name="mode"]:checked'));
  return page;
}

async function screenshots(context, popup, page) {
  const directory = path.join(root, "docs", "store");
  fs.mkdirSync(directory, { recursive: true });
  await popup.locator('input[value="github"]').check();
  await expectTheme(page, "github");
  await page.screenshot({ path: path.join(directory, "github-dark.png") });
  await popup.locator('input[value="oled"]').check();
  await expectTheme(page, "oled");
  await page.screenshot({ path: path.join(directory, "oled-dark.png") });
  await popup.locator('input[value="github"]').check();
  await popup.locator("#automation").click();
  await popup.getByRole("button", {name: "Scheduled dark mode"}).click();
  await popup.waitForFunction(() => !document.querySelector("#schedule").hidden);
  // A screenshot of the real extension popup in its preview tab, centered for the listing.
  await popup.addStyleTag({ content: "html{background:#0d1117}body{margin:65px 135px 0 auto!important;max-width:320px;zoom:1.17} .listing-copy{position:fixed;left:85px;top:180px;width:430px;font-size:24px;line-height:1.5;color:#aeb9c5} .listing-copy h2{font-size:44px;line-height:1.15;color:#e6edf3;margin:0 0 24px} .listing-copy p{margin:0;font-size:20px}" });
  await popup.evaluate(() => {
    const copy = document.createElement("div");
    copy.className = "listing-copy";
    copy.innerHTML = "<h2>Dark mode,<br>on your schedule.</h2><p>Choose your palette and set the hours that work for you.</p>";
    document.body.append(copy);
  });
  await popup.screenshot({ path: path.join(directory, "appearance-controls.png") });
  const promo = await context.newPage();
  await promo.setViewportSize({ width: 440, height: 280 });
  const icon = fs.readFileSync(path.join(root, "icons", "128.png")).toString("base64");
  await promo.setContent('<html><style>body{margin:0;background:radial-gradient(ellipse at 20% 25%,#203957,#0d1117 70%);color:#e6edf3;font-family:Arial,sans-serif;display:flex;align-items:center;justify-content:center;height:280px;text-align:center}h1{font-size:30px;margin:8px 0}p{font-size:16px;color:#b1bac4;margin:0}img{width:92px;height:92px}</style><body><div><img alt="" src="data:image/png;base64,' + icon + '"><h1>UW Eclipse</h1><p>Dark mode for Waterloo LEARN</p></div></body></html>');
  await promo.screenshot({ path: path.join(directory, "promo-440x280.png") });
  await promo.close();
  await popup.locator("#automation").click();
  await popup.getByRole("button", {name: "Manual", exact: true}).click();
}

(async () => {
  let context;
  try {
    // Install the current release in an empty profile and exercise real Chrome APIs.
    install();
    context = await launch();
    const page = await context.newPage();
    await page.goto(origin + "/d2l/home");
    await expectTheme(page, "github");
    const popup = await openPopup(context);
    assert.equal(await popup.locator('input[value="github"]').isChecked(), true);
    await popup.locator('input[value="oled"]').check();
    await expectTheme(page, "oled");
    await page.reload();
    await expectTheme(page, "oled");
    await page.goto(origin + "/d2l/lms/quizzing/user/quiz_attempt.d2l");
    await expectTheme(page, null);
    await page.goto(origin + "/d2l/home");
    await expectTheme(page, "oled");
    await popup.locator('input[value="site"]').check();
    await expectTheme(page, null);
    await context.close();

    // Start a separate clean V2.4 installation and retain its profile for the upgrade.
    const upgradeProfile = path.join(temp, "upgrade-profile");
    install("3fe0d67");
    context = await launch(upgradeProfile);
    const previous = await openPopup(context);
    await previous.locator('input[value="oled"]').check();
    await previous.waitForFunction(async () => (await chrome.storage.local.get("appearance")).appearance?.mode === "oled");
    await context.close();

    install();
    context = await launch(upgradeProfile);
    const upgraded = await context.newPage();
    await upgraded.goto(origin + "/d2l/home");
    await expectTheme(upgraded, "oled");
    const upgradedPopup = await openPopup(context);
    assert.equal(await upgradedPopup.locator('input[value="oled"]').isChecked(), true);
    assert.equal(await upgradedPopup.evaluate(() => chrome.runtime.getManifest().version), manifest.version);
    if (process.argv.includes("--screenshots")) await screenshots(context, upgradedPopup, upgraded);
    console.log("Real Chromium extension fresh install, storage, theme switching, exclusions, reload and V2.4 upgrade passed");
  } finally {
    if (context) await context.close();
    fs.rmSync(temp, { recursive: true, force: true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
