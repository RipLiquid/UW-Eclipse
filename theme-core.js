(() => {
  "use strict";

  const LEARN_HOST = "learn.uwaterloo.ca";
  const NATIVE_ATTRIBUTE = "data-color-mode";
  const THEME_ATTRIBUTE = "data-uw-learn-theme";
  const EDITOR_ATTRIBUTE = "data-uw-learn-editor";
  const DEFAULT_THEME = "github";
  const THEMES = [DEFAULT_THEME, "oled", "site"];

  function normalizeTheme(value) {
    // Old Native Dark and prototype preferences resolve to the new default.
    return THEMES.includes(value) ? value : DEFAULT_THEME;
  }

  function pagePolicy(address) {
    let url;
    try {
      url = new URL(address);
    } catch {
      return "outside";
    }
    if (url.protocol !== "https:" || url.hostname !== LEARN_HOST) return "outside";

    const path = url.pathname.toLowerCase();
    if (!path.startsWith("/d2l/")) return "outside";

    if (/self[-_]?registration|self[-_]?register/.test(path)) return "excluded";

    // Progress reports are ordinary read-only LEARN UI.
    if (path.startsWith("/d2l/le/userprogress/")) return "interface";

    // Allow only the known quiz list and completed-result routes. All other
    // quiz routes, including pre-attempt pages and frames, use the site theme.
    if (/(?:^|\/)(?:quizzing|quizzes|quiz)(?:\/|$)/.test(path)) {
      return /\/quizzing\/(?:quizzing|user\/quizzes_list)\.d2l$/.test(path) ||
        /\/quizzing\/user\/quiz_submissions(?:_attempt)?\.d2l$/.test(path)
        ? "interface" : "excluded";
    }

    // The survey list is safe to theme; the answering workflow is excluded.
    if (/(?:^|\/)(?:surveys?|surveying)(?:\/|$)/.test(path)) {
      return /\/survey\/(?:surveys|user\/surveys_list)\.d2l$/.test(path) ? "interface" : "excluded";
    }

    // The quicklink can redirect into an assessment. Leave its transient
    // document unthemed until the destination is classified.
    if (path.includes("/quicklink/") &&
      /^(quiz|quizzing|survey)$/i.test(url.searchParams.get("type") || "")) {
      return "excluded";
    }

    return "interface";
  }

  function framePolicy(win) {
    // An assessment's entire same-origin frame tree must use the site theme.
    let current = win;
    try {
      while (true) {
        if (pagePolicy(current.location.href) === "excluded" ||
            (current !== win && current.document?.querySelector(ASSESSMENT_SELECTOR))) return "excluded";
        if (current === current.parent) break;
        current = current.parent;
      }
    } catch {
      // A cross-origin ancestor is outside our extension's control.
    }

    if (win === win.top) return pagePolicy(win.location.href);

    const frame = win.frameElement;
    if (frame?.matches("iframe.tox-edit-area__iframe, iframe.mce-edit-area__iframe")) {
      return "editor";
    }
    // Course materials and PDF rendering frames retain their authored colors.
    if (frame?.matches(".d2l-fileviewer-rendered-pdf, .d2l-iframe-fit-user-content, .d2l-iframe-context-provider-allowed")) {
      return "outside";
    }

    // Only actual LEARN interface documents are eligible for the palette.
    return pagePolicy(win.location.href);
  }

  // Defensive fallback for assessments opened in an embedded or SPA view.
  const ASSESSMENT_SELECTOR =
    "form[action*='quiz_attempt' i], form[action*='quiz_start_frame' i], " +
    "form[action*='survey_attempt' i], form[action*='survey_take' i], " +
    "form[action*='survey_start' i], #QuizAttemptForm, #SurveyAttemptForm, " +
    "d2l-quiz-attempt, d2l-survey-attempt";

  // Some older Brightspace components use primitive colors within nested
  // shadow roots. A document stylesheet cannot reach those component parts.
  // Install narrowly scoped compatibility rules, enabled only by our root
  // theme attribute. Returning to Site default disables them automatically.
  const SHADOW_RULES = `
    :host(:is(d2l-button, d2l-input-text, d2l-input-search, d2l-input-number,
      d2l-input-textarea, d2l-input-date, d2l-input-time, d2l-select)):host-context(html[data-uw-learn-theme]) {
      --d2l-theme-border-color-standard: var(--uw-control-border) !important;
    }
    :host-context(html[data-uw-learn-theme]) :where(
      a[href], button, summary, input:not([type="hidden"]), textarea, select,
      [role="button"], [role="link"], [role="checkbox"], [role="radio"],
      [role="tab"], [role="menuitem"], [tabindex]:not([tabindex="-1"])
    ):focus-visible {
      outline: 2px solid var(--uw-focus) !important;
      outline-offset: 2px !important;
    }
    :host(d2l-card):host-context(html[data-uw-learn-theme]) {
      background-color: var(--uw-surface) !important;
      border-color: var(--uw-border) !important;
      color: var(--uw-text) !important;
    }
    :host(d2l-card-content-meta):host-context(html[data-uw-learn-theme]),
    :host(d2l-object-property-list):host-context(html[data-uw-learn-theme]),
    :host(d2l-object-property-list-item):host-context(html[data-uw-learn-theme]) {
      color: var(--uw-subtle) !important;
    }
    :host-context(html[data-uw-learn-theme]) :is(
      d2l-card, .d2l-card-container, .d2l-card-content,
      .d2l-enrollment-card-content-flex
    ) {
      background-color: var(--uw-surface) !important;
      color: var(--uw-text) !important;
      border-color: var(--uw-border) !important;
    }
    :host-context(html[data-uw-learn-theme]) :is(
      .d2l-organization-name, .d2l-enrollment-card-content-flex a
    ) { color: var(--uw-text) !important; }
    :host-context(html[data-uw-learn-theme]) :is(
      .d2l-organization-image, .d2l-enrollment-card-status-indicator
    ) {
      background-color: var(--uw-surface) !important;
      border-color: var(--uw-border) !important;
    }
    :host(d2l-tabs):host-context(html[data-uw-learn-theme]) {
      --d2l-tabs-background-color: var(--uw-page) !important;
    }
    :host(d2l-tabs):host-context(.d2l-widget):host-context(html[data-uw-learn-theme]) {
      --d2l-tabs-background-color: var(--uw-surface) !important;
    }
    :host-context(html[data-uw-learn-theme]) :is(
      .d2l-tabs-scroll-next-container, .d2l-tabs-scroll-previous-container,
      .d2l-tabs-scroll-prev-container
    ) {
      background-color: var(--d2l-tabs-background-color, var(--uw-surface)) !important;
      box-shadow: 0 0 12px 18px var(--d2l-tabs-background-color, var(--uw-surface)) !important;
    }
    :host-context(html[data-uw-learn-theme]) :is(
      .d2l-dialog-outer, .d2l-dialog-content, .d2l-dialog-header,
      .d2l-dialog-footer, .d2l-menu-item, .d2l-dropdown-content
    ) {
      background-color: var(--uw-floating) !important;
      color: var(--uw-text) !important;
      border-color: var(--uw-border) !important;
    }
    :host-context(html[data-uw-learn-theme]) .d2l-menu-item:hover {
      background-color: var(--uw-hover) !important;
    }
    :host(d2l-empty-state-simple):host-context(html[data-uw-learn-theme]),
    :host(d2l-empty-state-simple):host-context(html[data-uw-learn-theme]) .state-container {
      background-color: var(--uw-page) !important;
      color: var(--uw-text) !important;
      border-color: var(--uw-border) !important;
    }
    :host(d2l-html-block):host-context(html[data-uw-learn-theme]) a:not([style]) {
      color: var(--uw-link) !important;
      text-decoration: underline;
      text-underline-offset: 0.12em;
    }
    :host(d2l-floating-buttons):host-context(html[data-uw-learn-theme]) .d2l-floating-buttons-container {
      background-color: color-mix(in srgb, var(--uw-surface) 96%, transparent) !important;
      color: var(--uw-text) !important;
      border-color: var(--uw-border) !important;
    }
    :host(d2l-rubric-criteria-group):host-context(html[data-uw-learn-theme]) :is(table, tbody, tr, td, th) {
      background-color: var(--uw-page) !important;
      color: var(--uw-text) !important;
      border-color: var(--uw-border) !important;
    }
    :host(d2l-rubric-criteria-group):host-context(html[data-uw-learn-theme]) :is(th, td.criteria) {
      background-color: var(--uw-surface) !important;
    }
    :host(d2l-rubric-overall-score):host-context(html[data-uw-learn-theme]) .overall-level {
      background-color: var(--uw-page) !important;
      color: var(--uw-text) !important;
      border-color: var(--uw-border) !important;
    }
    :host(d2l-rubric-criteria-group):host-context(html[data-uw-learn-theme]) td.criterion-cell.selected,
    :host(d2l-rubric-overall-score):host-context(html[data-uw-learn-theme]) .overall-level[data-achieved] {
      background-color: var(--uw-selected) !important;
      color: var(--uw-text) !important;
      border-color: var(--uw-link) !important;
    }
    :host(d2l-rubric-total-score):host-context(html[data-uw-learn-theme]),
    :host(d2l-rubric-total-score):host-context(html[data-uw-learn-theme]) .out-of-container,
    :host-context(html[data-uw-learn-theme]) d2l-rubric-adapter .compact-divider,
    :host(d2l-rubric-overall-score):host-context(html[data-uw-learn-theme]) .rubric-overall-score-header {
      border-color: var(--uw-border) !important;
    }
    :host(d2l-rubric-overall-score):host-context(html[data-uw-learn-theme]) .overall-level[data-achieved] d2l-icon[icon="tier1:check"],
    :host(d2l-rubric-criterion-cell):host-context(html[data-uw-learn-theme]) d2l-icon[icon="tier1:check"] {
      --d2l-icon-fill-color: var(--uw-link) !important;
      color: var(--uw-link) !important;
    }
    :host(d2l-rubric-criterion-cell):host-context(html[data-uw-learn-theme]) .cell-container {
      color: var(--uw-text) !important;
    }
    :host-context(html[data-uw-learn-theme]) :is(
      .d2l-htmleditor-container, .d2l-htmleditor-toolbar-container,
      .d2l-htmleditor-footer-container, .d2l-htmleditor-editor-container,
      .tox-tinymce, .tox-editor-container, .tox-editor-header,
      .tox-edit-area__iframe
    ) {
      background-color: var(--uw-surface) !important;
      border-color: var(--uw-border) !important;
      color: var(--uw-text) !important;
    }
    :host(d2l-htmleditor-button-menu):host-context(html[data-uw-learn-theme]) button,
    :host(d2l-htmleditor-button-toggle):host-context(html[data-uw-learn-theme]) button,
    :host(d2l-htmleditor-button):host-context(html[data-uw-learn-theme]) button {
      color: var(--uw-text) !important;
      border-color: var(--uw-border) !important;
    }
    :host(d2l-htmleditor-word-count-button):host-context(html[data-uw-learn-theme]) button {
      color: var(--uw-subtle) !important;
    }
    :host(d2l-htmleditor-button-menu):host-context(html[data-uw-learn-theme]) button:hover,
    :host(d2l-htmleditor-button-toggle):host-context(html[data-uw-learn-theme]) button:hover,
    :host(d2l-htmleditor-button):host-context(html[data-uw-learn-theme]) button:hover {
      background-color: var(--uw-hover) !important;
    }
    :host(d2l-labs-navigation-link-image.d2l-navigation-s-logo):host-context(html[data-uw-learn-theme]) img {
      filter: invert(1) !important;
    }
    :host(d2l-loading-spinner):host-context(html[data-uw-learn-theme]) :is(.outer-circle, .slice path[fill="#fff" i]) {
      fill: var(--uw-floating) !important;
    }
    :host(d2l-loading-spinner):host-context(html[data-uw-learn-theme]) .inner-circle {
      stroke: var(--uw-link) !important;
    }
    :host(d2l-loading-spinner):host-context(html[data-uw-learn-theme]) .slice path[fill="#e6eaf0" i] {
      fill: var(--uw-border) !important;
    }
  `;

  function createShadowCompatibility(win) {
    const document = win.document;
    const sheet = new win.CSSStyleSheet();
    sheet.replaceSync(SHADOW_RULES);
    const observers = new Map();
    const pendingHosts = new Set();
    const watchedDefinitions = new Set();
    let frame = null;
    let probeUntil = 0;
    let lastReconcile = 0;
    let disposed = false;

    function applySheet(shadow) {
      if (shadow.host?.localName.startsWith("d2l-") && !shadow.adoptedStyleSheets.includes(sheet)) {
        shadow.adoptedStyleSheets = [...shadow.adoptedStyleSheets, sheet];
      }
    }

    function inspect(host) {
      const shadow = host.shadowRoot;
      if (shadow) {
        pendingHosts.delete(host);
        observe(shadow);
      } else if (host.localName.includes("-") && !pendingHosts.has(host)) {
        pendingHosts.add(host);
        watchDefinition(host.localName);
        startProbe();
      }
    }

    function discover(tree, visited = new Set()) {
      if (visited.has(tree)) return;
      if (tree.nodeType === 1) {
        visited.add(tree);
        inspect(tree);
      }
      for (const element of tree.querySelectorAll("*")) {
        if (visited.has(element)) continue;
        visited.add(element);
        inspect(element);
      }
    }

    function checkPending() {
      for (const host of pendingHosts) {
        if (!host.isConnected || host.ownerDocument !== document) pendingHosts.delete(host);
        else if (host.shadowRoot) inspect(host);
      }
    }

    function watchDefinition(name) {
      if (watchedDefinitions.has(name)) return;
      watchedDefinitions.add(name);
      requestDefinition(name);
    }

    function requestDefinition(name) {
      document.dispatchEvent(new win.CustomEvent("uw-eclipse:watch-definition", { detail: name }));
    }

    function onDefinitionReady(event) {
      if (watchedDefinitions.has(event.detail)) {
        checkPending();
        startProbe();
      }
    }

    function onBridgeReady() {
      for (const name of watchedDefinitions) requestDefinition(name);
    }

    // Attaching a shadow root to an existing host does not create a mutation
    // in its parent tree. Probe newly seen hosts during hydration, then use
    // a lightweight check of only the remaining candidates.
    function startProbe() {
      if (!pendingHosts.size || document.hidden) return;
      probeUntil = win.performance.now() + 750;
      if (frame !== null) return;
      frame = win.requestAnimationFrame(function probe() {
        checkPending();
        frame = null;
        if (!document.hidden && pendingHosts.size && win.performance.now() < probeUntil) {
          frame = win.requestAnimationFrame(probe);
        }
      });
    }

    function removeRoot(tree, observer) {
      observer.disconnect();
      if (tree.host && tree.adoptedStyleSheets.includes(sheet)) {
        tree.adoptedStyleSheets = tree.adoptedStyleSheets.filter(item => item !== sheet);
      }
      observers.delete(tree);
    }

    function prune() {
      for (const [tree, observer] of observers) {
        if (tree.host && (!tree.host.isConnected || tree.host.ownerDocument !== document)) {
          removeRoot(tree, observer);
        }
      }
      checkPending();
    }

    function observe(tree) {
      applySheet(tree);
      if (observers.has(tree)) return;
      const observer = new win.MutationObserver(records => {
        if (disposed) return;
        applySheet(tree);
        const visited = new Set();
        let removedElements = false;
        for (const record of records) {
          for (const node of record.addedNodes) {
            if (node.nodeType === 1 && node.isConnected && node.ownerDocument === document) discover(node, visited);
          }
          removedElements ||= Array.from(record.removedNodes).some(node => node.nodeType === 1);
        }
        if (removedElements) prune();
      });
      observers.set(tree, observer);
      observer.observe(tree, { childList: true, subtree: true });
      discover(tree);
    }

    // Reconcile infrequently to cover unusual hosts, replaced component
    // stylesheets and open shadow roots that appeared without notification.
    function reconcile() {
      lastReconcile = win.performance.now();
      prune();
      for (const tree of Array.from(observers.keys())) {
        applySheet(tree);
        discover(tree);
      }
    }

    function maintain() {
      checkPending();
      for (const tree of observers.keys()) applySheet(tree);
      if (win.performance.now() - lastReconcile >= 10000) reconcile();
    }

    // Brightspace caches the surrounding background on each tabs host at
    // connection time. Recompute a cached color when the site theme returns.
    function restoreTabBackgrounds() {
      for (const tree of observers.keys()) {
        const host = tree.host;
        if (host?.localName !== "d2l-tabs" || !host.isConnected) continue;
        const property = "--d2l-tabs-background-color";
        if (!host.style.getPropertyValue(property)) continue;
        let ancestor = host;
        while (ancestor) {
          const color = win.getComputedStyle(ancestor).backgroundColor;
          if (color !== "rgba(0, 0, 0, 0)" && color !== "transparent") {
            if (color === "rgb(255, 255, 255)") host.style.removeProperty(property);
            else host.style.setProperty(property, color);
            break;
          }
          ancestor = ancestor.assignedSlot || ancestor.parentElement || ancestor.getRootNode().host;
        }
      }
    }

    function dispose() {
      disposed = true;
      if (frame !== null) win.cancelAnimationFrame(frame);
      document.removeEventListener("uw-eclipse:definition-ready", onDefinitionReady);
      document.removeEventListener("uw-eclipse:definition-bridge-ready", onBridgeReady);
      restoreTabBackgrounds();
      for (const [tree, observer] of observers) removeRoot(tree, observer);
      pendingHosts.clear();
      watchedDefinitions.clear();
    }

    document.addEventListener("uw-eclipse:definition-ready", onDefinitionReady);
    document.addEventListener("uw-eclipse:definition-bridge-ready", onBridgeReady);
    observe(document);
    lastReconcile = win.performance.now();
    return { reconcile, maintain, dispose };
  }

  function createController(win = window) {
    const document = win.document;
    let theme = "site";
    let root = null;
    let originalNative = null;
    let ownsNative = false;
    let rootObserver = null;
    let documentObserver = null;
    let timer = null;
    let disposed = false;
    let lastPolicy = null;
    let assessmentPresent = false;
    let shadowCompatibility = null;

    function restore() {
      if (!root) return;
      if (ownsNative && root.getAttribute(NATIVE_ATTRIBUTE) === "dark") {
        if (originalNative === null) root.removeAttribute(NATIVE_ATTRIBUTE);
        else root.setAttribute(NATIVE_ATTRIBUTE, originalNative);
      }
      ownsNative = false;
      root.removeAttribute(THEME_ATTRIBUTE);
      root.removeAttribute(EDITOR_ATTRIBUTE);
    }

    function update() {
      if (disposed) return;
      if (!document.documentElement) return;

      if (root !== document.documentElement) {
        restore();
        shadowCompatibility?.dispose();
        shadowCompatibility = null;
        rootObserver?.disconnect();
        root = document.documentElement;
        rootObserver = new win.MutationObserver(update);
        rootObserver.observe(root, { attributes: true, attributeFilter: [NATIVE_ATTRIBUTE] });
      }

      const policy = framePolicy(win);
      const eligible = policy !== "outside" && policy !== "excluded";
      assessmentPresent = eligible && Boolean(document.querySelector(ASSESSMENT_SELECTOR));
      const active = eligible && !assessmentPresent;
      lastPolicy = active ? policy : policy === "outside" ? "outside" : "excluded";

      if (theme === "site" || !active) {
        restore();
        shadowCompatibility?.dispose();
        shadowCompatibility = null;
        return;
      }

      if (policy === "editor") {
        // Only the editing surface is styled; the content HTML is unmodified.
        if (ownsNative || shadowCompatibility) {
          shadowCompatibility?.dispose();
          shadowCompatibility = null;
          restore();
        }
        if (root.getAttribute(EDITOR_ATTRIBUTE) !== theme) root.setAttribute(EDITOR_ATTRIBUTE, theme);
        return;
      }

      if (root.hasAttribute(EDITOR_ATTRIBUTE)) root.removeAttribute(EDITOR_ATTRIBUTE);
      const currentNative = root.getAttribute(NATIVE_ATTRIBUTE);
      if (!ownsNative || currentNative !== "dark") originalNative = currentNative;
      ownsNative = true;
      if (currentNative !== "dark") root.setAttribute(NATIVE_ATTRIBUTE, "dark");
      if (root.getAttribute(THEME_ATTRIBUTE) !== theme) root.setAttribute(THEME_ATTRIBUTE, theme);
      shadowCompatibility ??= createShadowCompatibility(win);
    }

    function setTheme(value) {
      if (disposed) return;
      theme = normalizeTheme(value);
      if (theme === "site") {
        if (timer !== null) win.clearInterval(timer);
        timer = null;
      } else if (timer === null) {
        // Only active dark preferences need a periodic route/shadow fallback.
        timer = win.setInterval(refreshOnVisible, 750);
      }
      update();
    }

    function refreshOnVisible() {
      if (!document.hidden) {
        update();
        shadowCompatibility?.maintain();
      }
    }

    function refreshRendered() {
      update();
      shadowCompatibility?.reconcile();
    }

    function onDocumentChanges(records) {
      if (root !== document.documentElement) {
        update();
        return;
      }
      if (theme === "site" || lastPolicy === "outside" || (lastPolicy === "excluded" && !assessmentPresent)) return;
      // Catch embedded assessment forms before the next paint, including
      // forms whose action or id changes, while ordinary DOM updates go
      // straight to the shadow compatibility observer.
      const changedAssessment = records.some(record => {
        if (record.type === "attributes") return assessmentPresent || record.target.matches(ASSESSMENT_SELECTOR);
        if (assessmentPresent && record.removedNodes.length) return true;
        return Array.from(record.addedNodes).some(node => node.nodeType === 1 &&
          (node.matches(ASSESSMENT_SELECTOR) || node.querySelector(ASSESSMENT_SELECTOR)));
      });
      if (changedAssessment) update();
    }

    // Full document loads run at document_start. Same-document navigation,
    // delayed frames and script-driven route changes are also covered.
    documentObserver = new win.MutationObserver(onDocumentChanges);
    documentObserver.observe(document, {
      childList: true, subtree: true, attributes: true, attributeFilter: ["id", "action"]
    });
    document.addEventListener("DOMContentLoaded", refreshRendered);
    win.addEventListener("load", refreshRendered);
    document.addEventListener("visibilitychange", refreshOnVisible);
    win.addEventListener("pageshow", update);
    win.addEventListener("popstate", update);
    win.addEventListener("hashchange", update);
    win.navigation?.addEventListener("currententrychange", update);

    function dispose() {
      disposed = true;
      rootObserver?.disconnect();
      documentObserver?.disconnect();
      win.clearInterval(timer);
      document.removeEventListener("DOMContentLoaded", refreshRendered);
      win.removeEventListener("load", refreshRendered);
      document.removeEventListener("visibilitychange", refreshOnVisible);
      win.removeEventListener("pageshow", update);
      win.removeEventListener("popstate", update);
      win.removeEventListener("hashchange", update);
      win.navigation?.removeEventListener("currententrychange", update);
      restore();
      shadowCompatibility?.dispose();
    }

    return { setTheme, update, dispose, getPolicy: () => lastPolicy };
  }

  const api = { DEFAULT_THEME, THEMES, normalizeTheme, pagePolicy, framePolicy, createController };
  if (typeof module === "object" && module.exports) module.exports = api;
  else globalThis.UWLearnDarkCore = api;
})();
