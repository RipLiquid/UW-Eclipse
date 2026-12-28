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

  // Open roots can be attached well after a custom element has connected or
  // upgraded. Notify the isolated theme on attachment, before the next paint.
  // Keep the native return value, exceptions and closed-root behavior intact.
  const attachShadow = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function (...args) {
    const shadow = Reflect.apply(attachShadow, this, args);
    if (shadow.mode === "open") {
      queueMicrotask(() => {
        if (this.isConnected) {
          this.dispatchEvent(new Event("uw-eclipse:shadow-attached", { bubbles: true, composed: true }));
        }
      });
    }
    return shadow;
  };
  document.addEventListener("uw-eclipse:request-shadow-bridge", () => {
    document.dispatchEvent(new Event("uw-eclipse:shadow-bridge-ready"));
  });
  document.dispatchEvent(new Event("uw-eclipse:shadow-bridge-ready"));

  // Older browsers lack the Navigation API. History changes there do not
  // emit popstate, so signal same-document navigation immediately.
  if (!window.navigation) {
    for (const method of ["pushState", "replaceState"]) {
      const original = history[method];
      history[method] = function (...args) {
        const result = Reflect.apply(original, this, args);
        document.dispatchEvent(new Event("uw-eclipse:location-changed"));
        return result;
      };
    }
  }
})();
