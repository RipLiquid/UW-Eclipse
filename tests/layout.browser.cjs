"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium, firefox } = require(process.argv[2] || "playwright-core");
const axeScript = process.argv[3];

const root = path.resolve(__dirname, "..");
const css = fs.readFileSync(path.join(root, "theme.css"), "utf8");
const core = fs.readFileSync(path.join(root, "theme-core.js"), "utf8");
const appearance = fs.readFileSync(path.join(root, "appearance.js"), "utf8");
const content = fs.readFileSync(path.join(root, "theme.js"), "utf8");
const definitions = fs.readFileSync(path.join(root, "component-definitions.js"), "utf8");
const fixture = `<!doctype html><html><head><style>
  body { background: white; color: #202122; }
  .ddial_i, .ddial_c, .ddial_c iframe { border: 2px inset #e3e9f1; box-shadow: inset 0 0 0 1px white; }
  .ddial_c { background-image: linear-gradient(white, transparent); }
  .d2l-dialog-mvc .d2l-dialog-inner { background-color: #fff; border: 1px solid #cdd5dc; border-radius: .4rem; box-shadow: 0 2px 12px rgba(86,98,92,.25); box-sizing: border-box; height: 400px; width: 500px; }
  .d2l-grid-container { padding: 16px 0; }
  .d2l-navigation-s-notification .d2l-datalist-container { background: linear-gradient(to bottom, #f9fbff, transparent); }
  .d2l-input { border: 1px solid #cdd5dc; }
  .d2l-htmlblock a { text-decoration: none; }
  .d2l-le-TreeAccordionItem { border-top: 1px solid #e3e9f1; }
  .d2l-column-flip-side, .d2l-column-side-bg { box-shadow: 5px 0 4px -3px #bbb inset; }
  .d2l-sep > hr { border: 0; border-top: 1px solid #e3e9f1; }
  .d2l-table { border-collapse: collapse; background: #fff; }
  .d2l-table td, .d2l-table th { border: 1px solid #cdd5dc; padding: 10px; }
  .d_gh > th, .d_ggl2 > td { background: #f6f7f8; }
  th[scope=row] { background: #fff; }
  .d2l-fileviewer > div { background: #fff; border: 1px solid #cdd5dc; width: 350px; padding: 20px; }
  .d2l-button { background: #e3e9f1; border: 0; padding: 10px; }
  .d2l-page-collapsepane-content, .d2l-page-collapsepane-content-inner { background: #fff; }
  .d2l-twopanelselector-side-bg.d2l-twopanelselector-side-sep { width: 320px; height: 100px; color: #e3e9f1; border-right: 1px solid currentColor; }
  .vui-selected { background: #e3e9f1; }
  .d2l-datalist-item { border-top: 1px solid #cdd5dc; }
  .d2l-datalist-no-padding > li:first-child { border-top-color: transparent; }
</style><style>${css}</style></head><body class="d2l-tiles-container">
  <label>Search <input id="accessible-search" class="d2l-input" placeholder="Search"></label>
  <div class="d2l-htmlblock">Course <a id="accessible-link" href="#course">information</a></div>
  <d2l-input-text></d2l-input-text>
  <div class="ddial_o2"><div class="ddial_i"><div class="ddial_c" role="dialog" aria-label="Session expired"><h2>You have been away</h2><a href="#login" target="_blank">Login in a new window</a><iframe title="Session dialog" src="about:blank"></iframe></div></div></div>
  <div class="d2l-dialog d2l-dialog-mvc"><div class="d2l-dialog-inner"><iframe class="d2l-dialog-frame" title="You've Been Away" src="about:blank" frameborder="0" width="498" height="398"></iframe></div></div>
  <div class="d2l-navigation-s-notification"><div class="d2l-datalist-container">No items found.</div></div>
  <div class="d2l-grid-container">
    <table class="d2l-table d2l-grid"><tbody>
      <tr class="d_gh"><th>Column</th><th>Value</th></tr>
      <tr class="d_ggl2"><td colspan="2">Category</td></tr>
      <tr id="data-row"><th scope="row" class="d2l-table-cell-first">Item</th><td>Value</td></tr>
      <tr id="note-row"><td class="d2l-table-cell-first d2l-table-cell-last" colspan="2">Note</td></tr>
    </tbody></table>
    <div class="grid-empty-state-container"><d2l-empty-state-simple></d2l-empty-state-simple></div>
  </div>
  <div class="d2l-fileviewer"><div>
    <img class="d2l-image" alt="File"><div>Archive.zip<button class="d2l-button" id="d2l_fileviewer_fixture">Download</button></div>
  </div></div>
  <div class="d2l-page-collapsepane-content"><div class="d2l-page-collapsepane-content-inner">
    <ul><li class="d2l-datalist-item vui-selected">Selected</li></ul>
  </div></div>
  <ul><li class="d2l-le-TreeAccordionItem">Module</li></ul>
  <div class="d2l-column-flip"><div class="d2l-column-side-bg"></div><div class="d2l-column-flip-side"><div class="d2l-sep"><hr></div></div></div>
  <div class="d2l-topic-view"><div class="d2l-container-icon">PDF document</div></div>
  <div class="d2l-twopanelselector-side-bg d2l-twopanelselector-side-sep d2l-responsive-collapse-layout"></div>
  <div class="d2l-widget"><ul class="d2l-datalist-no-padding">
    <li class="d2l-datalist-item">First announcement</li><li class="d2l-datalist-item">Second announcement</li>
  </ul></div>
  <d2l-rubric-criteria-group></d2l-rubric-criteria-group>
  <d2l-rubric-overall-score></d2l-rubric-overall-score>
  <d2l-rubric-total-score></d2l-rubric-total-score>
  <d2l-rubric-assessment></d2l-rubric-assessment>
  <script>customElements.define('d2l-input-text', class extends HTMLElement {
    constructor() { super(); this.attachShadow({mode:'open'}).innerHTML =
      '<style>input{border:1px solid var(--d2l-theme-border-color-standard,#cdd5dc);outline:none}</style><input aria-label="Shadow search">'; }
  });
  customElements.define('d2l-empty-state-simple', class extends HTMLElement {
    constructor() { super(); this.attachShadow({mode:'open'}).innerHTML =
      '<style>:host{display:block;border:1px solid #cdd5dc}.state-container{background:white}</style><div class="state-container">No items</div>'; }
  });
  customElements.define('d2l-rubric-criteria-group', class extends HTMLElement {
    constructor() { super(); this.attachShadow({mode:'open'}).innerHTML =
      '<style>th, td.criteria{background:#f6f7f8}td{background:white}.selected{background:#d8eeff}</style>' +
      '<table><tr><th>Criterion</th><th>Level</th><th>Score</th></tr>' +
      '<tr><td class="criteria">Criterion</td><td class="criterion-cell selected">Achieved</td><td class="out-of">1 / 1</td></tr></table>'; }
  });
  customElements.define('d2l-rubric-overall-score', class extends HTMLElement {
    constructor() { super(); this.attachShadow({mode:'open'}).innerHTML =
      '<style>.overall-level{background:white;border:1px solid #cdd5dc}.overall-level[data-achieved]{background:#d8eeff;border-color:#006fbf}</style>' +
      '<div class="overall-level" data-achieved>Level 1</div><div class="overall-level">Level 2</div>'; }
  });
  customElements.define('d2l-rubric-total-score', class extends HTMLElement {
    constructor() { super(); this.attachShadow({mode:'open'}).innerHTML =
      '<style>.out-of-container{border:1px solid #cdd5dc}</style><div class="out-of-container">Total</div>'; }
  });
  customElements.define('d2l-rubric-assessment', class extends HTMLElement {
    constructor() { super(); this.attachShadow({mode:'open'}).innerHTML =
      '<style>.compact-divider{border-bottom:1px solid #cdd5dc}</style>' +
      '<d2l-rubric-adapter><d2l-rubric-criteria-groups><div slot="overall-score"><div class="compact-divider"></div></div></d2l-rubric-criteria-groups></d2l-rubric-adapter>'; }
  });</script>
</body></html>`;

