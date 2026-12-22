const test = require("node:test");
const assert = require("node:assert/strict");
const { DEFAULT_APPEARANCE, normalizeAppearance, resolveAppearance, createAppearanceScheduler } = require("../appearance.js");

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

test("system appearance follows light and dark using the selected palette", () => {
  const preferences = { ...DEFAULT_APPEARANCE, automation: "system", mode: "oled" };
  assert.equal(resolveAppearance(preferences, true, at(12)), "oled");
  assert.equal(resolveAppearance(preferences, false, at(12)), "site");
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
