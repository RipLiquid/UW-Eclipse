const test = require("node:test");
const assert = require("node:assert/strict");
const { DEFAULT_APPEARANCE, ACCENT_PRESETS, PALETTES, themePalette, normalizeAppearance, readableAccent, accentSelection, resolveAppearance, createAppearanceScheduler } = require("../appearance.js");

const at = (hour, minute = 0) => new Date(2026, 11, 22, hour, minute);

test("appearance normalizes existing preferences and invalid saved settings", () => {
  assert.deepEqual(normalizeAppearance(null), DEFAULT_APPEARANCE);
  for (const mode of ["github", "oled", "site"]) {
    assert.deepEqual(normalizeAppearance(null, mode), { ...DEFAULT_APPEARANCE, mode });
  }
  assert.deepEqual(normalizeAppearance(null, "native"), DEFAULT_APPEARANCE);
  assert.deepEqual(normalizeAppearance({ mode: "bad", automation: "bad", start: "25:00", end: "" }), DEFAULT_APPEARANCE);
  assert.deepEqual(normalizeAppearance({ mode: "site", automation: "system", start: "07:00", end: "07:00" }), {
    ...DEFAULT_APPEARANCE, automation: "system"
  });
});

test("manual appearance ignores time and system appearance", () => {
  for (const mode of ["github", "oled", "site"]) {
    assert.equal(resolveAppearance({ ...DEFAULT_APPEARANCE, mode }, true, at(6)), mode);
    assert.equal(resolveAppearance({ ...DEFAULT_APPEARANCE, mode }, false, at(22)), mode);
  }
});

test("custom accents normalize safely and dark colours remain readable", () => {
  assert.equal(normalizeAppearance({ accent: "#ABCDEF", contrast: "high" }).accent, "#abcdef");
  assert.equal(normalizeAppearance({ accent: "red", contrast: "invalid" }).accent, DEFAULT_APPEARANCE.accent);
  assert.equal(normalizeAppearance({ accent: "red", contrast: "invalid" }).contrast, "standard");
  for (const accent of Object.values(ACCENT_PRESETS)) assert.equal(readableAccent(accent), accent);
  assert.notEqual(readableAccent("#000000"), "#000000");
  assert.equal(readableAccent("#ffffff"), "#ffffff");
  assert.equal(readableAccent("invalid"), DEFAULT_APPEARANCE.accent);
  assert.equal(normalizeAppearance({ materials: "bad" }).materials, "original");
  assert.equal(normalizeAppearance({ materials: "reader" }).materials, "reader");
});