async function snapshot(page) {
  return page.evaluate(() => {
    const bg = selector => getComputedStyle(document.querySelector(selector)).backgroundColor;
    const host = document.querySelector("d2l-empty-state-simple");
    const rubric = document.querySelector("d2l-rubric-criteria-group").shadowRoot;
    const overall = document.querySelector("d2l-rubric-overall-score").shadowRoot;
    const total = document.querySelector("d2l-rubric-total-score").shadowRoot;
    const assessment = document.querySelector("d2l-rubric-assessment").shadowRoot;
    const rubricStyle = (shadow, selector) => getComputedStyle(shadow.querySelector(selector));
    return {
      dialogChrome: [".ddial_i", ".ddial_c", ".ddial_c iframe"].map(selector => {
        const style = getComputedStyle(document.querySelector(selector));
        return [style.borderTopColor, style.boxShadow, style.backgroundImage];
      }),
      mvcDialog: (() => {
        const wrapper = document.querySelector(".d2l-dialog-mvc > .d2l-dialog-inner");
        const style = getComputedStyle(wrapper);
        const { width, height } = wrapper.getBoundingClientRect();
        return { background: style.backgroundColor, border: style.borderTopColor, shadow: style.boxShadow,
          overflow: style.overflow, radius: style.borderRadius, width, height };
      })(),
      messageGradient: getComputedStyle(document.querySelector(".d2l-navigation-s-notification .d2l-datalist-container")).backgroundImage,
      page: bg("body"), wrapper: bg(".d2l-grid-container"), table: bg(".d2l-table"),
      header: bg(".d_gh th"), category: bg(".d_ggl2 td"), row: bg("#data-row"),
      rowHeading: bg("#data-row th"), note: bg("#note-row td"),
      viewer: bg(".d2l-fileviewer"), card: bg(".d2l-fileviewer > div"),
      download: bg("#d2l_fileviewer_fixture"), panel: bg(".d2l-page-collapsepane-content-inner"),
      selected: bg(".vui-selected"), empty: getComputedStyle(host.shadowRoot.querySelector(".state-container")).backgroundColor,
      emptyBorder: getComputedStyle(host).borderTopColor,
      firstDivider: getComputedStyle(document.querySelector(".d2l-widget li:first-child")).borderTopColor,
      calendarBackgroundShadow: getComputedStyle(document.querySelector(".d2l-column-side-bg")).boxShadow,
      calendarShadow: getComputedStyle(document.querySelector(".d2l-column-flip-side")).boxShadow,
      calendarDivider: getComputedStyle(document.querySelector(".d2l-sep > hr")).borderTopColor,
      moduleDivider: getComputedStyle(document.querySelector(".d2l-le-TreeAccordionItem")).borderTopColor,
      topicIcon: getComputedStyle(document.querySelector(".d2l-topic-view .d2l-container-icon"), "::before").filter,
      sidebarDivider: getComputedStyle(document.querySelector(".d2l-twopanelselector-side-bg")).borderRightColor,
      rubricHeader: rubricStyle(rubric, "th").backgroundColor,
      rubricCriterion: rubricStyle(rubric, ".criteria").backgroundColor,
      rubricScore: rubricStyle(rubric, ".out-of").backgroundColor,
      rubricSelected: rubricStyle(rubric, ".selected").backgroundColor,
      overallSelected: rubricStyle(overall, "[data-achieved]").backgroundColor,
      overallUnselected: rubricStyle(overall, ".overall-level:not([data-achieved])").backgroundColor,
      overallUnselectedBorder: rubricStyle(overall, ".overall-level:not([data-achieved])").borderTopColor,
      rubricTotalBorder: rubricStyle(total, ".out-of-container").borderTopColor,
      rubricDivider: rubricStyle(assessment, ".compact-divider").borderBottomColor,
      dimensions: [".d2l-table", ".d2l-fileviewer > div", "#d2l_fileviewer_fixture", ".d2l-twopanelselector-side-bg"].map(selector => {
        const { width, height } = document.querySelector(selector).getBoundingClientRect();
        return [width, height];
      })
    };
  });
}

