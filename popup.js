"use strict";

const { DEFAULT_APPEARANCE, normalizeAppearance, createAppearanceScheduler } = UWEclipseAppearance;
const options = [...document.querySelectorAll("input[name=mode]")];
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
const controls = [...options, ...automationOptions, start, end];
const forcedColors = window.matchMedia("(forced-colors: active)");
const names = { github: "GitHub Dark", oled: "OLED Dark", site: "Site default" };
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
  scheduler.setPreferences(preferences);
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
    message.textContent = "This workflow uses LEARN's default appearance. Your settings resume on other pages.";
  } else if (forcedColors.matches) {
    message.textContent = "System high contrast is active. Your theme resumes when it ends.";
  } else if (currentPolicy !== "interface") {
    message.textContent = "Open or refresh a LEARN page to preview your appearance.";
  } else if (preferences.automation !== "manual") {
    message.textContent = `Currently using ${names[currentTheme]}. ${preferences.automation === "system" ? "Following your system." : "Following your schedule."}`;
  } else {
    message.textContent = `Currently using ${names[currentTheme]}.`;
  }
}

async function checkPage() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id === undefined) return;
    const response = await chrome.tabs.sendMessage(tab.id, { type: "learn-dark:status" }, { frameId: 0 });
    currentPolicy = response?.policy;
  } catch {
    currentPolicy = undefined;
  }
}

function setBusy(busy) {
  controls.forEach(control => { control.disabled = busy; });
  automation.setAttribute("aria-disabled", String(busy));
  saveScheduleButton.disabled = busy || validationError || !scheduleChanged;
}

async function save(next) {
  const focused = document.activeElement;
  setBusy(true);
  const before = revision;
  try {
    await chrome.storage.local.set({ appearance: next });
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

for (const option of options) {
  option.addEventListener("change", () => {
    save({ ...preferences, mode: option.value });
  });
}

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

chrome.storage.onChanged.addListener((changes, area) => {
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
    const result = await chrome.storage.local.get({ appearance: null, mode: DEFAULT_APPEARANCE.mode });
    if (before === revision) render(normalizeAppearance(result.appearance, result.mode));
    await checkPage();
    updateMessage();
    setBusy(false);
  } catch {
    message.textContent = "Couldn't load your appearance setting.";
  }
}

initialize();
