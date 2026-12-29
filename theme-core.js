(() => {
  "use strict";

  const SUPPORTED_ORIGINS = new Set([
    "https://learn.uwaterloo.ca",
    "https://hdsb.elearningontario.ca"
  ]);
  const NATIVE_ATTRIBUTE = "data-color-mode";
  const THEME_ATTRIBUTE = "data-uw-learn-theme";
  const EDITOR_ATTRIBUTE = "data-uw-learn-editor";
  const CONTRAST_ATTRIBUTE = "data-uw-learn-contrast";
  const MATERIALS_ATTRIBUTE = "data-uw-learn-materials";
  const READER_ATTRIBUTE = "data-uw-learn-reader";
  const WIDGET_ATTRIBUTE = "data-uw-learn-widget";
  const PDF_FRAME = ".d2l-fileviewer-rendered-pdf";
  const MATERIAL_FRAME = ".d2l-iframe-fit-user-content, .d2l-iframe-context-provider-allowed";
  const ACCENT_PROPERTIES = ["--uw-custom-accent", "--uw-custom-hover", "--uw-custom-selected"];
  const PALETTE_PROPERTIES = ["page", "surface", "floating", "raised", "hover", "sunken", "border", "control-border", "border-subtle", "text", "subtle", "muted", "success", "warning", "error"];
  const DEFAULT_THEME = "github";
  const THEMES = [DEFAULT_THEME, "oled", "nord", "dracula", "midnight", "site"];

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
    if (!SUPPORTED_ORIGINS.has(url.origin)) return "outside";

    const path = url.pathname.toLowerCase();
    if (!path.startsWith("/d2l/")) return "outside";
    if (/^\/d2l\/(?:login(?:h)?(?:\.d2l)?|logout(?:\.d2l)?|lp\/auth(?:entication)?|auth(?:entication)?)(?:\/|$)/.test(path)) return "excluded";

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
    let protectedAncestor = false;
    try {
      while (true) {
        if (pagePolicy(current.location.href) === "excluded" ||
            (current !== win && current.document?.querySelector(ASSESSMENT_SELECTOR))) return "excluded";
        if (current === current.parent) break;
        if (current !== win && (current.frameElement?.matches(`${PDF_FRAME}, ${MATERIAL_FRAME}`) ||
            isCourseFile(current.location.href))) protectedAncestor = true;
        current = current.parent;
      }
    } catch {
      // A cross-origin ancestor is outside our extension's control.
    }

    if (win === win.top) return pagePolicy(win.location.href);
    if (protectedAncestor) return "outside";

    const frame = win.frameElement;
    if (frame?.matches("iframe.tox-edit-area__iframe, iframe.mce-edit-area__iframe")) {
      return "editor";
    }
    // Course materials and PDF rendering frames retain their authored colors.
    if (frame?.matches(PDF_FRAME)) return "outside";
    if (frame?.matches(MATERIAL_FRAME) || isCourseFile(win.location.href)) {
      // A direct course file can also be embedded without a Brightspace class.
      // Require a same-origin LEARN parent and an actual HTML document.
      if (!frame || win.document?.contentType !== "text/html") return "outside";
      try {
        const url = new URL(win.location.href);
        const parent = new URL(win.parent.location.href);
        if (SUPPORTED_ORIGINS.has(url.origin) && parent.origin === url.origin &&
            (isCourseFile(url.href) || /\.html?$/i.test(url.pathname))) return "material";
      } catch { /* Cross-origin content remains original. */ }
      return "outside";
    }

    // Only actual LEARN interface documents are eligible for the palette.
    return pagePolicy(win.location.href);
  }

  function isCourseFile(address) {
    try {
      const url = new URL(address);
      return SUPPORTED_ORIGINS.has(url.origin) && url.pathname.startsWith("/content/enforced/");
    } catch { return false; }
  }

  // Defensive fallback for assessments opened in an embedded or SPA view.
  const ASSESSMENT_SELECTOR =
    "form[action*='quiz_attempt' i], form[action*='quiz_start_frame' i], " +
    "form[action*='survey_attempt' i], form[action*='survey_take' i], " +
    "form[action*='survey_start' i], #QuizAttemptForm, #SurveyAttemptForm, " +
    "d2l-quiz-attempt, d2l-survey-attempt";

  // Some older Brightspace components use primitive colors within nested
  // shadow roots. A document stylesheet cannot reach those component parts.
  // Install narrowly scoped compatibility rules only while a dark interface
  // is active. Removing the adopted sheet restores native shadow styling.
  const SHADOW_RULES = `
    :host(:is(d2l-button, d2l-input-text, d2l-input-search, d2l-input-number,
      d2l-input-textarea, d2l-input-date, d2l-input-time, d2l-select)) {
      --d2l-theme-border-color-standard: var(--uw-control-border) !important;
    }
    :host :where(
      a[href], button, summary, input:not([type="hidden"]), textarea, select,
      [role="button"], [role="link"], [role="checkbox"], [role="radio"],
      [role="tab"], [role="menuitem"], [tabindex]:not([tabindex="-1"])
    ):focus-visible {
      outline: 2px solid var(--uw-focus) !important;
      outline-offset: 2px !important;
    }
    :host(d2l-card) {
      background-color: var(--uw-surface) !important;
      border-color: var(--uw-border) !important;
      color: var(--uw-text) !important;
    }
    :host(d2l-card-content-meta),
    :host(d2l-object-property-list),
    :host(d2l-object-property-list-item) {
      color: var(--uw-subtle) !important;
    }
    :host :is(
      d2l-card, .d2l-card-container, .d2l-card-content,
      .d2l-enrollment-card-content-flex
    ) {
      background-color: var(--uw-surface) !important;
      color: var(--uw-text) !important;
      border-color: var(--uw-border) !important;
    }
    :host :is(
      .d2l-organization-name, .d2l-enrollment-card-content-flex a
    ) { color: var(--uw-text) !important; }
    :host :is(
      .d2l-organization-image, .d2l-enrollment-card-status-indicator
    ) {
      background-color: var(--uw-surface) !important;
      border-color: var(--uw-border) !important;
    }
    :host(d2l-tabs) {
      --d2l-tabs-background-color: var(--uw-tabs-background, var(--uw-page)) !important;
    }
    :host .d2l-widget { --uw-tabs-background: var(--uw-surface); }
    :host :is(
      .d2l-tabs-scroll-next-container, .d2l-tabs-scroll-previous-container,
      .d2l-tabs-scroll-prev-container
    ) {
      background-color: var(--d2l-tabs-background-color, var(--uw-surface)) !important;
      box-shadow: 0 0 12px 18px var(--d2l-tabs-background-color, var(--uw-surface)) !important;
    }
    :host :is(
      .d2l-dialog-outer, .d2l-dialog-content, .d2l-dialog-header,
      .d2l-dialog-footer, .d2l-menu-item, .d2l-dropdown-content
    ) {
      background-color: var(--uw-floating) !important;
      color: var(--uw-text) !important;
      border-color: var(--uw-border) !important;
    }
    :host .d2l-menu-item:hover {
      background-color: var(--uw-hover) !important;
    }
    /* Work To Do uses legacy list-item variables inside nested roots. The
       widget and full list share the same row components. */
    :host(d2l-w2d-collections) .d2l-w2d-flex {
      border-bottom-color: var(--uw-border) !important;
    }
    :host(d2l-w2d-collections) .d2l-w2d-collection-fixed {
      background-color: var(--uw-surface) !important;
    }
    :host(d2l-w2d-list) d2l-list > [role="row"] {
      --d2l-list-item-content-text-color: var(--uw-text) !important;
      --d2l-list-item-content-text-secondary-color: var(--uw-subtle) !important;
    }
    :host(d2l-w2d-list) d2l-list > [role="row"]:is(:hover, :focus-within) {
      --d2l-list-item-content-text-color: var(--uw-link-hover) !important;
    }
    :host(d2l-w2d-attribute-list) {
      color: var(--uw-subtle) !important;
    }
    :host(d2l-w2d-attribute-list) #d2l-w2d-due-date {
      color: var(--uw-subtle) !important;
    }
    :host(d2l-empty-state-simple),
    :host(d2l-empty-state-simple) .state-container {
      background-color: var(--uw-page) !important;
      color: var(--uw-text) !important;
      border-color: var(--uw-border) !important;
    }
    :host(d2l-custom-my-courses-in-other-orgs) .d2l-msg-container {
      background-color: var(--uw-page) !important;
      color: var(--uw-text) !important;
      border-color: var(--uw-border) !important;
    }
    :host(d2l-html-block) a:not([style]) {
      color: var(--uw-link) !important;
      text-decoration: underline;
      text-underline-offset: 0.12em;
    }
    :host(d2l-floating-buttons) .d2l-floating-buttons-container {
      background-color: color-mix(in srgb, var(--uw-surface) 96%, transparent) !important;
      color: var(--uw-text) !important;
      border-color: var(--uw-border) !important;
    }
    :host(d2l-rubric-criteria-group) :is(table, tbody, tr, td, th) {
      background-color: var(--uw-page) !important;
      color: var(--uw-text) !important;
      border-color: var(--uw-border) !important;
    }
    :host(d2l-rubric-criteria-group) :is(th, td.criteria) {
      background-color: var(--uw-surface) !important;
    }
    :host(d2l-rubric-overall-score) .overall-level {
      background-color: var(--uw-page) !important;
      color: var(--uw-text) !important;
      border-color: var(--uw-border) !important;
    }
    :host(d2l-rubric-criteria-group) td.criterion-cell.selected,
    :host(d2l-rubric-overall-score) .overall-level[data-achieved] {
      background-color: var(--uw-selected) !important;
      color: var(--uw-text) !important;
      border-color: var(--uw-link) !important;
    }
    :host(d2l-rubric-total-score),
    :host(d2l-rubric-total-score) .out-of-container,
    :host d2l-rubric-adapter .compact-divider,
    :host(d2l-rubric-overall-score) .rubric-overall-score-header {
      border-color: var(--uw-border) !important;
    }
    :host(d2l-rubric-overall-score) .overall-level[data-achieved] d2l-icon[icon="tier1:check"],
    :host(d2l-rubric-criterion-cell) d2l-icon[icon="tier1:check"] {
      --d2l-icon-fill-color: var(--uw-link) !important;
      color: var(--uw-link) !important;
    }
    :host(d2l-rubric-criterion-cell) .cell-container {
      color: var(--uw-text) !important;
    }
    :host :is(
      .d2l-htmleditor-container, .d2l-htmleditor-toolbar-container,
      .d2l-htmleditor-footer-container, .d2l-htmleditor-editor-container,
      .tox-tinymce, .tox-editor-container, .tox-editor-header,
      .tox-edit-area__iframe
    ) {
      background-color: var(--uw-surface) !important;
      border-color: var(--uw-border) !important;
      color: var(--uw-text) !important;
    }
    :host(d2l-htmleditor-button-menu) button,
    :host(d2l-htmleditor-button-toggle) button,
    :host(d2l-htmleditor-button) button {
      color: var(--uw-text) !important;
      border-color: var(--uw-border) !important;
    }
    :host(d2l-htmleditor-word-count-button) button {
      color: var(--uw-subtle) !important;
    }
    :host(d2l-htmleditor-button-menu) button:hover,
    :host(d2l-htmleditor-button-toggle) button:hover,
    :host(d2l-htmleditor-button) button:hover {
      background-color: var(--uw-hover) !important;
    }
    :host(d2l-loading-spinner) :is(.outer-circle, .slice path[fill="#fff" i]) {
      fill: var(--uw-floating) !important;
    }
    :host(d2l-loading-spinner) .inner-circle {
      stroke: var(--uw-link) !important;
    }
    :host(d2l-loading-spinner) .slice path[fill="#e6eaf0" i] {
      fill: var(--uw-border) !important;
    }
  `;

  function createShadowCompatibility(win) {
    const document = win.document;
    const sheet = new win.CSSStyleSheet();
    // Waterloo's monochrome logo needs inversion; other school logos retain their colors.
    const logoRules = win.location.origin === "https://learn.uwaterloo.ca"
      ? `:host(d2l-labs-navigation-link-image.d2l-navigation-s-logo) img { filter: invert(1) !important; }`
      : "";
    sheet.replaceSync(SHADOW_RULES + logoRules);
    const observers = new Map();
    const pendingHosts = new Set();
    const watchedDefinitions = new Set();
    let frame = null;
    let probeUntil = 0;
    let lastReconcile = 0;
    let disposed = false;
    let shadowBridgeAvailable = false;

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
      } else if (!shadowBridgeAvailable && host.localName.includes("-") && !pendingHosts.has(host)) {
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
        if (!tree.childElementCount) return;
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

    function onShadowAttached(event) {
      const host = event.composedPath()[0];
      if (host?.nodeType === 1 && host.isConnected && host.ownerDocument === document && host.shadowRoot) inspect(host);
    }

    function onShadowBridgeReady() {
      shadowBridgeAvailable = true;
      checkPending();
      pendingHosts.clear();
      watchedDefinitions.clear();
      if (frame !== null) win.cancelAnimationFrame(frame);
      frame = null;
    }

    // Attaching a shadow root to an existing host does not create a mutation
    // in its parent tree. Probe only when the page-world bridge is unavailable.
    function startProbe() {
      if (shadowBridgeAvailable || !pendingHosts.size || document.hidden || frame !== null) return;
      probeUntil = win.performance.now() + 750;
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

    // Keep a periodic recovery scan only for documents where the page-world
    // attachment bridge is unavailable.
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
      if (!shadowBridgeAvailable && win.performance.now() - lastReconcile >= 10000) reconcile();
    }

    // Brightspace caches the surrounding background on each tabs host at
    // connection time. Recompute a cached color when the site theme returns.
    function restoreTabBackgrounds(trees) {
      for (const tree of trees) {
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
      document.removeEventListener("uw-eclipse:shadow-attached", onShadowAttached, true);
      document.removeEventListener("uw-eclipse:shadow-bridge-ready", onShadowBridgeReady);
      const trees = [...observers.keys()];
      for (const [tree, observer] of observers) removeRoot(tree, observer);
      restoreTabBackgrounds(trees);
      pendingHosts.clear();
      watchedDefinitions.clear();
    }

    document.addEventListener("uw-eclipse:definition-ready", onDefinitionReady);
    document.addEventListener("uw-eclipse:definition-bridge-ready", onBridgeReady);
    document.addEventListener("uw-eclipse:shadow-attached", onShadowAttached, true);
    document.addEventListener("uw-eclipse:shadow-bridge-ready", onShadowBridgeReady);
    document.dispatchEvent(new win.Event("uw-eclipse:request-shadow-bridge"));
    observe(document);
    lastReconcile = win.performance.now();
    return { reconcile, maintain, dispose };
  }

  function createController(win = window) {
    const document = win.document;
    let theme = "site";
    let customization = {};
    let readerBackground;
    let root = null;
    let originalNative = null;
    let ownsNative = false;
    let rootObserver = null;
    let documentObserver = null;
    let timer = null;
    let disposed = false;
    let lastPolicy = null;
    let lastAddress = null;
    let assessmentPresent = false;
    let shadowCompatibility = null;

    function restore() {
      if (!root) return;
      readerBackground = undefined;
      if (ownsNative && root.getAttribute(NATIVE_ATTRIBUTE) === "dark") {
        if (originalNative === null) root.removeAttribute(NATIVE_ATTRIBUTE);
        else root.setAttribute(NATIVE_ATTRIBUTE, originalNative);
      }
      ownsNative = false;
      root.removeAttribute(THEME_ATTRIBUTE);
      root.removeAttribute(EDITOR_ATTRIBUTE);
      root.removeAttribute(CONTRAST_ATTRIBUTE);
      root.removeAttribute(MATERIALS_ATTRIBUTE);
      root.removeAttribute(READER_ATTRIBUTE);
      root.removeAttribute(WIDGET_ATTRIBUTE);
      clearAccent();
      clearPalette();
    }

    function clearAccent() {
      for (const property of ACCENT_PROPERTIES) {
        if (root.style.getPropertyValue(property)) root.style.removeProperty(property);
      }
    }

    function clearPalette() {
      for (const name of PALETTE_PROPERTIES) {
        const property = `--uw-custom-palette-${name}`;
        if (root.style.getPropertyValue(property)) root.style.removeProperty(property);
      }
    }

    function applyCustomization() {
      for (const name of PALETTE_PROPERTIES) {
        const property = `--uw-custom-palette-${name}`;
        const value = customization.palette?.[name];
        if (value && root.style.getPropertyValue(property) !== value) root.style.setProperty(property, value);
        else if (!value && root.style.getPropertyValue(property)) root.style.removeProperty(property);
      }
      if (customization.accent) {
        const accent = customization.accent;
        const values = [accent, `color-mix(in srgb, ${accent} 75%, white)`, customization.selected || `color-mix(in srgb, ${accent} 24%, var(--uw-surface))`];
        ACCENT_PROPERTIES.forEach((property, index) => {
          if (root.style.getPropertyValue(property) !== values[index]) root.style.setProperty(property, values[index]);
        });
      } else clearAccent();
      if (customization.contrast === "high") {
        if (root.getAttribute(CONTRAST_ATTRIBUTE) !== "high") root.setAttribute(CONTRAST_ATTRIBUTE, "high");
      } else if (root.hasAttribute(CONTRAST_ATTRIBUTE)) root.removeAttribute(CONTRAST_ATTRIBUTE);
    }

    function applyMaterialPreference() {
      const value = customization.materials;
      if (value === "dim" || value === "reader") {
        if (root.getAttribute(MATERIALS_ATTRIBUTE) !== value) root.setAttribute(MATERIALS_ATTRIBUTE, value);
      } else if (root.hasAttribute(MATERIALS_ATTRIBUTE)) root.removeAttribute(MATERIALS_ATTRIBUTE);
    }

    function applyReader() {
      // Only render a known HTML reading document after its authored styles load.
      if (customization.materials !== "reader" || document.readyState === "loading" || !document.body) {
        readerBackground = undefined;
        root.removeAttribute(READER_ATTRIBUTE);
        return;
      }
      if (root.hasAttribute(READER_ATTRIBUTE)) {
        if (root.getAttribute(READER_ATTRIBUTE) !== theme) root.setAttribute(READER_ATTRIBUTE, theme);
        return;
      }
      if (readerBackground === undefined) {
        const backgrounds = [document.body, root].map(element => win.getComputedStyle(element).backgroundColor);
        const opaque = backgrounds.find(color => color !== "rgba(0, 0, 0, 0)" && color !== "transparent");
        const channels = opaque?.match(/[\d.]+/g)?.map(Number);
        // Leave already-dark materials in their authored appearance.
        readerBackground = !(channels && channels.length >= 3 && channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722 < 128);
      }
      if (readerBackground) root.setAttribute(READER_ATTRIBUTE, theme);
    }

    function update() {
      if (disposed) return;
      if (!document.documentElement) return;
      lastAddress = win.location.href;

      if (root !== document.documentElement) {
        restore();
        readerBackground = undefined;
        shadowCompatibility?.dispose();
        shadowCompatibility = null;
        rootObserver?.disconnect();
        root = document.documentElement;
        rootObserver = new win.MutationObserver(update);
        rootObserver.observe(root, { attributes: true, attributeFilter: [
          NATIVE_ATTRIBUTE, THEME_ATTRIBUTE, EDITOR_ATTRIBUTE, CONTRAST_ATTRIBUTE,
          MATERIALS_ATTRIBUTE, READER_ATTRIBUTE, WIDGET_ATTRIBUTE
        ] });
      }

      const policy = framePolicy(win);
      const eligible = policy !== "outside" && policy !== "excluded";
      assessmentPresent = eligible && Boolean(document.querySelector(ASSESSMENT_SELECTOR));
      const active = eligible && !assessmentPresent;
      lastPolicy = active ? policy : policy === "outside" ? "outside" : "excluded";

      // Passive course-file frames need no idle maintenance; a preference
      // change or navigation event will activate them if reading mode is chosen.
      const passiveMaterial = isCourseFile(win.location.href) &&
        (lastPolicy === "outside" || (lastPolicy === "material" && customization.materials !== "reader"));
      if (theme === "site" || passiveMaterial) {
        if (timer !== null) win.clearInterval(timer);
        timer = null;
      } else if (timer === null) {
        timer = win.setInterval(maintainOnVisible, 750);
      }

      if (theme === "site" || !active) {
        restore();
        shadowCompatibility?.dispose();
        shadowCompatibility = null;
        return;
      }

      if (policy === "material") {
        if (ownsNative || shadowCompatibility) {
          restore();
          shadowCompatibility?.dispose();
          shadowCompatibility = null;
        }
        applyReader();
        return;
      }

      if (root.hasAttribute(READER_ATTRIBUTE)) root.removeAttribute(READER_ATTRIBUTE);

      if (policy === "editor") {
        // Only the editing surface is styled; the content HTML is unmodified.
        if (ownsNative || shadowCompatibility) {
          shadowCompatibility?.dispose();
          shadowCompatibility = null;
          restore();
        }
        if (root.getAttribute(EDITOR_ATTRIBUTE) !== theme) root.setAttribute(EDITOR_ATTRIBUTE, theme);
        applyCustomization();
        return;
      }

      if (root.hasAttribute(EDITOR_ATTRIBUTE)) root.removeAttribute(EDITOR_ATTRIBUTE);
      // Custom homepage widgets are embedded in a card, not a page surface.
      const customWidget = win !== win.top &&
        /^\/d2l\/lp\/customwidgets\/\d+\/frame\/\d+\/?$/i.test(win.location.pathname);
      root.toggleAttribute(WIDGET_ATTRIBUTE, customWidget);
      const currentNative = root.getAttribute(NATIVE_ATTRIBUTE);
      if (!ownsNative || currentNative !== "dark") originalNative = currentNative;
      ownsNative = true;
      if (currentNative !== "dark") root.setAttribute(NATIVE_ATTRIBUTE, "dark");
      if (root.getAttribute(THEME_ATTRIBUTE) !== theme) root.setAttribute(THEME_ATTRIBUTE, theme);
      applyCustomization();
      applyMaterialPreference();
      shadowCompatibility ??= createShadowCompatibility(win);
    }

    function setTheme(value, options = {}) {
      if (disposed) return;
      theme = normalizeTheme(value);
      customization = options;
      update();
    }

    function refreshOnVisible() {
      if (!document.hidden) {
        update();
        shadowCompatibility?.maintain();
      }
    }

    function maintainOnVisible() {
      if (document.hidden) return;
      // Ordinary top-level pages already observe route, root and assessment
      // changes. Avoid searching the whole document again on every idle tick.
      // Nested frames still recheck because their parent may enter an assessment.
      if (win !== win.top || root !== document.documentElement || lastAddress !== win.location.href) update();
      shadowCompatibility?.maintain();
    }

    function refreshRendered() {
      update();
      // One final discovery at parser completion also covers declarative
      // shadow roots that did not pass through Element.attachShadow().
      if (document.readyState === "interactive") shadowCompatibility?.reconcile();
      else shadowCompatibility?.maintain();
    }

    function onDocumentChanges(records) {
      if (root !== document.documentElement) {
        update();
        return;
      }
      if (theme === "site" || lastPolicy === "outside" ||
          (lastPolicy === "material" && customization.materials !== "reader") ||
          (lastPolicy === "excluded" && !assessmentPresent)) return;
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
    document.addEventListener("uw-eclipse:location-changed", update);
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
      document.removeEventListener("uw-eclipse:location-changed", update);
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
