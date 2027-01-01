"use strict";

const { DEFAULT_APPEARANCE, ACCENT_PRESETS, PALETTES, paletteFor, themePalette, normalizeAppearance, readableAccent, accentSelection, createAppearanceScheduler } = UWEclipseAppearance;
const extensionApi = globalThis.browser ?? chrome;
const options = [...document.querySelectorAll("input[name=mode]")];
const themeRail = document.getElementById("theme-rail");
const switching = document.getElementById("switching");
const automation = document.getElementById("automation");
const automationValue = document.getElementById("automation-value");
const automationOptions = [...document.querySelectorAll("[data-automation]")];
const saveScheduleButton = document.getElementById("save-schedule");
const schedule = document.getElementById("schedule");
const start = document.getElementById("start");
const end = document.getElementById("end");
const siteOption = document.getElementById("site-option");
const legend = document.getElementById("appearance-legend");
const message = document.getElementById("message");
const accentPicker = document.getElementById("accent-picker");
const accentHex = document.getElementById("accent-hex");
const applyAccent = document.getElementById("apply-accent");
const accentFeedback = document.getElementById("accent-feedback");
const backgroundPicker = document.getElementById("background-picker");
const backgroundHex = document.getElementById("background-hex");
const textPicker = document.getElementById("text-picker");
const textHex = document.getElementById("text-hex");
const paletteFeedback = document.getElementById("palette-feedback");
const contrast = document.getElementById("high-contrast");
const materialOptions = [...document.querySelectorAll("input[name=materials]")];
const materialsDescription = document.getElementById("materials-description");
const resetCustomization = document.getElementById("reset-customization");
const presetContainer = document.getElementById("accent-presets");
const presetButtons = Object.entries(ACCENT_PRESETS).map(([name, color]) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "accent-preset";
  button.setAttribute("aria-label", name);
  button.title = name;
  button.style.setProperty("--preset-color", color);
  button.dataset.accent = color;
  presetContainer.append(button);
  return button;
});
const controls = [...options, ...automationOptions, start, end, ...presetButtons, accentPicker, accentHex, backgroundPicker, backgroundHex, textPicker, textHex, contrast, ...materialOptions, resetCustomization];
const forcedColors = window.matchMedia("(forced-colors: active)");
const names = { github: "GitHub Dark", oled: "OLED Dark", nord: "Nord", dracula: "Dracula", midnight: "Midnight", site: "Site default" };
let preferences = DEFAULT_APPEARANCE;
let currentPolicy;
let currentTheme = preferences.mode;
let revision = 0;
let validationError = false;
let scheduleChanged = false;
const scheduler = createAppearanceScheduler(window, theme => {
  currentTheme = theme;
  updateMessage();
});

function render(value) {
  preferences = normalizeAppearance(value);
  options.find(option => option.value === preferences.mode).checked = true;
  for (const option of automationOptions) {
    const selected = option.dataset.automation === preferences.automation;
    option.setAttribute("aria-pressed", String(selected));
    if (selected) automationValue.textContent = option.textContent;
  }
  start.value = preferences.start;
  end.value = preferences.end;
  schedule.hidden = preferences.automation !== "schedule";
  siteOption.hidden = preferences.automation !== "manual";
  legend.textContent = preferences.automation === "manual" ? "Appearance" : "Dark palette";
  validationError = false;
  scheduleChanged = false;
  saveScheduleButton.disabled = true;
  start.removeAttribute("aria-invalid");
  end.removeAttribute("aria-invalid");
  renderCustomization();
  scheduler.setPreferences(preferences);
}

function renderCustomization() {
  const base = paletteFor(preferences.mode);
  accentPicker.value = preferences.accent;
  accentHex.value = preferences.accent;
  backgroundPicker.value = backgroundHex.value = preferences.background || base.page;
  textPicker.value = textHex.value = preferences.text || base.text;
  contrast.checked = preferences.contrast === "high";
  materialOptions.find(option => option.value === preferences.materials).checked = true;
  materialsDescription.textContent = {
    original: "Keep embedded documents as authored.",
    dim: "Dim supported embedded documents without changing their colours.",
    reader: "Darken light HTML course pages and dim PDF previews."
  }[preferences.materials];
  for (const button of presetButtons) button.setAttribute("aria-pressed", String(button.dataset.accent === preferences.accent));
  updateAccentPreview();
}

