"use strict";

const options = [...document.querySelectorAll("input[name=mode]")];
const message = document.getElementById("message");
let activeTab;
let currentPolicy;

function updateSelection(mode) {
  const normalized = mode === "dark" || mode === "system" ? "native" : mode;
  const selected = options.find(option => option.value === normalized) ?? options[0];
  selected.checked = true;
}

function updateMessage(saved = false) {
  if (currentPolicy === "excluded") {
    message.textContent = "This workflow uses LEARN's default appearance. Your selected theme resumes on other pages.";
  } else if (currentPolicy === "interface") {
    message.textContent = saved ? "Appearance updated." : "Applies automatically to LEARN.";
  } else {
    message.textContent = "Open or refresh a LEARN page to preview this theme.";
  }
}

async function checkPage() {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    activeTab = tabs[0]?.id;
    if (activeTab === undefined) return;
    const response = await chrome.tabs.sendMessage(activeTab, { type: "learn-dark:status" }, { frameId: 0 });
    currentPolicy = response?.policy;
  } catch {
    currentPolicy = undefined;
  }
}

async function initialize() {
  options.forEach(option => { option.disabled = true; });
  try {
    const result = await chrome.storage.local.get({ mode: "native" });
    updateSelection(result.mode);
    await checkPage();
    updateMessage();
    options.forEach(option => { option.disabled = false; });
  } catch {
    message.textContent = "Couldn't load your appearance setting.";
  }
}

for (const option of options) {
  option.addEventListener("change", async () => {
    try {
      await chrome.storage.local.set({ mode: option.value });
      updateMessage(true);
    } catch {
      message.textContent = "Couldn't save your appearance setting.";
      try {
        const result = await chrome.storage.local.get({ mode: "native" });
        updateSelection(result.mode);
      } catch {
        // The previous preference could not be recovered.
      }
    }
  });
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.mode) updateSelection(changes.mode.newValue);
});

initialize();