async function checkPaletteContrast(page) {
  const ratios = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    const luminance = name => {
      const color = style.getPropertyValue(`--uw-${name}`).trim().slice(1);
      const channels = color.match(/.{2}/g).map(part => parseInt(part, 16) / 255);
      const [r, g, b] = channels.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    return [
      ...["page", "surface", "raised", "selected", "floating"].flatMap(background =>
        ["text", "subtle", "muted", "link"].map(foreground => [foreground, background])),
      ["primary-ink", "link"], ["success", "success-bg"],
      ["warning", "warning-bg"], ["error", "error-bg"],
      ...["page", "surface", "raised", "hover", "selected", "floating"].flatMap(background =>
        ["control-border", "focus"].map(foreground => [foreground, background]))
    ].map(([foreground, background]) => {
      const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
      return { foreground, background, ratio: (light + 0.05) / (dark + 0.05) };
    });
  });
  for (const { foreground, background, ratio } of ratios) {
    const threshold = ["control-border", "focus"].includes(foreground) ? 3 : 4.5;
    assert.ok(ratio >= threshold, `${foreground} on ${background}: ${ratio.toFixed(2)}:1`);
  }
}

async function auditPopup(page, state) {
  if (!axeScript) return;
  await page.addScriptTag({ path: axeScript });
  const violations = await page.evaluate(async () => {
    const result = await axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }
    });
    return result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) }));
  });
  assert.deepEqual(violations, [], `Popup accessibility violations in ${state}`);
}

async function checkInteractiveStyles(page) {
  const expected = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    function rgb(variable) {
      const [r,g,b] = style.getPropertyValue(variable).trim().slice(1).match(/.{2}/g).map(part => parseInt(part, 16));
      return `rgb(${r}, ${g}, ${b})`;
    }
    return { focus: rgb("--uw-focus"), border: rgb("--uw-control-border") };
  });
  const search = page.locator("#accessible-search");
  await search.focus();
  await page.keyboard.press("Tab");
  assert.equal(await page.locator("#accessible-link").evaluate(el => el === document.activeElement), true);
  assert.equal(await page.locator("#accessible-link").evaluate(el => getComputedStyle(el).outlineColor), expected.focus);
  assert.equal(await page.locator("#accessible-link").evaluate(el => getComputedStyle(el).textDecorationLine), "underline");
  assert.equal(await search.evaluate(el => getComputedStyle(el).borderTopColor), expected.border);
  assert.equal(await search.evaluate(el => getComputedStyle(el, "::placeholder").opacity), "1");
  await page.keyboard.press("Tab");
  const input = page.locator("d2l-input-text input");
  assert.equal(await input.evaluate(el => el === el.getRootNode().activeElement), true);
  assert.equal(await input.evaluate(el => getComputedStyle(el).outlineColor), expected.focus);
  assert.equal(await input.evaluate(el => getComputedStyle(el).outlineStyle), "solid");
  assert.equal(await input.evaluate(el => getComputedStyle(el).borderTopColor), expected.border);
}

