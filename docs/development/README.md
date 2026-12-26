# Development and validation

[← Project README](../../README.md)

## Appearance and local testing

- Manual switching keeps the selected theme.
- Follow system appearance uses the selected dark palette when the system prefers dark appearance and Site default otherwise.
- Scheduled switching uses local time, initially 8 PM to 7 AM, and recalculates at minute boundaries and when a page becomes active.
- Existing preferences carry forward as manual settings. Browser forced-colors mode temporarily restores Site default and resumes the saved appearance when forced colors end.

Reload the unpacked extension and refresh the LEARN tab after a code change. To restore LEARN's original appearance, select Manual and Site default in the popup, or remove the extension and refresh LEARN.

## Coverage

The preview activates Brightspace's native dark mode and defines semantic palettes for modern custom elements. Compatibility styles cover the recorded legacy page families, including navigation, widgets, forms, calendars, tables, discussion threads, upload/feedback views, overlays, and rich-text editor surfaces. Interface frames on the LEARN host are eligible; authored documents and external tools retain their own appearance.

Since V2.1, newly rendered components are styled as they appear. The engine observes changes in the document and open shadow roots, with an infrequent reconciliation for components that initialize without a DOM mutation.

Active quiz and survey-taking workflows and self-registration always use the site default. Quiz lists, completed quiz results, and survey lists remain eligible for dark mode. The theme resumes automatically when navigating back to eligible pages.

## Development validation

Install the development dependencies and run the tests from the repository root:

    npm ci
    npx playwright-core install chromium
    npm test
    npm run test:browser
    npm run test:extension

The real-extension integration test uses an isolated Chromium profile and a synthetic LEARN page. It verifies a fresh install, stored preferences, protected routes, and an upgrade from V2.4. No real student account is used. To generate a store-ready ZIP:

    npm run package

The verified ZIP is written to dist/. See the [release checklist](../RELEASE.md) and [store listing draft](../store/LISTING.md).

The existing route, frame policy and appearance scheduling tests can also be run directly:

    node --test tests/theme.test.cjs tests/appearance.test.cjs

Run the layout regression checks with installed Chrome and `playwright-core`:

    node tests/layout.browser.cjs

An absolute path to an existing `playwright-core` installation may be passed as the first argument. The browser uses synthetic local fixtures. Optionally pass the path to an installed `axe-core/axe.min.js` as the second argument to audit the popup. The fixtures also check semantic color contrast, keyboard focus, zoom/reflow, reduced motion, and forced colors.

The engine has also been exercised in isolated Chrome against a controlled local test fixture using both dark palettes, native-style shadow components, document and editor frames, same-document navigation into excluded workflows, and site-default restoration.

The local preview has been tested on authenticated LEARN in Chrome, with GitHub Dark as the primary palette and OLED Dark as a secondary smoke test. See the [validation report](../../VALIDATION.md) for verified workflows, rendering performance measurements, fixes, and remaining coverage. The [interface audit](../../INTERFACE-AUDIT.md) records the original page and component mapping.