function draftColors() {
  const base = paletteFor(preferences.mode);
  const values = [accentHex, backgroundHex, textHex].map(input => input.value.trim().toLowerCase());
  if (!values.every(value => /^#[0-9a-f]{6}$/.test(value))) return null;
  const [accent, background, text] = values;
  return { ...preferences, accent, background: background === base.page ? null : background, text: text === base.text ? null : text };
}

function updateAccentPreview() {
  const value = accentHex.value.trim();
  const valid = /^#[0-9a-f]{6}$/i.test(value);
  const accent = valid ? readableAccent(value) : readableAccent(preferences.accent);
  const root = document.documentElement;
  root.style.setProperty("--popup-accent", accent);
  root.style.setProperty("--popup-accent-hover", accent === DEFAULT_APPEARANCE.accent ? "#84c4ff" : `color-mix(in srgb, ${accent} 75%, white)`);
  root.style.setProperty("--popup-selected", accent === DEFAULT_APPEARANCE.accent ? "#1f3450" : accentSelection(accent, "github"));
  for (const [hex, picker] of [[accentHex, accentPicker], [backgroundHex, backgroundPicker], [textHex, textPicker]]) {
    const validColor = /^#[0-9a-f]{6}$/i.test(hex.value.trim());
    if (validColor) { hex.removeAttribute("aria-invalid"); picker.value = hex.value.trim(); }
    else hex.setAttribute("aria-invalid", "true");
  }
  const draft = draftColors();
  const palette = themePalette(draft || preferences);
  for (const name of ["page", "text", "accent", "selected"]) root.style.setProperty(`--preview-${name}`, palette[name]);
  applyAccent.disabled = !draft || ["accent", "background", "text"].every(key => draft[key] === preferences[key]);
  accentFeedback.textContent = !valid ? "Enter a hex colour like #58a6ff." : accent !== value.toLowerCase()
    ? `Adjusted to ${palette.accent} for readable contrast.` : palette.accent !== value.toLowerCase() ? `Adjusted to ${palette.accent} for readable contrast.` : "Colours adjust for readable contrast.";
  paletteFeedback.textContent = !draft ? "Enter valid six-digit hex colours." : palette.page !== backgroundHex.value.toLowerCase() || palette.text !== textHex.value.toLowerCase()
    ? `Adjusted for contrast: background ${palette.page}, text ${palette.text}.` : "Dark backgrounds and text adjust for readable contrast.";
}

function updateMessage() {
  if (validationError) {
    message.textContent = "Choose two different valid times.";
    return;
  }
  if (scheduleChanged) {
    message.textContent = "Save your new schedule times.";
    return;
  }
  if (currentPolicy === "excluded") {
    message.textContent = "This workflow uses the site's default appearance. Your settings resume on other pages.";
  } else if (forcedColors.matches) {
    message.textContent = "System high contrast is active. Your theme resumes when it ends.";
  } else if (currentPolicy !== "interface") {
    message.textContent = "Open or refresh a supported Brightspace page to preview your appearance.";
  } else if (preferences.automation !== "manual") {
    message.textContent = `Currently using ${names[currentTheme]}. ${preferences.automation === "system" ? "Following your system." : "Following your schedule."}`;
  } else {
    message.textContent = `Currently using ${names[currentTheme]}.`;
  }
}

async function checkPage() {
  try {
    const [tab] = await extensionApi.tabs.query({ active: true, currentWindow: true });
    if (tab?.id === undefined) return;
    const response = await extensionApi.tabs.sendMessage(tab.id, { type: "learn-dark:status" }, { frameId: 0 });
    currentPolicy = response?.policy;
  } catch {
    currentPolicy = undefined;
  }
}

function setBusy(busy) {
  controls.forEach(control => { control.disabled = busy; });
  if (busy) applyAccent.disabled = true;
  else updateAccentPreview();
  automation.setAttribute("aria-disabled", String(busy));
  saveScheduleButton.disabled = busy || validationError || !scheduleChanged;
}

async function save(next) {
  const focused = document.activeElement;
  setBusy(true);
  const before = revision;
  try {
    await extensionApi.storage.local.set({ appearance: next });
    if (revision === before) render(next);
    updateMessage();
  } catch {
    render(preferences);
    message.textContent = "Couldn't save your appearance setting.";
  } finally {
    setBusy(false);
    // Disabling a focused control during the storage write can move focus to
    // the body. Restore it only if the user has not moved somewhere else.
    if (document.activeElement === document.body && focused !== document.body) {
      const target = focused === saveScheduleButton && focused.disabled ? end : focused;
      if (target.isConnected && !target.disabled && target.getClientRects().length) {
        target.focus({ preventScroll: true });
      }
    }
  }
}

function selectTheme(option) {
  if (option.disabled || option.value === preferences.mode) return;
  const previousDefault = paletteFor(preferences.mode).accent;
  const usesDefault = preferences.accent === previousDefault || (preferences.mode === "site" && Object.values(PALETTES).some(palette => palette.accent === preferences.accent));
  const accent = option.value !== "site" && usesDefault ? paletteFor(option.value).accent : preferences.accent;
  save({ ...preferences, mode: option.value, accent });
}

for (const option of options) option.addEventListener("change", () => selectTheme(option));

// Dragging a radio handle previews the nearest stop without writing storage on every move.
// Measure the stops before expanding a different card so the drag does not chase the animation.
let drag = null;
themeRail.addEventListener("pointerdown", event => {
  if (!options.includes(event.target) || event.target.disabled || !event.isPrimary || event.button !== 0) return;
  drag = {
    id: event.pointerId,
    startY: event.clientY,
    moved: false,
    selected: event.target,
    stops: options.filter(option => option.getClientRects().length).map(option => {
      const bounds = option.getBoundingClientRect();
      return { option, y: bounds.top + bounds.height / 2 };
    })
  };
});
window.addEventListener("pointermove", event => {
  if (!drag || drag.id !== event.pointerId || (!drag.moved && Math.abs(event.clientY - drag.startY) < 5)) return;
  if (!drag.moved) {
    drag.moved = true;
    themeRail.setPointerCapture(event.pointerId);
  }
  const nearest = drag.stops.reduce((closest, stop) => Math.abs(stop.y - event.clientY) < Math.abs(closest.y - event.clientY) ? stop : closest);
  drag.selected = nearest.option;
  nearest.option.checked = true;
});
function finishDrag(event, cancel = false) {
  if (!drag || drag.id !== event.pointerId) return;
  const { moved, selected } = drag;
  drag = null;
  if (!moved) return;
  if (cancel) {
    options.find(option => option.value === preferences.mode).checked = true;
    return;
  }
  selected.focus({ preventScroll: true });
  selectTheme(selected);
}
window.addEventListener("pointerup", event => finishDrag(event));
window.addEventListener("pointercancel", event => finishDrag(event, true));
themeRail.addEventListener("lostpointercapture", event => {
  if (event.target === themeRail) finishDrag(event, true);
});

for (const button of presetButtons) {
  button.addEventListener("click", () => save({ ...preferences, accent: button.dataset.accent }));
}
for (const [hex, picker] of [[accentHex, accentPicker], [backgroundHex, backgroundPicker], [textHex, textPicker]]) {
  picker.addEventListener("input", () => { hex.value = picker.value; updateAccentPreview(); });
  hex.addEventListener("input", updateAccentPreview);
  hex.addEventListener("keydown", event => { if (event.key === "Enter" && !applyAccent.disabled) applyAccent.click(); });
}
applyAccent.addEventListener("click", () => { const draft = draftColors(); if (draft) save(draft); });
contrast.addEventListener("change", () => save({ ...preferences, contrast: contrast.checked ? "high" : "standard" }));
for (const option of materialOptions) {
  option.addEventListener("change", () => save({ ...preferences, materials: option.value }));
}
resetCustomization.addEventListener("click", () => save({ ...preferences, accent: paletteFor(preferences.mode).accent, background: null, text: null, contrast: DEFAULT_APPEARANCE.contrast, materials: DEFAULT_APPEARANCE.materials }));
const customization = document.getElementById("customization");
customization.addEventListener("toggle", () => {
  if (customization.open && document.documentElement.scrollHeight > innerHeight) customization.scrollIntoView({ block: "start" });
});

automation.addEventListener("click", event => {
  if (automation.getAttribute("aria-disabled") === "true") event.preventDefault();
});

for (const option of automationOptions) {
  option.addEventListener("click", () => {
    switching.open = false;
    automation.focus();
    save(normalizeAppearance({ ...preferences, automation: option.dataset.automation }));
  });
}
function closeMenuOutside(event) {
  if (!switching.contains(event.target)) switching.open = false;
}
document.addEventListener("pointerdown", closeMenuOutside);
document.addEventListener("focusin", closeMenuOutside);
forcedColors.addEventListener("change", updateMessage);
switching.addEventListener("keydown", event => {
  if (event.key === "Escape" && switching.open) {
    event.preventDefault();
    event.stopPropagation();
    switching.open = false;
    automation.focus();
  }
});

function validateSchedule() {
  validationError = start.value === end.value || !start.validity.valid || !end.validity.valid;
  scheduleChanged = start.value !== preferences.start || end.value !== preferences.end;
  for (const input of [start, end]) {
    if (validationError) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }
  saveScheduleButton.disabled = validationError || !scheduleChanged;
  updateMessage();
}

start.addEventListener("input", validateSchedule);
end.addEventListener("input", validateSchedule);
saveScheduleButton.addEventListener("click", () => {
  validateSchedule();
  if (!validationError && scheduleChanged) save({ ...preferences, start: start.value, end: end.value });
});

extensionApi.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.appearance) {
    revision++;
    render(changes.appearance.newValue);
    updateMessage();
  }
});

async function initialize() {
  setBusy(true);
  const before = revision;
  try {
    const result = await extensionApi.storage.local.get({ appearance: null, mode: DEFAULT_APPEARANCE.mode });
    if (before === revision) render(normalizeAppearance(result.appearance, result.mode));
    await checkPage();
    updateMessage();
    setBusy(false);
  } catch {
    message.textContent = "Couldn't load your appearance setting.";
  }
}

initialize();