async function testPopup(browser) {
  const page = await browser.newPage();
  const assets = new Set(["popup.html", "popup.css", "popup.js", "appearance.js", "icons/48.png"]);
  await page.route("https://uw-eclipse.test/**", route => {
    const filename = new URL(route.request().url()).pathname.slice(1);
    return assets.has(filename) ? route.fulfill({ path: path.join(root, filename) }) : route.abort();
  });
  await page.addInitScript(() => {
    const listeners = [];
    window.chrome ??= {};
    window.chrome.storage = {
      local: {
        async get(defaults) {
          const mode = sessionStorage.getItem("mode");
          const appearance = JSON.parse(sessionStorage.getItem("appearance") || "null");
          return { ...defaults, ...(mode === null ? {} : { mode }), appearance };
        },
        async set({ appearance }) {
          await new Promise(resolve => setTimeout(resolve, 30));
          sessionStorage.setItem("appearance", JSON.stringify(appearance));
          for (const listener of listeners) listener({ appearance: { newValue: appearance } }, "local");
        }
      },
      onChanged: { addListener: listener => listeners.push(listener) }
    };
    window.chrome.tabs = {
      query: async () => [{ id: 1 }],
      sendMessage: async () => ({ policy: "interface" })
    };
  });
  await page.goto("https://uw-eclipse.test/popup.html");
  await page.waitForFunction(() => document.querySelector("input[name=mode]:checked")?.value === "github");
  await page.waitForFunction(() => document.querySelector("header img")?.naturalWidth === 48);
  await auditPopup(page, "manual");
  // A drag previews different cards visually, but persists only the final selection.
  const firstHandle = await page.locator('input[value="github"]').boundingBox();
  const draculaHandle = await page.locator('input[value="dracula"]').boundingBox();
  await page.mouse.move(firstHandle.x + firstHandle.width / 2, firstHandle.y + firstHandle.height / 2);
  await page.mouse.down();
  await page.mouse.move(draculaHandle.x + draculaHandle.width / 2, draculaHandle.y + draculaHandle.height / 2, {steps: 8});
  assert.equal(await page.locator('input[value="dracula"]').isChecked(), true);
  assert.equal(await page.evaluate(() => sessionStorage.getItem("appearance")), null);
  await page.mouse.up();
  await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("appearance"))?.mode === "dracula");
  await page.waitForFunction(() => !document.querySelector('input[value="github"]').disabled);
  await page.locator('input[value="github"]').check();
  await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("appearance"))?.mode === "github");
  await page.waitForFunction(() => !document.querySelector('input[value="github"]').disabled);
  assert.equal(await page.locator('.theme-option:has(input:checked)').count(), 1);
  assert.ok(await page.locator('.theme-rail').evaluate(el => el.getBoundingClientRect().height < 280));
  await page.locator("#customization summary").click();
  await auditPopup(page, "theme customization");
  await page.locator("#customization summary").click();
  assert.deepEqual(await page.locator("input[name=mode]").evaluateAll(inputs => inputs.map(input => input.value)), ["github", "oled", "nord", "dracula", "midnight", "site"]);
  const issue = page.getByRole("link", { name: "Report an issue" });
  assert.equal(await issue.getAttribute("href"), "https://github.com/RipLiquid/UW-Eclipse/issues");
  assert.equal(await issue.getAttribute("target"), "_blank");
  await page.evaluate(() => { sessionStorage.removeItem("appearance"); sessionStorage.setItem("mode", "native"); });
  await page.reload();
  await page.waitForFunction(() => document.querySelector("input[name=mode]:checked")?.value === "github");
  await page.getByRole("radio", { name: /GitHub Dark/ }).focus();
  await page.keyboard.press("ArrowDown");
  await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("appearance"))?.mode === "oled");
  await page.waitForFunction(() => document.activeElement?.value === "oled");
  await page.reload();
  await page.waitForFunction(() => document.querySelector("input[name=mode]:checked")?.value === "oled");
  await page.locator("#automation").focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("#switching").getAttribute("open"), "");
  assert.equal(await page.locator(".switching-options").evaluate(el => getComputedStyle(el).borderRadius), "12px");
  await auditPopup(page, "open switching menu");
  assert.equal(await page.locator("[data-automation=manual]").evaluate(el => getComputedStyle(el).borderRadius), "8px");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#switching").getAttribute("open"), null);
  await page.locator("#automation").click();
  await page.getByRole("button", { name: "Follow system appearance" }).click();
  await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("appearance"))?.automation === "system");
  assert.equal(await page.locator("#site-option").isVisible(), false);
  await page.emulateMedia({ colorScheme: "light" });
  await page.waitForFunction(() => document.getElementById("message").textContent.includes("Site default"));
  await page.emulateMedia({ colorScheme: "dark" });
  await page.waitForFunction(() => document.getElementById("message").textContent.includes("OLED Dark"));
  await page.locator("#automation").click();
  await page.getByRole("button", { name: "Scheduled dark mode" }).click();
  await page.waitForFunction(() => document.getElementById("schedule").hidden === false);
  await auditPopup(page, "schedule");
  await page.setViewportSize({ width: 320, height: 400 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await page.waitForFunction(() => document.getElementById("message").textContent.includes("System high contrast"));
  assert.equal(await page.locator(".swatch").first().isVisible(), false);
  assert.equal(await page.locator(".theme-card").first().evaluate(el => getComputedStyle(el).transitionDuration), "0s");
  await auditPopup(page, "forced colors");
  await page.emulateMedia({ forcedColors: "none", reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 336, height: 650 });
  await page.locator("#start").fill("07:00");
  await page.locator("#start").blur();
  await page.waitForFunction(() => document.getElementById("message").textContent.includes("different valid times"));
  assert.equal(await page.evaluate(() => JSON.parse(sessionStorage.getItem("appearance")).start), "20:00");
  await page.locator("#end").fill("22:00");
  await page.locator("#end").blur();
  await page.getByRole("button", { name: "Save times" }).click();
  await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("appearance"))?.end === "22:00");
  await page.reload();
  await page.waitForFunction(() => document.querySelector("[data-automation=schedule]").getAttribute("aria-pressed") === "true");
  assert.equal(await page.locator("#start").inputValue(), "07:00");
  assert.equal(await page.locator("#end").inputValue(), "22:00");
  await page.locator("#automation").click();
  await page.getByRole("button", { name: "Manual", exact: true }).click();
  await page.getByRole("radio", { name: /Site default/ }).check();
  await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("appearance"))?.mode === "site");
  for (const [mode, accent] of [["nord", "#88c0d0"], ["dracula", "#bd93f9"], ["midnight", "#79b8ff"]]) {
    await page.locator(`input[value="${mode}"]`).check();
    await page.waitForFunction(([mode, accent]) => {
      const saved = JSON.parse(sessionStorage.getItem("appearance"));
      return saved.mode === mode && saved.accent === accent;
    }, [mode, accent]);
  }
  await page.locator("#customization summary").click();
  await page.locator("#background-hex").fill("#142036");
  await page.locator("#text-hex").fill("#ffffaa");
  await page.locator("#accent-hex").fill("#aabbff");
  await page.locator("#apply-accent").click();
  await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("appearance")).background === "#142036");
  await page.reload();
  await page.locator("#customization summary").click();
  assert.equal(await page.locator("#background-hex").inputValue(), "#142036");
  assert.equal(await page.locator("#text-hex").inputValue(), "#ffffaa");
  assert.equal(await page.locator("#accent-hex").inputValue(), "#aabbff");
  await page.locator("#text-hex").fill("invalid");
  assert.equal(await page.locator("#apply-accent").isDisabled(), true);
  await page.locator("#reset-customization").click();
  await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("appearance")).background === null);
  assert.equal(await page.locator("#accent-hex").inputValue(), "#79b8ff");
  console.log("Popup preferences, system changes, invalid schedules, persisted times, manual return and Issues link passed");
  await page.close();
}

