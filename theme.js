(() => {
  "use strict";

  const controller = UWLearnDarkCore.createController();
  let revision = 0;

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !changes.mode) return;
    revision++;
    controller.setTheme(changes.mode.newValue);
  });

  const initialRevision = revision;
  chrome.storage.local.get({ mode: UWLearnDarkCore.DEFAULT_THEME }, result => {
    if (chrome.runtime.lastError || revision !== initialRevision) return;
    controller.setTheme(result.mode);
  });

  // If the preview is disabled/reloaded, refresh the tab to remove the
  // browser's previously injected content scripts and stylesheet.
  chrome.runtime.onMessage.addListener((message, _sender, respond) => {
    if (message?.type === "learn-dark:status") {
      controller.update();
      respond({ policy: controller.getPolicy() });
    }
  });
})();
