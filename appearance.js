(() => {
  "use strict";

  const DEFAULT_APPEARANCE = Object.freeze({
    mode: "github",
    automation: "manual",
    start: "20:00",
    end: "07:00",
    accent: "#58a6ff",
    background: null,
    text: null,
    contrast: "standard",
    materials: "original"
  });
  const ACCENT_PATTERN = /^#[0-9a-f]{6}$/i;
  const ACCENT_PRESETS = Object.freeze({ Blue: "#58a6ff", Purple: "#b392f0", Teal: "#39d5c9", Green: "#56d364", Amber: "#eac55f", Pink: "#f778ba" });
  const PALETTES = Object.freeze({
    github: { page: "#0d1117", surface: "#161b22", hover: "#292e36", text: "#e6edf3", subtle: "#b1bac4", muted: "#9aa2ab", accent: "#58a6ff" },
    oled: { page: "#000000", surface: "#101010", hover: "#242424", text: "#e6e6e6", subtle: "#bcbcbc", muted: "#9e9e9e", accent: "#58a6ff" },
    nord: { page: "#2e3440", text: "#eceff4", accent: "#88c0d0" },
    dracula: { page: "#282a36", text: "#f8f8f2", accent: "#bd93f9" },
    midnight: { page: "#10182b", text: "#e0eaff", accent: "#79b8ff" }
  });
  const paletteFor = mode => PALETTES[mode] || PALETTES.github;
  const AUTOMATION_MODES = ["manual", "system", "schedule"];
  const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

  function normalizeAppearance(value, legacyMode = DEFAULT_APPEARANCE.mode) {
    const source = value && typeof value === "object" ? value : { mode: legacyMode };
    const automation = AUTOMATION_MODES.includes(source.automation) ? source.automation : "manual";
    let mode = (Object.hasOwn(PALETTES, source.mode) || source.mode === "site") ? source.mode : "github";
    if (automation !== "manual" && mode === "site") mode = "github";
    let start = TIME_PATTERN.test(source.start) ? source.start : DEFAULT_APPEARANCE.start;
    let end = TIME_PATTERN.test(source.end) ? source.end : DEFAULT_APPEARANCE.end;
    if (start === end) ({ start, end } = DEFAULT_APPEARANCE);
    const accent = typeof source.accent === "string" && ACCENT_PATTERN.test(source.accent)
      ? source.accent.toLowerCase() : paletteFor(mode).accent;
    const background = typeof source.background === "string" && ACCENT_PATTERN.test(source.background) ? source.background.toLowerCase() : null;
    const text = typeof source.text === "string" && ACCENT_PATTERN.test(source.text) ? source.text.toLowerCase() : null;
    const contrast = source.contrast === "high" ? "high" : "standard";
    const materials = ["original", "dim", "reader"].includes(source.materials) ? source.materials : "original";
    return { mode, automation, start, end, accent, background, text, contrast, materials };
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
  const mix = (from, to, amount) => from.map((channel, index) => Math.round(channel + (to[index] - channel) * amount));

  function darkBackground(color) {
    const rgb = rgbChannels(color);
    let adjusted = rgb;
    for (let step = 1; luminance(adjusted) > 0.045; step++) adjusted = mix(rgb, [0, 0, 0], step / 100);
    return adjusted;
  }

  function readableForeground(color, background, ratio = 4.5) {
    const rgb = rgbChannels(color);
    let adjusted = rgb;
    for (let step = 1; contrastRatio(adjusted, background) < ratio; step++) adjusted = mix(rgb, [255, 255, 255], step / 100);
    return rgbHex(adjusted);
  }

  // Derive all related surfaces together so custom backgrounds retain hierarchy
  // and readable text, controls and selection colors throughout the interface.
  function themePalette(preferences) {
    const value = normalizeAppearance(preferences);
    const base = paletteFor(value.mode);
    const customSurface = Boolean(value.background || !base.surface);
    const page = customSurface ? darkBackground(value.background || base.page) : rgbChannels(base.page);
    const white = [255, 255, 255];
    const surface = customSurface ? mix(page, white, 0.045) : rgbChannels(base.surface);
    const hover = customSurface ? mix(page, white, 0.11) : rgbChannels(base.hover);
    const palette = {
      page: rgbHex(page), surface: rgbHex(surface), hover: rgbHex(hover),
      ...(customSurface ? {
        floating: rgbHex(mix(page, white, 0.07)), raised: rgbHex(mix(page, white, 0.09)),
        sunken: rgbHex(mix(page, [0, 0, 0], 0.25)), border: rgbHex(mix(page, white, 0.16)),
        "border-subtle": rgbHex(mix(page, white, 0.09)), "control-border": readableForeground("#768390", hover, 3)
      } : {})
    };
    palette.text = readableForeground(value.text || base.text, hover);
    palette.subtle = readableForeground(value.text || !base.subtle ? rgbHex(mix(rgbChannels(palette.text), page, 0.18)) : base.subtle, hover);
    palette.muted = readableForeground(value.text ? rgbHex(mix(rgbChannels(palette.text), page, 0.30)) : (base.muted || rgbHex(mix(rgbChannels(palette.text), page, 0.30))), hover);
    palette.accent = readableForeground(value.accent, hover);
    if (customSurface) {
      palette.success = readableForeground("#57d68d", hover);
      palette.warning = readableForeground("#eac55f", hover);
      palette.error = readableForeground("#ff919a", hover);
    }
    const accent = rgbChannels(palette.accent);
    for (let strength = 24; strength >= 0; strength--) {
      const selected = mix(surface, accent, strength / 100);
      if ([palette.accent, palette.text, palette.subtle, palette.muted].every(color => contrastRatio(rgbChannels(color), selected) >= 4.5)) {
        palette.selected = rgbHex(selected);
        break;
      }
    }
    return palette;
  }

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
      const appearance = `${theme}:${preferences.accent}:${preferences.background}:${preferences.text}:${preferences.contrast}:${preferences.materials}`;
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

  const api = { DEFAULT_APPEARANCE, ACCENT_PRESETS, PALETTES, paletteFor, themePalette, normalizeAppearance, readableAccent, accentSelection, AUTOMATION_MODES, resolveAppearance, createAppearanceScheduler };
  if (typeof module === "object" && module.exports) module.exports = api;
  else globalThis.UWEclipseAppearance = api;
})();