async function testAutomaticAppearance(browser) {
  const context = await browser.newContext({ colorScheme: "light" });
  await context.route("https://learn.uwaterloo.ca/**", route => route.fulfill({
    contentType: "text/html", body: `<!doctype html><html><head><style>${css}</style></head><body>LEARN fixture</body></html>`
  }));
  // Simulate extension storage across tabs using same-origin storage events.
  const mockStorage = () => {
    const listeners = [];
    window.chrome ??= {};
    const legacy = "mode";
    const key = "appearance";
    window.chrome.storage = {
      local: {
        get(defaults, callback) {
          const stored = localStorage.getItem(key);
          callback({ ...defaults, mode: localStorage.getItem(legacy) || defaults.mode, appearance: JSON.parse(stored || "null") });
        }
      },
      onChanged: { addListener: listener => listeners.push(listener) }
    };
    window.chrome.runtime = { onMessage: { addListener() {} } };
    window.addEventListener("storage", event => {
      if (event.key === key) for (const listener of listeners) {
        listener({ appearance: { newValue: JSON.parse(event.newValue) } }, "local");
      }
    });
    window.saveAppearance = preferences => {
      localStorage.setItem(key, JSON.stringify(preferences));
      for (const listener of listeners) listener({ appearance: { newValue: preferences } }, "local");
    };
  };
  await context.addInitScript({ content: `(${mockStorage.toString()})();\n` + core + "\n" + appearance + "\n" + content });
  const first = await context.newPage();
  const second = await context.newPage();
  const origin = "https://learn.uwaterloo.ca";
  await first.goto(origin + "/d2l/home");
  await second.goto(origin + "/d2l/le/content/123/Home");
  async function expectTheme(page, expected) {
    await page.waitForFunction(value => document.documentElement.getAttribute("data-uw-learn-theme") === value, expected);
  }
  await expectTheme(first, "github");
  await expectTheme(second, "github");

  for (const [mode, pageColor] of [["nord", "#2e3440"], ["dracula", "#282a36"], ["midnight", "#10182b"]]) {
    await first.evaluate(mode => saveAppearance({ mode }), mode);
    for (const tab of [first, second]) {
      await expectTheme(tab, mode);
      await tab.waitForFunction(color => getComputedStyle(document.documentElement).getPropertyValue("--uw-page").trim() === color, pageColor);
    }
  }
  await first.evaluate(() => saveAppearance({ mode: "midnight", background: "#142036", text: "#ffffaa", accent: "#aabbff" }));
  await second.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue("--uw-page").trim() === "#142036");
  assert.equal(await second.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--uw-text").trim()), "#ffffaa");
  await first.evaluate(() => saveAppearance({ mode: "site" }));
  await expectTheme(second, null);
  assert.equal(await second.locator("html").evaluate(el => el.style.getPropertyValue("--uw-custom-palette-page")), "");
  await first.evaluate(() => saveAppearance({ mode: "oled", automation: "system" }));
  await expectTheme(first, null);
  await expectTheme(second, null);
  await first.emulateMedia({ colorScheme: "dark" });
  await second.emulateMedia({ colorScheme: "dark" });
  await expectTheme(first, "oled");
  await expectTheme(second, "oled");
  await second.emulateMedia({ forcedColors: "active" });
  await expectTheme(second, null);
  await second.emulateMedia({ forcedColors: "none" });
  await expectTheme(second, "oled");
  await second.reload();
  await expectTheme(second, "oled");
  const fresh = await context.newPage();
  await fresh.emulateMedia({ colorScheme: "dark" });
  await fresh.goto(origin + "/d2l/home");
  await expectTheme(fresh, "oled");
  await fresh.close();
  await second.goto(origin + "/d2l/lms/quizzing/user/quiz_attempt.d2l");
  await expectTheme(second, null);
  await second.goto(origin + "/d2l/lms/legacy/selfregistration.d2l");
  await expectTheme(second, null);
  await second.goto(origin + "/d2l/home");
  await expectTheme(second, "oled");

  // A controlled local clock crosses both scheduled boundaries.
  await first.clock.install({ time: new Date(2026, 11, 22, 19, 59, 58) });
  await first.evaluate(() => saveAppearance({ mode: "github", automation: "schedule", start: "20:00", end: "20:01" }));
  await expectTheme(first, null);
  await first.clock.runFor(2500);
  await expectTheme(first, "github");
  await first.clock.runFor(60000);
  await expectTheme(first, null);
  await first.evaluate(() => saveAppearance({ mode: "github", automation: "manual" }));
  await expectTheme(first, "github");
  await expectTheme(second, "github");
  await context.close();
  console.log("Automatic theme content integration, shared preferences, reload, exclusions, and scheduled boundaries passed");
}

