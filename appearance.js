(() => {
  "use strict";

  const DEFAULT_APPEARANCE = Object.freeze({
    mode: "github",
    automation: "manual",
    start: "20:00",
    end: "07:00",
    accent: "#58a6ff",
    contrast: "standard",
    materials: "original"
  });
  const ACCENT_PATTERN = /^#[0-9a-f]{6}$/i;
  const ACCENT_PRESETS = Object.freeze({ Blue: "#58a6ff", Purple: "#b392f0", Teal: "#39d5c9", Green: "#56d364", Amber: "#eac55f", Pink: "#f778ba" });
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
    const accent = typeof source.accent === "string" && ACCENT_PATTERN.test(source.accent)
      ? source.accent.toLowerCase() : DEFAULT_APPEARANCE.accent;
    const contrast = source.contrast === "high" ? "high" : "standard";
    const materials = ["original", "dim", "reader"].includes(source.materials) ? source.materials : "original";
    return { mode, automation, start, end, accent, contrast, materials };
  }

  function luminance(rgb) {
    const linear = rgb.map(channel => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
  }

  const rgbChannels = value => value.slice(1).match(/../g).map(channel => parseInt(channel, 16));
  const rgbHex = rgb => "#" + rgb.map(channel => channel.toString(16).padStart(2, "0")).join("");
  const contrastRatio = (foreground, background) => (luminance(foreground) + 0.05) / (luminance(background) + 0.05);

  // Keep arbitrary colours readable on the brightest normal dark surface.
  function readableAccent(value) {
    const accent = normalizeAppearance({ accent: value }).accent;
    const rgb = rgbChannels(accent);
    const background = [41, 46, 54];
    let adjusted = rgb;
    for (let step = 1; contrastRatio(adjusted, background) < 4.5; step++) {
      adjusted = rgb.map(channel => Math.round(channel + (255 - channel) * step / 100));
    }
    return rgbHex(adjusted);
  }

  function accentSelection(value, mode) {
    const accent = rgbChannels(readableAccent(value));
    const surface = mode === "oled" ? [16, 16, 16] : [22, 27, 34];
    const muted = mode === "oled" ? [158, 158, 158] : [154, 162, 171];
    // Bound the tint so even a white accent keeps links and muted labels legible.
    for (let strength = 24; strength > 0; strength--) {
      const selected = surface.map((channel, index) => Math.round(channel + (accent[index] - channel) * strength / 100));
      if (contrastRatio(accent, selected) >= 4.5 && contrastRatio(muted, selected) >= 4.5) return rgbHex(selected);
    }
    return rgbHex(surface);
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
    let previousAppearance;
    let timer = null;
    let disposed = false;

    function refresh() {
      if (disposed || !preferences) return;
      if (timer !== null) win.clearTimeout(timer);
      timer = null;

      const now = new win.Date();
      const theme = forcedColors.matches ? "site" : resolveAppearance(preferences, media.matches, now);
      const appearance = `${theme}:${preferences.accent}:${preferences.contrast}:${preferences.materials}`;
      if (appearance !== previousAppearance) {
        previousAppearance = appearance;
        onTheme(theme, preferences);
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

  const api = { DEFAULT_APPEARANCE, ACCENT_PRESETS, normalizeAppearance, readableAccent, accentSelection, AUTOMATION_MODES, resolveAppearance, createAppearanceScheduler };
  if (typeof module === "object" && module.exports) module.exports = api;
  else globalThis.UWEclipseAppearance = api;
})();
