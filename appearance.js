(() => {
  "use strict";

  const DEFAULT_APPEARANCE = Object.freeze({
    mode: "github",
    automation: "manual",
    start: "20:00",
    end: "07:00"
  });
  const AUTOMATION_MODES = ["manual", "system", "schedule"];
  const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

  function normalizeAppearance(value, legacyMode = DEFAULT_APPEARANCE.mode) {
    const source = value && typeof value === "object" ? value : { mode: legacyMode };
    const automation = AUTOMATION_MODES.includes(source.automation) ? source.automation : "manual";
    let mode = ["github", "oled", "site"].includes(source.mode) ? source.mode : "github";
    if (automation !== "manual" && mode === "site") mode = "github";
    let start = TIME_PATTERN.test(source.start) ? source.start : DEFAULT_APPEARANCE.start;
    let end = TIME_PATTERN.test(source.end) ? source.end : DEFAULT_APPEARANCE.end;
    if (start === end) ({ start, end } = DEFAULT_APPEARANCE);
    return { mode, automation, start, end };
  }

  function minutes(time) {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
  }

  function resolveAppearance(preferences, systemDark, date = new Date()) {
    const { mode, automation, start, end } = normalizeAppearance(preferences);
    if (automation === "manual") return mode;
    if (automation === "system") return systemDark ? mode : "site";

    const now = date.getHours() * 60 + date.getMinutes();
    const from = minutes(start);
    const until = minutes(end);
    const dark = from < until ? now >= from && now < until : now >= from || now < until;
    return dark ? mode : "site";
  }

  // Resolve locally so all LEARN tabs and frames respond without a service
  // worker or new permissions. Recheck on resume and at local minute boundaries.
  function createAppearanceScheduler(win, onTheme) {
    const media = win.matchMedia("(prefers-color-scheme: dark)");
    const forcedColors = win.matchMedia("(forced-colors: active)");
    let preferences;
    let previousTheme;
    let timer = null;
    let disposed = false;

    function refresh() {
      if (disposed || !preferences) return;
      if (timer !== null) win.clearTimeout(timer);
      timer = null;

      const now = new win.Date();
      const theme = forcedColors.matches ? "site" : resolveAppearance(preferences, media.matches, now);
      if (theme !== previousTheme) {
        previousTheme = theme;
        onTheme(theme);
      }

      if (!forcedColors.matches && preferences.automation === "schedule") {
        const delay = 60000 - now.getSeconds() * 1000 - now.getMilliseconds();
        timer = win.setTimeout(refresh, delay);
      }
    }

    function setPreferences(value) {
      preferences = normalizeAppearance(value);
      refresh();
    }

    media.addEventListener("change", refresh);
    forcedColors.addEventListener("change", refresh);
    win.addEventListener("focus", refresh);
    win.addEventListener("pageshow", refresh);
    win.document.addEventListener("visibilitychange", refresh);

    function dispose() {
      disposed = true;
      if (timer !== null) win.clearTimeout(timer);
      media.removeEventListener("change", refresh);
      forcedColors.removeEventListener("change", refresh);
      win.removeEventListener("focus", refresh);
      win.removeEventListener("pageshow", refresh);
      win.document.removeEventListener("visibilitychange", refresh);
    }

    return { setPreferences, refresh, dispose };
  }

  const api = { DEFAULT_APPEARANCE, AUTOMATION_MODES, normalizeAppearance, resolveAppearance, createAppearanceScheduler };
  if (typeof module === "object" && module.exports) module.exports = api;
  else globalThis.UWEclipseAppearance = api;
})();
