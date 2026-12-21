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
        if (pagePolicy(current.location.href) === "excluded") return "excluded";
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

  function hasActiveAssessment(document) {
    // Defensive fallback for assessments opened in an embedded or SPA view.
    return Boolean(document.querySelector(
      "form[action*='quiz_attempt'], form[action*='quiz_start_frame'], " +
      "form[action*='survey_attempt'], form[action*='survey_take'], " +
      "form[action*='survey_start'], #QuizAttemptForm, #SurveyAttemptForm, " +
      "d2l-quiz-attempt, d2l-survey-attempt"
    ));
  }

  // Some older Brightspace components use primitive colors within nested
  // shadow roots. A document stylesheet cannot reach those component parts.
  // Install narrowly scoped compatibility rules, enabled only by our root
  // theme attribute. Returning to Site default disables them automatically.
  const SHADOW_RULES = `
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
      .d2l-organization-image, .d2l-tabs-scroll-next-container,
      .d2l-tabs-scroll-prev-container, .d2l-enrollment-card-status-indicator
    ) {
      background-color: var(--uw-surface) !important;
      border-color: var(--uw-border) !important;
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
  `;

  function createShadowCompatibility(win) {
    const sheet = new win.CSSStyleSheet();
    sheet.replaceSync(SHADOW_RULES);
    const patched = new Set();
    let lastScan = 0;

    function scan(force = false) {
      if (!force && Date.now() - lastScan < 1500) return;
      lastScan = Date.now();
      const current = new Set();
      function visit(tree) {
        for (const element of tree.querySelectorAll("*")) {
          const shadow = element.shadowRoot;
          if (!shadow) continue;
          if (element.localName.startsWith("d2l-")) {
            if (!shadow.adoptedStyleSheets.includes(sheet)) {
              shadow.adoptedStyleSheets = [...shadow.adoptedStyleSheets, sheet];
            }
            current.add(shadow);
          }
          visit(shadow);
        }
      }
      visit(win.document);
      for (const shadow of patched) {
        if (!current.has(shadow)) {
          shadow.adoptedStyleSheets = shadow.adoptedStyleSheets.filter(item => item !== sheet);
          patched.delete(shadow);
        }
      }
      for (const shadow of current) patched.add(shadow);
    }

    function dispose() {
      for (const shadow of patched) {
        shadow.adoptedStyleSheets = shadow.adoptedStyleSheets.filter(item => item !== sheet);
      }
      patched.clear();
    }

    return { scan, dispose };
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
        rootObserver?.disconnect();
        root = document.documentElement;
        rootObserver = new MutationObserver(update);
        rootObserver.observe(root, { attributes: true, attributeFilter: [NATIVE_ATTRIBUTE] });
        documentObserver?.disconnect();
      }

      const policy = framePolicy(win);
      const active = policy !== "outside" && policy !== "excluded" &&
        !hasActiveAssessment(document);
      lastPolicy = active ? policy : policy === "outside" ? "outside" : "excluded";

      if (theme === "site" || !active) {
        restore();
        shadowCompatibility?.dispose();
        shadowCompatibility = null;
        return;
      }

      if (policy === "editor") {
        // Only the editing surface is styled; the content HTML is unmodified.
        if (root.getAttribute(EDITOR_ATTRIBUTE) !== theme) root.setAttribute(EDITOR_ATTRIBUTE, theme);
        return;
      }

      const currentNative = root.getAttribute(NATIVE_ATTRIBUTE);
      if (!ownsNative || currentNative !== "dark") originalNative = currentNative;
      ownsNative = true;
      if (currentNative !== "dark") root.setAttribute(NATIVE_ATTRIBUTE, "dark");
      if (root.getAttribute(THEME_ATTRIBUTE) !== theme) root.setAttribute(THEME_ATTRIBUTE, theme);
      shadowCompatibility ??= createShadowCompatibility(win);
      shadowCompatibility.scan();
    }

    function setTheme(value) {
      theme = normalizeTheme(value);
      update();
    }

    function refreshOnVisible() {
      if (!document.hidden) update();
    }

    function refreshRendered() {
      update();
      shadowCompatibility?.scan(true);
    }

    // Full document loads run at document_start. Same-document navigation,
    // delayed frames and script-driven route changes are also covered.
    if (!document.documentElement) {
      documentObserver = new MutationObserver(update);
      documentObserver.observe(document, { childList: true });
    }
    document.addEventListener("DOMContentLoaded", refreshRendered);
    win.addEventListener("load", refreshRendered);
    document.addEventListener("visibilitychange", refreshOnVisible);
    win.addEventListener("pageshow", update);
    win.addEventListener("popstate", update);
    win.addEventListener("hashchange", update);
    win.navigation?.addEventListener("currententrychange", update);
    timer = win.setInterval(refreshOnVisible, 750);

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
      shadowCompatibility?.dispose();
      restore();
    }

    return { setTheme, update, dispose, getPolicy: () => lastPolicy };
  }

  const api = { DEFAULT_THEME, THEMES, normalizeTheme, pagePolicy, framePolicy, createController };
  if (typeof module === "object" && module.exports) module.exports = api;
  else globalThis.UWLearnDarkCore = api;
})();
