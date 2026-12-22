(() => {
  "use strict";

  // Brightspace defines its components in the page's JavaScript world.
  // Forward definition readiness to the isolated content script through
  // DOM events, without changing the site's custom element registry.
  const waiting = new Set();
  document.addEventListener("uw-eclipse:watch-definition", event => {
    const name = event.detail;
    if (typeof name !== "string" || !name.includes("-") || waiting.has(name)) return;
    waiting.add(name);
    customElements.whenDefined(name).then(() => {
      waiting.delete(name);
      document.dispatchEvent(new CustomEvent("uw-eclipse:definition-ready", { detail: name }));
    }, () => waiting.delete(name));
  });

  document.dispatchEvent(new Event("uw-eclipse:definition-bridge-ready"));
})();