async function testDynamicRendering(browser, origin = "https://learn.uwaterloo.ca") {
  const page = await browser.newPage();
  await page.route(origin + "/**", route => route.fulfill({
    contentType: "text/html", body: `<!doctype html><html><head><style>body{background:white}.d2l-widget{background:#fff}${css}</style></head><body></body></html>`
  }));
  await page.addInitScript({ content: definitions });
  await page.goto(origin + "/d2l/home");

  // The real extension runs in an isolated JavaScript world while LEARN's
  // custom elements are defined and rendered by scripts in the page world.
  const session = browser.browserType().name() === "chromium" ? await page.context().newCDPSession(page) : null;
  let executionContextId;
  if (session) {
    const { frameTree } = await session.send("Page.getFrameTree");
    ({ executionContextId } = await session.send("Page.createIsolatedWorld", {
      frameId: frameTree.frame.id, worldName: "uw-eclipse-test"
    }));
  }
  async function extensionEvaluate(expression) {
    if (!session) return page.evaluate(expression);
    const result = await session.send("Runtime.evaluate", { expression, contextId: executionContextId, returnByValue: true });
    assert.equal(result.exceptionDetails, undefined, result.exceptionDetails?.text);
    return result.result.value;
  }
  await extensionEvaluate(core + "\nwindow.controller = UWLearnDarkCore.createController(); controller.setTheme('github');");

  await extensionEvaluate(`window.assessmentQueries = 0; const nativeQuery = document.querySelector.bind(document);
    document.querySelector = selector => { if (selector.includes('quiz_attempt')) assessmentQueries++; return nativeQuery(selector); };`);
  await page.waitForTimeout(100);
  await extensionEvaluate("assessmentQueries = 0");
  await page.waitForTimeout(1800);
  assert.equal(await extensionEvaluate("assessmentQueries"), 0, "Idle top-level theme must not rescan assessment markers");
  console.log("No repeated assessment selector scans during 1.8 seconds of idle time");
  // Advance the controller clock past the old whole-document recovery interval
  // without holding the test open for ten seconds.
  await extensionEvaluate(`window.fullScans = 0;
    const nativeQueryAll = document.querySelectorAll.bind(document);
    document.querySelectorAll = selector => { if (selector === '*') fullScans++; return nativeQueryAll(selector); };
    window.originalNow = performance.now.bind(performance);
    performance.now = () => window.originalNow() + 11000;`);
  await page.waitForTimeout(850);
  assert.equal(await extensionEvaluate("fullScans"), 0, "Active attachment bridge must avoid idle document scans");
  await extensionEvaluate("performance.now = window.originalNow; delete window.originalNow");
  console.log(`No idle whole-document shadow scans on ${origin}`);

  await page.evaluate(() => {
    window.nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
    window.cardStyle = '<style>.d2l-card-container{background:white}</style><div class="d2l-card-container">Course</div>';
    customElements.define("d2l-card", class extends HTMLElement {
      constructor() { super(); this.attachShadow({ mode: "open" }).innerHTML = cardStyle; }
    });
    customElements.define("d2l-deferred-card", class extends HTMLElement {});
    window.cardColor = host => getComputedStyle(host.shadowRoot.querySelector(".d2l-card-container")).backgroundColor;
  });

  const result = await page.evaluate(async () => {
    const times = [];
    for (const delay of [100, 400, 100]) {
      await new Promise(resolve => setTimeout(resolve, delay));
      const card = document.createElement("d2l-card");
      const start = performance.now();
      document.body.append(card);
      await nextFrame();
      times.push({ color: cardColor(card), milliseconds: Math.round(performance.now() - start) });
    }

    const wrapper = document.createElement("test-wrapper");
    wrapper.attachShadow({ mode: "open" });
    document.body.append(wrapper);
    await nextFrame();
    const nested = document.createElement("d2l-card");
    wrapper.shadowRoot.append(nested);
    await nextFrame();
    const nestedColor = cardColor(nested);

    const upgrade = document.createElement("d2l-upgrade-card");
    document.body.append(upgrade);
    await nextFrame();
    // Upgrade after the short animation-frame probe has ended.
    await new Promise(resolve => setTimeout(resolve, 850));
    customElements.define("d2l-upgrade-card", class extends HTMLElement {
      constructor() { super(); this.attachShadow({ mode: "open" }).innerHTML = cardStyle; }
    });
    await nextFrame();
    const upgradedColor = cardColor(upgrade);

    const deferred = document.createElement("d2l-deferred-card");
    document.body.append(deferred);
    await nextFrame();
    await new Promise(resolve => setTimeout(resolve, 900));
    deferred.attachShadow({ mode: "open" }).innerHTML = cardStyle;
    await nextFrame();
    const deferredColor = cardColor(deferred);

    const lateContainer = document.createElement("div");
    document.body.append(lateContainer);
    await nextFrame();
    lateContainer.attachShadow({ mode: "open" });
    const lateNested = document.createElement("d2l-card");
    lateContainer.shadowRoot.append(lateNested);
    await nextFrame();
    const lateNestedColor = cardColor(lateNested);

    const spinner = document.createElement("d2l-loading-spinner");
    spinner.attachShadow({ mode: "open" }).innerHTML = `
      <style>.outer-circle{fill:white}.inner-circle{stroke:#006fbf}</style>
      <svg><circle class="outer-circle"/><circle class="inner-circle"/>
      <g class="slice"><path fill="#FFF"/><path fill="#E6EAF0"/></g></svg>`;
    document.body.append(spinner);
    await nextFrame();
    const spinnerColors = Array.from(spinner.shadowRoot.querySelectorAll("circle,path"), (element, index) =>
      index === 1 ? getComputedStyle(element).stroke : getComputedStyle(element).fill);

    nested.remove();
    await nextFrame();
    const detachedSheets = nested.shadowRoot.adoptedStyleSheets.length;
    wrapper.shadowRoot.append(nested);
    await nextFrame();
    const reattachedColor = cardColor(nested);
    return { times, nestedColor, upgradedColor, deferredColor, lateNestedColor, spinnerColors, detachedSheets, reattachedColor };
  });
  const dark = "rgb(22, 27, 34)";
  for (const sample of result.times) assert.equal(sample.color, dark, "Late course card must be dark on its first animation frame");
  for (const state of ["nestedColor", "upgradedColor", "deferredColor", "lateNestedColor", "reattachedColor"]) {
    assert.equal(result[state], dark, state);
  }
  assert.deepEqual(result.spinnerColors, ["rgb(28, 33, 40)", "rgb(88, 166, 255)", "rgb(28, 33, 40)", "rgb(48, 54, 61)"]);
  assert.equal(result.detachedSheets, 0);
  console.log(`Late course cards styled by first frame in ${result.times.map(sample => sample.milliseconds).join(", ")} ms`);
  console.log("Nested, upgraded, deferred and reattached roots plus dark spinner passed");

  const todoColors = await page.evaluate(async () => {
    const collection = document.createElement("d2l-w2d-collections");
    const collectionRoot = collection.attachShadow({ mode: "open" });
    collectionRoot.innerHTML = '<style>.d2l-w2d-flex{border-bottom:2px solid #cdd5dc}.d2l-w2d-collection-fixed{background:white}</style><div class="d2l-w2d-flex">Overdue</div><div class="d2l-w2d-collection-fixed"></div>';
    const widget = document.createElement("d2l-w2d-list");
    const widgetRoot = widget.attachShadow({ mode: "open" });
    widgetRoot.innerHTML = '<d2l-list><d2l-w2d-list-item-assignment role="row" action-href="/d2l/home"></d2l-w2d-list-item-assignment></d2l-list>';
    const row = widgetRoot.querySelector("[role=row]");
    const rowRoot = row.attachShadow({ mode: "open" });
    rowRoot.innerHTML = `<style>
      :host([action-href]) { --d2l-list-item-content-text-color: #202122; }
      .title { color: var(--d2l-list-item-content-text-color); }
      .secondary { color: var(--d2l-list-item-content-text-secondary-color, #494c4e); }
    </style><div class="title">Assignment</div><div class="secondary"><d2l-w2d-attribute-list></d2l-w2d-attribute-list></div>`;
    const metadata = rowRoot.querySelector("d2l-w2d-attribute-list");
    metadata.attachShadow({ mode: "open" }).innerHTML = '<span id="d2l-w2d-due-date">Due Oct 6</span><span> · Mathematics</span>';
    collectionRoot.append(widget);
    document.body.append(collection);
    window.todoColors = () => [
      getComputedStyle(rowRoot.querySelector(".title")).color,
      getComputedStyle(rowRoot.querySelector(".secondary")).color,
      getComputedStyle(metadata.shadowRoot.querySelector("#d2l-w2d-due-date")).color,
      getComputedStyle(collectionRoot.querySelector(".d2l-w2d-flex")).borderBottomColor,
      getComputedStyle(collectionRoot.querySelector(".d2l-w2d-collection-fixed")).backgroundColor
    ];
    await nextFrame();
    return todoColors();
  });
  assert.deepEqual(todoColors, ["rgb(230, 237, 243)", "rgb(177, 186, 196)", "rgb(177, 186, 196)", "rgb(48, 54, 61)", "rgb(22, 27, 34)"]);
  await extensionEvaluate("controller.setTheme('oled')");
  assert.deepEqual(await page.evaluate(() => todoColors()), ["rgb(230, 230, 230)", "rgb(188, 188, 188)", "rgb(188, 188, 188)", "rgb(54, 54, 54)", "rgb(16, 16, 16)"]);
  await extensionEvaluate("controller.setTheme('site')");
  assert.deepEqual(await page.evaluate(() => todoColors()), ["rgb(32, 33, 34)", "rgb(73, 76, 78)", "rgb(73, 76, 78)", "rgb(205, 213, 220)", "rgb(255, 255, 255)"]);
  await extensionEvaluate("controller.setTheme('github')");
  console.log(`Work To Do title and due-date contrast passed on ${origin}`);

  const otherOrgColors = await page.evaluate(async () => {
    const widget = document.createElement("d2l-custom-my-courses-in-other-orgs");
    const shadow = widget.attachShadow({ mode: "open" });
    shadow.innerHTML = `<style>
      .d2l-msg-container {background:#f8fafd;color:#202122;border:1px solid #cdd5dc;border-radius:8px}
      .d2l-msg-container-text {padding:40px}
    </style><div class="d2l-msg-container"><div class="d2l-msg-container-inner"><div class="d2l-msg-container-text">No courses in other organizations.</div></div></div>`;
    document.body.append(widget);
    window.otherOrgColors = () => {
      const message = getComputedStyle(shadow.querySelector(".d2l-msg-container"));
      const text = getComputedStyle(shadow.querySelector(".d2l-msg-container-text"));
      return [message.backgroundColor, text.color, message.borderColor, message.borderRadius, text.padding];
    };
    await nextFrame();
    return otherOrgColors();
  });
  assert.deepEqual(otherOrgColors, ["rgb(13, 17, 23)", "rgb(230, 237, 243)", "rgb(48, 54, 61)", "8px", "40px"]);
  await extensionEvaluate("controller.setTheme('oled')");
  assert.deepEqual(await page.evaluate(() => otherOrgColors()), ["rgb(0, 0, 0)", "rgb(230, 230, 230)", "rgb(54, 54, 54)", "8px", "40px"]);
  await extensionEvaluate("controller.setTheme('site')");
  assert.deepEqual(await page.evaluate(() => otherOrgColors()), ["rgb(248, 250, 253)", "rgb(32, 33, 34)", "rgb(205, 213, 220)", "8px", "40px"]);
  await extensionEvaluate("controller.setTheme('github')");
  console.log("Other organizations message colors and original dimensions passed");

  const tabColors = await page.evaluate(async () => {
    const container = document.createElement("div");
    container.className = "d2l-widget";
    const tabs = document.createElement("d2l-tabs");
    tabs.style.setProperty("--d2l-tabs-background-color", "rgb(22, 27, 34)");
    tabs.attachShadow({mode: "open"}).innerHTML = `<style>
      :host {--d2l-tabs-background-color: white}
      div {background: var(--d2l-tabs-background-color); box-shadow: 0 0 12px 18px var(--d2l-tabs-background-color)}
    </style><div class="d2l-tabs-scroll-next-container"></div><div class="d2l-tabs-scroll-previous-container"></div>`;
    container.append(tabs);
    document.body.append(container);
    window.tabScrollColors = () => Array.from(tabs.shadowRoot.querySelectorAll("div"), el => {
      const style = getComputedStyle(el);
      return [style.backgroundColor, style.boxShadow];
    });
    await nextFrame();
    return tabScrollColors();
  });
  for (const [background, shadow] of tabColors) {
    assert.equal(background, "rgb(22, 27, 34)");
    assert.ok(shadow.includes(background));
  }
  await extensionEvaluate("controller.setTheme('oled')");
  assert.equal(await page.evaluate(() => cardColor(document.querySelector("d2l-card"))), "rgb(16, 16, 16)");
  for (const [background, shadow] of await page.evaluate(() => tabScrollColors())) {
    assert.equal(background, "rgb(16, 16, 16)");
    assert.ok(shadow.includes(background));
  }
  const assessment = await page.evaluate(async () => {
    const card = document.querySelector("d2l-card");
    const form = document.createElement("form");
    document.body.append(form);
    form.action = "/d2l/lms/QUIZZING/user/QUIZ_ATTEMPT.d2l";
    await nextFrame();
    const excluded = !document.documentElement.hasAttribute("data-uw-learn-theme") && cardColor(card) === "rgb(255, 255, 255)";
    form.remove();
    await nextFrame();
    const resumed = document.documentElement.getAttribute("data-uw-learn-theme") === "oled" && cardColor(card) === "rgb(16, 16, 16)";
    history.pushState({}, "", "/d2l/lms/quizzing/user/quiz_summary.d2l?qi=1");
    await nextFrame();
    const routeExcluded = !document.documentElement.hasAttribute("data-uw-learn-theme");
    history.pushState({}, "", "/d2l/home");
    await nextFrame();
    const routeResumed = document.documentElement.getAttribute("data-uw-learn-theme") === "oled";
    return { excluded, resumed, routeExcluded, routeResumed };
  });
  assert.deepEqual(assessment, { excluded: true, resumed: true, routeExcluded: true, routeResumed: true });

  await extensionEvaluate("controller.setTheme('site')");
  for (const [background, shadow] of await page.evaluate(() => tabScrollColors())) {
    assert.equal(background, "rgb(255, 255, 255)");
    assert.ok(shadow.includes(background));
  }
  console.log("Both term-scroll arrows and their shadows restore across palettes");
  assert.equal(await page.evaluate(() => cardColor(document.querySelector("d2l-card"))), "rgb(255, 255, 255)");
  assert.equal(await page.evaluate(() => document.documentElement.hasAttribute("data-color-mode")), false);
  await page.evaluate(async () => {
    document.body.append(document.createElement("d2l-card"));
    await nextFrame();
  });
  assert.equal(await page.evaluate(() => cardColor(Array.from(document.querySelectorAll("d2l-card")).at(-1))), "rgb(255, 255, 255)");
  await extensionEvaluate("controller.setTheme('github')");
  assert.equal(await page.evaluate(() => cardColor(Array.from(document.querySelectorAll("d2l-card")).at(-1))), dark);
  await extensionEvaluate("controller.dispose()");
  assert.equal(await page.evaluate(() => cardColor(document.querySelector("d2l-card"))), "rgb(255, 255, 255)");
  console.log("Palette switching, dynamic assessment exclusion, navigation restoration and observer disposal passed");
  await page.close();
}