test("accent and selected tint contrast remain readable across both dark palettes", () => {
  function luminance(hex) {
    const [r, g, b] = hex.slice(1).match(/../g).map(channel => {
      const value = parseInt(channel, 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  for (const color of [...Object.values(ACCENT_PRESETS), "#000000", "#ffffff", "#0000ff", "#ff0000", "#ffff00"]) {
    const accent = readableAccent(color);
    for (const [mode, muted] of [["github", "#9aa2ab"], ["oled", "#9e9e9e"]]) {
      const selected = accentSelection(accent, mode);
      for (const foreground of [accent, muted]) {
        const ratio = (luminance(foreground) + 0.05) / (luminance(selected) + 0.05);
        assert.ok(ratio >= 4.5, `${color} ${mode}: ${ratio.toFixed(2)}:1`);
      }
    }
  }
});

test("system appearance follows light and dark using the selected palette", () => {
  const preferences = { ...DEFAULT_APPEARANCE, automation: "system", mode: "oled" };
  assert.equal(resolveAppearance(preferences, true, at(12)), "oled");
  assert.equal(resolveAppearance(preferences, false, at(12)), "site");
});

test("presets and customized colors maintain contrast and validate stored values", () => {
  const luminance = hex => hex.slice(1).match(/../g).map(channel => {
    const value = parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
  for (const mode of Object.keys(PALETTES)) {
    const preset = themePalette({ mode });
    assert.equal(preset.page, PALETTES[mode].page);
    assert.equal(resolveAppearance({ mode, automation: "system" }, true), mode);
    for (const custom of [{}, { background: "#ffffff", text: "#000000", accent: "#000000" }, { background: "#250080", text: "#ff0000", accent: "#0000ff" }]) {
      const palette = themePalette({ mode, ...custom });
      assert.ok(luminance(palette.page) <= 0.045);
      for (const background of [palette.hover, palette.selected]) {
        for (const foreground of [palette.text, palette.subtle, palette.muted, palette.accent]) {
          assert.ok((luminance(foreground) + 0.05) / (luminance(background) + 0.05) >= 4.5);
        }
      }
    }
  }
  assert.equal(normalizeAppearance({ background: "red", text: "#123" }).background, null);
  assert.equal(normalizeAppearance({ background: "#AABBCC", text: "#DEADBE" }).text, "#deadbe");
});

test("overnight and same-day schedules include start and exclude end", () => {
  const overnight = { ...DEFAULT_APPEARANCE, automation: "schedule" };
  for (const [hour, minute, expected] of [
    [19, 59, "site"], [20, 0, "github"], [23, 59, "github"], [0, 0, "github"],
    [6, 59, "github"], [7, 0, "site"]
  ]) assert.equal(resolveAppearance(overnight, false, at(hour, minute)), expected);

  const daytime = { ...overnight, start: "08:30", end: "17:15", mode: "oled" };
  for (const [hour, minute, expected] of [
    [8, 29, "site"], [8, 30, "oled"], [12, 0, "oled"], [17, 14, "oled"], [17, 15, "site"]
  ]) assert.equal(resolveAppearance(daytime, true, at(hour, minute)), expected);
});

test("scheduler responds to system changes, timer boundaries, resume, and disposal", () => {
  const events = new EventTarget();
  const document = new EventTarget();
  const media = new EventTarget();
  media.matches = false;
  const forced = new EventTarget();
  forced.matches = false;
  let now = at(19, 59);
  let timer;
  let nextId = 0;
  const win = {
    document,
    Date: class extends Date { constructor() { super(now.getTime()); } },
    matchMedia: query => query.includes("forced-colors") ? forced : media,
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
    setTimeout(callback, delay) { timer = { callback, delay, id: ++nextId }; return timer.id; },
    clearTimeout(id) { if (timer?.id === id) timer = undefined; }
  };

  const applied = [];
  const scheduler = createAppearanceScheduler(win, theme => applied.push(theme));
  events.dispatchEvent(new Event("focus"));
  assert.deepEqual(applied, []);
  scheduler.setPreferences({ ...DEFAULT_APPEARANCE, automation: "system" });
  assert.deepEqual(applied, ["site"]);
  media.matches = true;
  media.dispatchEvent(new Event("change"));
  assert.deepEqual(applied, ["site", "github"]);
  assert.equal(timer, undefined);
  scheduler.setPreferences({ ...DEFAULT_APPEARANCE, mode: "oled", automation: "schedule" });
  assert.equal(applied.at(-1), "site");
  assert.equal(timer.delay, 60000);
  now = at(20);
  timer.callback();
  assert.equal(applied.at(-1), "oled");
  const calls = applied.length;
  events.dispatchEvent(new Event("focus"));
  assert.equal(applied.length, calls);
  now = at(7);
  document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(applied.at(-1), "site");
  scheduler.setPreferences({ ...DEFAULT_APPEARANCE, mode: "github" });
  assert.equal(applied.at(-1), "github");
  assert.equal(timer, undefined);
  forced.matches = true;
  forced.dispatchEvent(new Event("change"));
  assert.equal(applied.at(-1), "site");
  forced.matches = false;
  forced.dispatchEvent(new Event("change"));
  assert.equal(applied.at(-1), "github");
  scheduler.dispose();
  media.dispatchEvent(new Event("change"));
  assert.equal(applied.at(-1), "github");
});
