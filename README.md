# UW Eclipse

<img src="icons/128.png" alt="UW Eclipse logo" width="96" height="96">

A native-feeling dark mode extension for University of Waterloo's LEARN, with two dark appearance options.

- **GitHub Dark** is the default, using cool charcoal surfaces and blue links.
- **OLED Dark** uses a true-black page background.
- **Site default** restores LEARN's original appearance.

The preview applies on Waterloo LEARN pages automatically and stores only your appearance preferences in browser-local storage. No account data, grades, messages or course content are collected or transmitted. Read the [privacy policy](PRIVACY.md).

[Official UW Eclipse website](https://ripliquid.github.io/UW-Eclipse/) · [Report an issue](https://github.com/RipLiquid/UW-Eclipse/issues)

## Preview

| GitHub Dark | OLED Dark |
| --- | --- |
| ![GitHub Dark demo](docs/store/github-dark.png) | ![OLED Dark demo](docs/store/oled-dark.png) |

[Appearance and scheduling preview](docs/store/appearance-controls.png). These previews use a demonstration course with synthetic content.

## Install locally in Chrome or Edge

1. Open `chrome://extensions` or `edge://extensions`.
2. Turn on Developer mode.
3. Select **Load unpacked** and choose the folder containing `manifest.json`.
4. Refresh LEARN. Open the **UW Eclipse** toolbar popup and select a theme.

Changes apply to open LEARN pages. When developing, reload the unpacked preview and refresh the LEARN tab after a code change.

Select **Report an issue** in the popup to open the [GitHub Issues page](https://github.com/RipLiquid/UW-Eclipse/issues).

To return to normal appearance, choose **Manual** switching and **Site default** in the popup. You can also remove the preview through your browser's Extensions page and refresh LEARN.

## Appearance switching

- **Manual** keeps your chosen GitHub Dark, OLED Dark, or Site default.
- **Follow system appearance** uses the selected dark palette when your system prefers dark appearance and Site default otherwise.
- **Scheduled dark mode** applies your selected dark palette between the start and end times. The initial schedule is 8 PM to 7 AM in your local time, and you can customize it using **Save times**.

The settings apply across open LEARN tabs and persist in browser storage. Existing appearance preferences carry forward as manual settings. Schedule transitions are recalculated at local minute boundaries and when a page becomes active. Browser forced-colors mode temporarily restores Site default and resumes your saved appearance when forced colors end.

## Coverage

The preview activates Brightspace's native dark mode and defines semantic palettes for modern custom elements. Compatibility styles cover the recorded legacy page families, including navigation, widgets, forms, calendars, tables, discussion threads, upload/feedback views, overlays, and rich-text editor surfaces. Interface frames on the LEARN host are eligible; authored documents and external tools retain their own appearance.

Since V2.1, newly rendered components are styled as they appear. The engine observes changes in the document and open shadow roots, with an infrequent reconciliation for components that initialize without a DOM mutation.

Active quiz and survey-taking workflows and self-registration always use the site default. Quiz lists, completed quiz results, and survey lists remain eligible for dark mode. The theme resumes automatically when navigating back to eligible pages.

## Development validation

Install the development dependencies and run the tests from this folder:

    npm ci
    npx playwright-core install chromium
    npm test
    npm run test:browser
    npm run test:extension

The real-extension integration test uses an isolated Chromium profile and a synthetic LEARN page. It verifies a fresh install, stored preferences, protected routes, and an upgrade from V2.4. No real student account is used. To generate a store-ready ZIP:

    npm run package

The verified ZIP is written to dist/. See the [release checklist](docs/RELEASE.md) and [store listing draft](docs/store/LISTING.md).

The existing route, frame policy and appearance scheduling tests can also be run directly:

    node --test tests/theme.test.cjs tests/appearance.test.cjs

Run the layout regression checks with installed Chrome and `playwright-core`:

    node tests/layout.browser.cjs

An absolute path to an existing `playwright-core` installation may be passed as the first argument. The browser uses synthetic local fixtures. Optionally pass the path to an installed `axe-core/axe.min.js` as the second argument to audit the popup. The fixtures also check semantic color contrast, keyboard focus, zoom/reflow, reduced motion, and forced colors.

The engine has also been exercised in isolated Chrome against a controlled local test fixture using both dark palettes, native-style shadow components, document and editor frames, same-document navigation into excluded workflows, and site-default restoration.

The local preview has been tested on authenticated LEARN in Chrome, with GitHub Dark as the primary palette and OLED Dark as a secondary smoke test. See the [validation report](VALIDATION.md) for verified workflows, rendering performance measurements, fixes, and remaining coverage. The [interface audit](INTERFACE-AUDIT.md) records the original page and component mapping.
