(() => {
  "use strict";

  const controller = UWLearnDarkCore.createController();
  const { DEFAULT_APPEARANCE, normalizeAppearance, readableAccent, accentSelection, themePalette, createAppearanceScheduler } = UWEclipseAppearance;
  const scheduler = createAppearanceScheduler(window, (theme, preferences) => {
    const customPalette = !["github", "oled", "site"].includes(theme) || preferences.background || preferences.text;
    const palette = customPalette ? themePalette(preferences) : null;
    controller.setTheme(theme, {
      palette,
      accent: palette?.accent || (preferences.accent === DEFAULT_APPEARANCE.accent ? null : readableAccent(preferences.accent)),
      selected: palette?.selected || accentSelection(preferences.accent, theme),
      contrast: preferences.contrast,
      materials: preferences.materials
    });
  });
  let revision = 0;

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !changes.appearance) return;
    revision++;
    scheduler.setPreferences(changes.appearance.newValue);
  });

  const initialRevision = revision;
  chrome.storage.local.get({ appearance: null, mode: DEFAULT_APPEARANCE.mode }, result => {
    if (chrome.runtime.lastError || revision !== initialRevision) return;
    scheduler.setPreferences(normalizeAppearance(result.appearance, result.mode));
  });

  // An extension reload requires a page refresh to replace its content script.
  chrome.runtime.onMessage.addListener((message, _sender, respond) => {
    if (message?.type === "learn-dark:status") {
      scheduler.refresh();
      controller.update();
      respond({ policy: controller.getPolicy() });
    }
  });
})();