(async () => {
  const target = process.argv[4] || process.env.UW_ECLIPSE_BROWSER || (process.env.CI ? "chromium" : "chrome");
  const browser = target === "firefox" ? await firefox.launch({ headless: true })
    : await chromium.launch({ channel: target, headless: true });
  console.log(`Testing ${target}`);
  try {
    const page = await browser.newPage();
    await page.route("https://learn.uwaterloo.ca/**", route => route.fulfill({ contentType: "text/html", body: fixture }));
    await page.addInitScript({ content: core + "\nwindow.controller = UWLearnDarkCore.createController();" });
    await page.goto("https://learn.uwaterloo.ca/d2l/home");
    const original = await snapshot(page);
    const palettes = {
      github: ["rgb(13, 17, 23)", "rgb(22, 27, 34)", "rgb(33, 38, 45)", "rgb(48, 54, 61)", "rgb(31, 52, 80)", "rgb(28, 33, 40)"],
      oled: ["rgb(0, 0, 0)", "rgb(16, 16, 16)", "rgb(25, 25, 25)", "rgb(54, 54, 54)", "rgb(23, 46, 66)", "rgb(23, 23, 23)"]
    };
    for (const [theme, [base, surface, raised, border, selected, floating]] of Object.entries(palettes)) {
      await page.evaluate(value => controller.setTheme(value), theme);
      await page.waitForFunction(color => getComputedStyle(document.querySelector("d2l-empty-state-simple").shadowRoot.querySelector(".state-container")).backgroundColor === color, base);
      await checkPaletteContrast(page);
      await checkInteractiveStyles(page);
      const actual = await snapshot(page);
      assert.deepEqual(actual.dialogChrome, Array(3).fill([border, "none", "none"]));
      assert.deepEqual(actual.mvcDialog, { ...original.mvcDialog, background: base, border, shadow: "none", overflow: "hidden" });
      assert.equal(actual.messageGradient, "none");
      assert.equal(actual.page, base);
      assert.equal(actual.wrapper, "rgba(0, 0, 0, 0)");
      assert.equal(actual.table, base);
      assert.equal(actual.header, surface);
      assert.equal(actual.category, surface);
      assert.equal(actual.row, base);
      assert.equal(actual.rowHeading, "rgba(0, 0, 0, 0)");
      assert.equal(actual.note, "rgba(0, 0, 0, 0)");
      assert.equal(actual.viewer, "rgba(0, 0, 0, 0)");
      assert.equal(actual.card, base);
      assert.equal(actual.download, raised);
      assert.equal(actual.panel, floating);
      assert.equal(actual.selected, selected);
      assert.equal(actual.empty, base);
      assert.equal(actual.emptyBorder, border);
      assert.equal(actual.firstDivider, "rgba(0, 0, 0, 0)");
      assert.ok(actual.calendarShadow.includes("rgba(0, 0, 0, 0.65)"));
      assert.equal(actual.calendarBackgroundShadow, actual.calendarShadow);
      assert.equal(actual.calendarDivider, border);
      assert.equal(actual.moduleDivider, border);
      assert.equal(actual.topicIcon, "invert(1)");
      assert.equal(actual.sidebarDivider, "rgba(0, 0, 0, 0)");
      assert.equal(actual.rubricHeader, surface);
      assert.equal(actual.rubricCriterion, surface);
      assert.equal(actual.rubricScore, base);
      assert.equal(actual.rubricSelected, selected);
      assert.equal(actual.overallSelected, selected);
      assert.equal(actual.overallUnselected, base);
      assert.equal(actual.overallUnselectedBorder, border);
      assert.equal(actual.rubricTotalBorder, border);
      assert.equal(actual.rubricDivider, border);
      assert.deepEqual(actual.dimensions, original.dimensions);
      console.log(`${theme}: table, download card, sidebar, empty state, rubric states and original dimensions passed`);
    }
    await page.emulateMedia({ contrast: "more" });
    const elevatedBorder = await page.locator("#accessible-search").evaluate(el => getComputedStyle(el).borderTopColor);
    assert.equal(elevatedBorder, "rgb(230, 230, 230)");
    await page.emulateMedia({ contrast: "no-preference" });
    await page.evaluate(() => controller.setTheme("site"));
    assert.deepEqual(await snapshot(page), original);
    console.log("Site default restoration passed");
    await testPopup(browser);
    await testAutomaticAppearance(browser);
    await testDynamicRendering(browser);
    await testDynamicRendering(browser, "https://hdsb.elearningontario.ca");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
