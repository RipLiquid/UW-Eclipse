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
const hdsb = "https://hdsb.elearningontario.ca";
const channel = process.argv.includes("--edge") ? "msedge" : process.env.UW_ECLIPSE_EXTENSION_BROWSER || "chromium";
const demo = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>MATH 137 — demonstration course</title>
<style>
*{box-sizing:border-box}body{margin:0;background:white;color:#202122;font:17px "Segoe UI",Arial,sans-serif}
a{color:#006fbf;text-decoration:none}.menu-bar{border-bottom:1px solid #d0d5dc}
.course-bar{height:76px;display:flex;align-items:center;gap:20px;max-width:1152px;margin:auto;padding:0 20px}
.brand{font-size:24px;font-weight:700;letter-spacing:-.6px;line-height:.95;white-space:nowrap;text-align:center}.brand span{display:block;font-size:20px;margin-top:2px}
.bar-divider{width:1px;height:36px;background:var(--d2l-theme-border-color-standard,#d0d5dc)}
.course-name{font-size:24px;font-weight:400}
.demo-label{margin-left:auto;color:var(--d2l-theme-text-color-static-subtle,#49515a);font-size:14px}
nav{max-width:1152px;margin:auto;display:flex;gap:28px;padding:18px 20px;border-bottom:0;font-size:17px}
main{display:grid;grid-template-columns:296px minmax(0,1fr);max-width:1152px;margin:auto;align-items:start}
aside{padding:24px 24px 20px;border-right:1px solid #d0d5dc;background:#f6f7f8;min-height:640px}
.search-wrap{position:relative;margin-bottom:20px}.search-wrap::after{content:"";position:absolute;right:15px;top:13px;width:12px;height:12px;border:2px solid var(--d2l-theme-icon-color-standard,#494c4e);border-radius:50%}
.search-wrap::before{content:"";position:absolute;right:11px;top:26px;width:8px;height:2px;background:var(--d2l-theme-icon-color-standard,#494c4e);transform:rotate(45deg)}
.d2l-input{height:42px;padding:0 38px 0 14px;border:1px solid #bbc5d0;border-radius:6px;width:100%;font:inherit}
.quick-links{margin:4px 0 26px;display:grid;gap:0}
.quick-links a{display:flex;gap:14px;align-items:center;padding:13px 0;color:inherit}
.quick-icon{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;color:var(--d2l-theme-icon-color-standard,#494c4e);font-size:20px}
.tree{margin:0;padding:0;list-style:none}.tree li{padding:0;margin:0;border-top:1px solid #d0d5dc}
.tree a{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:16px 0;font-size:16px;text-decoration:none}
.tree .nested a{padding-left:16px}
.tree .d2l-le-TreeAccordionItem-Selected{margin-inline:-24px;padding-inline:24px;border-color:transparent}
.tree .d2l-le-TreeAccordionItem-Selected a{padding-inline:16px;margin-inline:-24px;padding-left:40px}
.done{font-size:22px;font-weight:600;color:var(--d2l-theme-icon-color-standard,#494c4e)}
section{padding:26px 30px 32px}
.title-line{display:flex;justify-content:space-between;align-items:center;margin-bottom:30px}
h1{font-size:37px;line-height:1.12;font-weight:500;margin:0}
.print-link{font-size:15px;font-weight:600;display:inline-flex;gap:7px;align-items:center}
.d2l-button{font:inherit;font-weight:600;font-size:15px;padding:11px 20px;border:1px solid #ccd4dd;background:#e3e9f1;border-radius:6px;display:inline-flex;gap:10px;align-items:center}
.progress-block{margin:26px 0 20px}.progress-track{height:18px;padding:3px;border:1px solid var(--d2l-theme-border-color-standard,#cdd5dc);background:var(--d2l-theme-background-color-interactive-secondary-default,#e3e9f1);border-radius:5px}
.progress-fill{height:100%;width:100%;background:var(--d2l-theme-background-color-interactive-primary-default,#006fbf);border-radius:3px}
.progress-caption{text-align:center;margin-top:9px;font-size:16px}
.d2l-datalist-item{padding:17px 0;border-top:1px solid #d0d5dc;display:flex;align-items:flex-start;justify-content:space-between;gap:24px}
.topic-link{font-size:19px;font-weight:400}
.file-type{display:flex;align-items:center;gap:9px;font-size:14px;margin-top:9px}
.doc-icon{display:inline-block;width:13px;height:17px;border:2px solid var(--d2l-theme-icon-color-standard,#494c4e);border-radius:2px;position:relative}
.doc-icon::after{content:"";position:absolute;top:4px;left:2px;right:2px;height:1px;background:var(--d2l-theme-icon-color-standard,#494c4e);box-shadow:0 4px 0 var(--d2l-theme-icon-color-standard,#494c4e)}
</style></head><body>
<header class="d2l-navigation-s menu-bar"><div class="course-bar"><span class="brand">WATERLOO<span>LEARN</span></span><span class="bar-divider"></span><span class="course-name">MATH 137 – Calculus 1</span><span class="demo-label">Demonstration course</span></div></header>
<div class="d2l-navigation-s menu-bar"><nav aria-label="Course navigation"><span>Course Home</span><span>Content</span><span>Grades</span><span>Connect</span><span>Submit</span><span>Resources</span><span>Help</span></nav></div>
<main><aside class="d2l-twopanelselector-side">
<div class="search-wrap"><input class="d2l-input" aria-label="Search topics" placeholder="Search Topics"></div>
<div class="quick-links"><a href="#overview"><span class="quick-icon" aria-hidden="true">▤</span>Overview</a><a href="#bookmarks"><span class="quick-icon" aria-hidden="true">◇</span>Bookmarks</a><a href="#schedule"><span class="quick-icon" aria-hidden="true">▦</span>Course Schedule</a></div>
<ul class="tree">
<li class="d2l-le-TreeAccordionItem"><a class="d2l-le-TreeAccordionItem-anchor" href="#toc">Table of Contents <span class="done">✓</span></a></li>
<li class="d2l-le-TreeAccordionItem"><a class="d2l-le-TreeAccordionItem-anchor" href="#resources">Course Resources <span class="done">✓</span></a></li>
<li class="d2l-le-TreeAccordionItem nested"><a class="d2l-le-TreeAccordionItem-anchor" href="#functions">Functions and Graphs <span class="done">✓</span></a></li>
<li class="d2l-le-TreeAccordionItem nested"><a class="d2l-le-TreeAccordionItem-anchor" href="#limits">Limits <span class="done">✓</span></a></li>
<li class="d2l-le-TreeAccordionItem nested"><a class="d2l-le-TreeAccordionItem-anchor" href="#continuity">Continuity <span class="done">✓</span></a></li>
<li class="d2l-le-TreeAccordionItem d2l-le-TreeAccordionItem-Selected nested"><a class="d2l-le-TreeAccordionItem-anchor" href="#derivatives">Derivatives <span class="done">✓</span></a></li>
</ul>
</aside>
<section><div class="title-line"><h1>Derivatives</h1><a class="d2l-link print-link" href="#print">Print</a></div><button class="d2l-button">↓ &nbsp; Download</button>
<div class="progress-block"><div class="progress-track" role="progressbar" aria-label="Topic completion" aria-valuenow="100" aria-valuemin="0" aria-valuemax="100"><div class="progress-fill"></div></div><div class="progress-caption"><strong>100%</strong> &nbsp; 2 of 2 topics complete</div></div>
<div class="d2l-datalist-item"><div><a class="d2l-link topic-link" href="#textbook">MATH 137 textbook</a><div class="file-type"><span class="doc-icon" aria-hidden="true"></span> PDF document</div></div><span class="done">✓</span></div>
<div class="d2l-datalist-item"><div><a class="d2l-link topic-link" href="#practice">Derivative practice problems</a><div class="file-type"><span class="doc-icon" aria-hidden="true"></span> PDF document</div></div><span class="done">✓</span></div>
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
    channel, headless: true, viewport: { width: 1280, height: 800 },
    args: ["--disable-extensions-except=" + extension, "--load-extension=" + extension]
  });
  await context.route(origin + "/**", route => route.fulfill({ contentType: "text/html", body: demo }));
  await context.route(hdsb + "/**", route => route.fulfill({
    contentType: "text/html", body: demo.replace("WATERLOO<span>LEARN</span>", "HDSB<span>Brightspace</span>")
  }));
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

async function screenshots(context, popup, page, websiteOnly = false) {
  const directory = path.join(root, "docs", websiteOnly ? "assets" : "store");
  fs.mkdirSync(directory, { recursive: true });
  await popup.locator('input[value="github"]').check();
  await expectTheme(page, "github");
  await page.screenshot({ path: path.join(directory, websiteOnly ? "math137-waterloo-github.png" : "github-dark.png") });
  await popup.locator('input[value="oled"]').check();
  await expectTheme(page, "oled");
  await page.screenshot({ path: path.join(directory, websiteOnly ? "math137-waterloo-oled.png" : "oled-dark.png") });
  if (websiteOnly) {
    for (const mode of ["nord", "dracula", "midnight"]) {
      await popup.locator(`input[value="${mode}"]`).check();
      await expectTheme(page, mode);
      await page.screenshot({ path: path.join(directory, `math137-waterloo-${mode}.png`) });
    }
  }
  await popup.locator('input[value="github"]').check();
  if (websiteOnly) return;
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
    const second = await context.newPage();
    await second.goto(hdsb + "/d2l/le/content/123/Home");
    await expectTheme(second, "github");
    for (const [mode, color] of [["nord", "#2e3440"], ["dracula", "#282a36"], ["midnight", "#10182b"]]) {
      await popup.locator(`input[value="${mode}"]`).check();
      for (const tab of [page, second]) {
        await expectTheme(tab, mode);
        await tab.waitForFunction(value => getComputedStyle(document.documentElement).getPropertyValue("--uw-page").trim() === value, color);
      }
    }
    await popup.locator("#customization summary").click();
    await popup.locator("#background-hex").fill("#142036");
    await popup.locator("#text-hex").fill("#ffffaa");
    await popup.locator("#accent-hex").fill("#aabbff");
    await popup.locator("#apply-accent").click();
    for (const tab of [page, second]) {
      await tab.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue("--uw-page").trim() === "#142036");
      assert.equal(await tab.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--uw-text").trim()), "#ffffaa");
    }
    await popup.locator("#reset-customization").click();
    await second.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue("--uw-page").trim() === "#10182b");
    await popup.locator("#customization summary").click();
    await popup.locator('input[value="github"]').check();
    await expectTheme(second, "github");
    await context.route(hdsb + "/d2l/lp/customwidgets/**", route => route.fulfill({
      contentType: "text/html", body: '<!doctype html><body style="background:white;color:#202122"><p>Tech Support</p></body>'
    }));
    await second.evaluate(() => {
      const widget = document.createElement("div");
      widget.className = "d2l-widget d2l-custom-widget";
      const frame = document.createElement("iframe");
      frame.id = "tech-support";
      frame.src = "/d2l/lp/customwidgets/123/frame/456?d2l_body_type=3";
      widget.append(frame);
      document.body.append(widget);
    });
    async function expectWidgetBackground(color) {
      await second.waitForFunction(expected => {
        const document = window.document.querySelector("#tech-support")?.contentDocument;
        return document?.body && [document.documentElement, document.body]
          .every(element => document.defaultView.getComputedStyle(element).backgroundColor === expected);
      }, color);
    }
    await expectWidgetBackground("rgb(22, 27, 34)");
    await popup.locator('input[value="site"]').check();
    await second.waitForFunction(() => {
      const root = document.querySelector("#tech-support").contentDocument.documentElement;
      return !root.hasAttribute("data-uw-learn-widget") && !root.hasAttribute("data-uw-learn-theme");
    });
    await popup.locator('input[value="github"]').check();
    await expectWidgetBackground("rgb(22, 27, 34)");
    await popup.locator("#customization summary").click();
    // Embedded course materials are opt-in and independent from the shell.
    await context.route(hdsb + "/content/enforced/**", route => route.fulfill({
      contentType: "text/html", body: route.request().url().endsWith("dark.html")
        ? '<!doctype html><body style="background:#111;color:white">Already dark</body>'
        : '<!doctype html><body style="background:white;color:black"><p>Lecture notes</p><svg width="20" height="20"><rect width="20" height="20" fill="red"/></svg></body>'
    }));
    await second.evaluate(() => {
      for (const [id, src, className] of [
        ["light-notes", "https://hdsb.elearningontario.ca/content/enforced/123/light.html", "d2l-iframe-fit-user-content"],
        ["dark-notes", "/content/enforced/123/dark.html", "d2l-iframe-fit-user-content"],
        ["pdf-preview", "/d2l/le/content/123/viewContent/2/View", "d2l-fileviewer-rendered-pdf"]
      ]) {
        const frame = document.createElement("iframe");
        Object.assign(frame, { id, src, className });
        document.body.append(frame);
      }
    });
    const lightNotes = second.frameLocator("#light-notes").locator("html");
    const darkNotes = second.frameLocator("#dark-notes").locator("html");
    await lightNotes.waitFor();
    assert.equal(await lightNotes.getAttribute("data-uw-learn-reader"), null);
    await popup.getByRole("radio", { name: "Reduce glare" }).check();
    await second.waitForFunction(() => getComputedStyle(document.querySelector("#light-notes")).filter === "brightness(0.72)");
    assert.equal(await lightNotes.getAttribute("data-uw-learn-reader"), null);
    await popup.getByRole("radio", { name: "Dark reading" }).check();
    await second.waitForFunction(() => document.querySelector("#light-notes").contentDocument.documentElement.hasAttribute("data-uw-learn-reader"));
    assert.equal(await lightNotes.evaluate(el => getComputedStyle(el).filter), "invert(1) hue-rotate(180deg)");
    assert.equal(await darkNotes.getAttribute("data-uw-learn-reader"), null);
    assert.equal(await second.locator("#pdf-preview").evaluate(el => getComputedStyle(el).filter), "brightness(0.72)");
    assert.equal(await lightNotes.locator("svg").evaluate(el => getComputedStyle(el).filter), "hue-rotate(-180deg) invert(1)");
    await popup.getByRole("radio", { name: "Original appearance" }).check();
    await second.waitForFunction(() => !document.querySelector("#light-notes").contentDocument.documentElement.hasAttribute("data-uw-learn-reader"));
    assert.equal(await second.locator("#pdf-preview").evaluate(el => getComputedStyle(el).filter), "none");
    await popup.getByRole("button", { name: "Purple", exact: true }).click();
    for (const tab of [page, second]) {
      await tab.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue("--uw-link").trim() === "#b392f0");
    }
    await popup.locator("#accent-hex").fill("invalid");
    assert.equal(await popup.locator("#apply-accent").isDisabled(), true);
    await popup.locator("#accent-hex").fill("#000000");
    assert.match(await popup.locator("#accent-feedback").innerText(), /Adjusted to/);
    await popup.locator("#apply-accent").click();
    await popup.waitForFunction(async () => (await chrome.storage.local.get("appearance")).appearance?.accent === "#000000");
    await page.waitForFunction(() => document.documentElement.style.getPropertyValue("--uw-custom-accent") !== "#b392f0");
    const adjustedAccent = await page.evaluate(() => document.documentElement.style.getPropertyValue("--uw-custom-accent"));
    assert.notEqual(adjustedAccent, "#000000");
    await popup.locator("#high-contrast").check();
    await page.waitForFunction(() => document.documentElement.getAttribute("data-uw-learn-contrast") === "high");
    await popup.locator('input[value="oled"]').check();
    await expectTheme(page, "oled");
    await expectTheme(second, "oled");
    await expectWidgetBackground("rgb(16, 16, 16)");
    await second.goto(hdsb + "/d2l/lms/quizzing/user/quiz_attempt.d2l");
    await expectTheme(second, null);
    await second.goto(hdsb + "/d2l/login?sessionExpired=0");
    await expectTheme(second, null);
    await second.goto(hdsb + "/d2l/home");
    await expectTheme(second, "oled");
    await page.reload();
    await expectTheme(page, "oled");
    assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue("--uw-custom-accent")), adjustedAccent);
    assert.equal(await page.locator("html").getAttribute("data-uw-learn-contrast"), "high");
    await page.goto(origin + "/d2l/lms/quizzing/user/quiz_attempt.d2l");
    await expectTheme(page, null);
    assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue("--uw-custom-accent")), "");
    assert.equal(await page.locator("html").getAttribute("data-uw-learn-contrast"), null);
    await page.goto(origin + "/d2l/home");
    await expectTheme(page, "oled");
    await popup.reload();
    await popup.waitForFunction(() => document.querySelector('input[name="mode"]:checked')?.value === "oled");
    assert.equal(await popup.locator("#accent-hex").inputValue(), "#000000");
    assert.equal(await popup.locator("#high-contrast").isChecked(), true);
    await popup.locator("#customization summary").click();
    await popup.getByRole("button", { name: "Reset customization" }).click();
    await page.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue("--uw-link").trim() === "#58a6ff");
    assert.equal(await page.locator("html").getAttribute("data-uw-learn-contrast"), null);
    await popup.locator('input[value="site"]').check();
    await expectTheme(page, null);
    await expectTheme(second, null);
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
    if (process.argv.includes("--screenshots") || process.argv.includes("--website-previews")) {
      await screenshots(context, upgradedPopup, upgraded, process.argv.includes("--website-previews"));
    }
    console.log(`Real ${channel} extension fresh install, storage, customization, reading modes, exclusions, reload and V2.4 upgrade passed`);
  } finally {
    if (context) await context.close();
    fs.rmSync(temp, { recursive: true, force: true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
