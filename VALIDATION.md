# Local Chrome validation

## Test priorities

GitHub Dark is the primary test palette. OLED Dark is the secondary palette. Native Dark remains in the V1 preview for comparison, and Site default remains available to restore the original interface.

Version 2 removes the Native Dark appearance option and makes GitHub Dark the default, including the extension popup. Existing Native Dark and prototype preferences resolve to GitHub Dark. OLED Dark and Site default preferences carry forward.

## Authenticated LEARN checks

| Area | Verified in GitHub Dark |
|---|---|
| Dashboard | Course images and card labels, term tabs, system status, announcement widget, course selector, All Courses dialog and advanced course search |
| Course homepage | Course branding, announcements, updates widget and navigation |
| Content | Classic module navigation, selection, completion marks, topic links and progress bar, document viewer shell |
| Assessments | Gradebook, Dropbox list, open assignment form, attachment dialog, submission history, feedback rubric, quiz list, completed quiz submissions and result, survey list |
| Communication | Email composer, nested interface and editor frames, populated discussion forum and topic list, blank discussion composer, announcements list |
| Calendar | Agenda, Day, Week, Month and List views, selected day, empty states, course-colored events and event popover |
| Class progress | Summary and all ten detail pages opened, including grades, content, discussion, assignments, quizzes, checklists, surveys and access histories. Corrected chart tracks and selection colors. |
| Other tools | Awards, Checklist, Groups, Classlist, Media Library, Rubrics, Account Settings, Notifications and Profile |
| Responsive | Narrow layout and open navigation drawer at 300% Chrome zoom, with original 110% zoom restored |
| Appearance switching | Live switching among palettes and Site default, reload, new tabs, same-site navigation, and theme resumption after excluded pages |

OLED Dark smoke testing covered the dashboard, course cards, course content, assignment form and editor, and self-registration exclusion. GitHub Dark was restored as the active preference.

## Compatibility fixes made during validation

- Readable course cards, Waterloo wordmark and profile navigation text.
- Legacy table headers, category rows, date captions, selected modules, completion icons, and breadcrumbs.
- Feedback rubric cells and sticky action buttons, completed quiz question headers and selected-answer indicators.
- Nested editor toolbar, word count, email recipient controls and attachment dialog.
- Calendar event popup labels, progress chart fills and strokes, Awards filters and empty states, and advanced course result count.
- Redirected quiz and survey list routes remain eligible for the dark palette.
- Download-only content topic cards retain the original single bordered-card layout with a visible Download button, legible file metadata, a readable activity icon and a themed expandable content navigator. Verified with a ZIP topic in GitHub and OLED.
- Follow-up screenshot comparisons verified Groups, Dropbox, Rubrics, Quiz List, Checklists and the announcement widget against their original layout hierarchy. Grid wrappers remain transparent, ordinary row headings share the row surface, actual category rows retain distinct shading, and empty-state borders use the theme palette.

## Exclusions and remaining coverage

- Self-registration visibly restores the original site theme in Chrome under both GitHub and OLED. No registration was performed.
- Active quiz attempts and live survey-taking are excluded by route and frame policy. These workflows were verified using controlled fixtures and route tests because active assessments were deliberately left untouched.
- PDFs, course images, embedded course-authored documents and external tools keep their authored appearance. Instructor-defined rich-text colors can have variable contrast against the dark shell.
- Most late-loading custom elements are now styled before the next paint. A small number of unusual components can still require the fallback check if their shadow root or stylesheet changes without a DOM mutation.
- Administrator-only views, unavailable populated tool variants, discussion reply and full submission workflows, third-party tools, and formal accessibility testing still require appropriate test accounts or fixtures. No messages, discussion posts, files or settings changes were submitted during the live test.

## Automated checks

All six Node route and frame policy tests pass. The isolated browser smoke test passed with all three palettes, shadow components, interface and editor frames, authored-frame protection, excluded route transitions and Site default restoration.

The browser layout regression fixture also passes in GitHub Dark and OLED Dark, including matching original table, download card and button dimensions and restoration of the original appearance.

## V2 follow-up

- Reloaded the unpacked extension in Chrome and confirmed the new GitHub Dark default and the direct Report an issue link to the GitHub Issues tab.
- Checked the Groups member dialog, available-groups empty state, Rubrics search filters and rubric preview.
- Fixed an incorrect highlight that made every overall rubric level appear selected. Verified in graded assignment feedback that only the achieved level is highlighted and that the criterion checkmarks, score cells and total border are legible.
- Automated regression checks pass for both palettes, including selected and unselected rubric levels, original dimensions, theme restoration, migrated preferences and the Issues link.

## V2.0.1 follow-up

- Verified the blue branding at the toolbar, extension listing and popup sizes in Chrome. The final selected three-star lunar mark replaces the earlier Eclipse design. All four final PNG icon dimensions and transparency were checked, and the popup loads the new icon in the browser fixture.
- Verified the CSV download-only topic in GitHub Dark, including its file metadata, both download controls and the expandable topic navigator. No file download was initiated.
- Rechecked the ungraded rubric preview. All overall levels remain neutral, the rubric table retains its header hierarchy, and a wide, horizontally scrollable rubric responds to its navigation control.
- Corrected the remaining overall-score divider in its slotted component and added browser regression coverage. GitHub and OLED fixtures pass, including site-default restoration. The final live divider recheck was interrupted.

## V2.1 rendering performance

The reported dashboard sequence showed the white course-card backgrounds and temporarily invisible Waterloo wordmark while LEARN was loading. The compatibility engine now observes newly inserted subtrees, including nested open shadow roots, and follows custom-element upgrades through a page-world definition listener. A short animation-frame probe covers deferred initialization, with lightweight checks and a ten-second reconciliation as fallbacks. Shadow observers and the periodic fallback timer are stopped in Site default, and detached shadow roots are cleaned up.

Compared with V2.0.1 in the same isolated Chrome fixture, three late course card insertions changed from 2,136 ms, 1,086 ms and 1,399 ms to 1 ms, 0 ms and 0 ms (rounded to the nearest millisecond). A separate five-second idle test recorded two full-document shadow scans in V2.0.1 and zero in V2.1. These measurements represent extension styling latency and scan frequency. LEARN still controls the time required to retrieve and render course data.

- Browser regression coverage confirms newly inserted cards are dark by their first animation frame, including nesting, deferred roots, upgrades after the short probe, and detached/reinserted roots.
- The loading-spinner surface and animated ring use the selected palette, based on [Brightspace's spinner component](https://github.com/BrightspaceUI/core/blob/main/components/loading-spinner/loading-spinner.js). The fixture verifies its colors.
- The authenticated Chrome dashboard was refreshed, switched between populated and empty term lists, navigated to a course home and content module, and returned to the dashboard. The first captured populated dashboard state had readable cards and wordmark. The dark spinner was also captured live when switching to All Courses, followed by immediate dark course cards.
- Both dark palettes and Site default were exercised through the installed popup. The main surfaces and cards restored immediately; the term-scroll arrow's dark gradient remained visible in Site default during the in-place switch. Further investigation of that native component is pending.
- Self-registration remained light, and GitHub Dark resumed on returning to the dashboard. The automated browser fixture verifies same-document quiz-route transitions, an embedded assessment marker, palette switching, and observer disposal.

## V2.1.1 Content sidebar fix

- Removed the visible vertical divider appearing below the classic Content sidebar by making the background separator transparent for both dark palettes. The original geometry and visible sidebar's own edge are preserved. The browser fixture checks this along with Site default restoration.

## V2.2 stability and visual polish

- Fixed the dashboard term-scroll arrow backgrounds and their cached native shadow colors. Live Chrome confirmed the dashboard restored its original light appearance in place and switched between GitHub Dark and OLED Dark. Both arrow directions, cached colors, and site-default restoration are covered by the browser fixture.
- Corrected bright Content module separators and dark file-type glyphs on the classic module page. The previously corrected empty sidebar extension remains transparent. Verified the changed module page in Chrome and both palettes in the fixture.
- The Calendar sidebar and its background extension now share the dark inset shadow. Its Tasks separator uses the palette border. Verified all five Calendar views in GitHub Dark, including the List view after correcting the lower background extension.
- Improved muted GitHub Dark text on selected surfaces from 4.33:1 to above 4.5:1. All 23 tested semantic text/background color pairs meet 4.5:1 in each palette. This is a palette-level contrast check; instructor-authored content and formal accessibility conformance require additional testing.
- Assessment exclusions now recognize case-insensitive form action markers and embedded assessment ancestors in nested frames. Active quiz and survey attempts remain site default. Self-registration was confirmed light in Chrome, with GitHub Dark restored on the dashboard.
- Live Chrome smoke checks also covered course home, grades, Dropbox, quiz and survey lists, discussion empty state, Groups and its member dialog, dashboard loading and course cards, and the mobile navigation drawer at 300% zoom. The original 110% zoom was restored. Prior-version validation above covers additional tools; those were not all repeated during this pass.
- All seven Node tests and the isolated Chrome regression suite pass. Late course cards retained first-frame styling (1, 0, 0 ms in the recorded fixture). The final release candidate is loaded in Chrome.

## V2.3 smart appearance

- Added manual, system-following and scheduled appearance switching, using the existing dark palettes and site-default restoration. Existing V2.2 appearance preferences are read as manual preferences. The initial schedule is 20:00 to 07:00 local time, and users can save customized start and end times.
- The scheduler responds to system appearance changes, local minute boundaries, focus, visibility changes and page restoration. Schedule timers are active only in scheduled mode, and the theme engine is called only when the resolved palette changes.
- The custom Switching menu uses a rounded panel and rounded selectable rows with the existing blue selected state. Chrome verified the updated menu and the schedule controls, including the chosen palette. Keyboard opening, Tab navigation, Escape dismissal, option selection and corner radii are covered by the browser fixture.
- Automated tests cover invalid settings, manual migration, same-day and overnight schedules, exact boundary behavior, system appearance changes, delayed timer recovery, multiple open tabs, new-page and reload persistence, and excluded quiz and self-registration routes. Both schedule times must be valid and different before saving. Preference propagation and clock boundaries were tested with browser fixtures.
- Live Chrome confirmed the installed V2.3 popup, system-following OLED, scheduled OLED and returning to manual GitHub Dark. System light/dark changes and exact scheduled boundaries were exercised with controlled fixtures; the computer's system appearance was kept intact.
- All twelve Node tests and the isolated Chrome regression suite pass, including previous V2.2 layout, contrast, spinner, rubric, late component, and theme-restoration checks.

## V2.4 accessibility and compatibility

- Improved keyboard focus visibility for popup, classic LEARN controls and open shadow components. Popup focus survives asynchronous storage updates, and the rounded Switching menu expands in the page flow without obscuring theme choices. The menu can be opened, navigated and dismissed with the keyboard. The installed Chrome popup was checked at its normal 320px width after correcting a Chrome-specific sizing problem.
- Both dark palettes pass the 23 semantic text contrast and 12 control-border/focus contrast pairs in the browser fixture. Rich-text links receive underlines, placeholders remain opaque, and supported controls receive stronger borders. The popup responds to reduced motion and higher contrast preferences. Forced colors temporarily restores Site default and resumes saved appearance when the preference ends.
- Corrected the light background gradient behind the empty navigation message-alert list. Verified the fix live in GitHub Dark and checked both palettes and Site default restoration in the browser fixture.
- Live Chrome checks included the dashboard in both palettes, keyboard switching between OLED and GitHub Dark, classic Content module and sidebar, Classlist, empty Discussions and Rubrics, empty Checklists and Awards, course picker, empty message alerts and populated update alerts, personal menu, account settings, notifications and profile. GitHub Dark was restored after testing. Earlier validation covers additional page families. No account form changes were saved.
- All 12 Node tests and the isolated Chrome browser regression suite passed. The optional axe-core audit passed for manual, open-menu, scheduled, and forced-colors popup states using the selected WCAG rules. Forced colors, reduced motion, and scheduled transitions were simulated in browser fixtures. These checks assess the extension and representative interfaces; a full accessibility audit of LEARN and all author-created content remains outside this coverage. Active assessments and self-registration retain Site default.

## V2.5 release readiness

- Added a scoped legacy-dialog frame and inset-shadow correction for the reported session-expiration dialog. The fixture verifies dark borders, no light inset shadow or gradient, and original site-default restoration in both palettes. The screenshot reported the issue; live DOM identification and the exact expired-session rendering could not be verified because the LEARN session was signed out and browser testing was stopped.
- Added an actual unpacked Chromium integration test in a temporary isolated profile. Fresh install, default GitHub Dark, OLED and Site default toggling, reload persistence, excluded quiz route, automatic restoration, and a V2.4 upgrade retaining saved OLED preferences all passed.
- Reviewed the runtime manifest, storage calls, page-world component bridge, and network usage. Runtime permission remains storage, with script access scoped to LEARN. No runtime dependencies or outbound data requests were added. npm audit reported zero known vulnerabilities for the development dependencies.
- All 12 Node tests, browser layout and optional axe-core tests, and the real-extension integration test passed. Late course cards were styled at the first frame (1, 1, 0 ms in the isolated fixture). Prior live coverage is documented above; the remaining authenticated page variants still need a live follow-up.
- Added repeatable allowlisted ZIP packaging, package verification, pinned development dependencies, and a GitHub Actions validation workflow. The ZIP contains 13 runtime files. Prepared store graphics using synthetic course data, a listing draft, privacy policy, and release checklist. The store and public website have not been published.

## V3.0 customization, performance and browser compatibility

- Added six accent presets, custom hex colours with automatic contrast adjustment, stronger interface contrast, and opt-in Original, Reduce glare and Dark reading material modes. The selected-topic tint is bounded to keep links and muted text readable in both dark palettes.
- Removed redundant assessment-selector scans during top-level idle periods and capped animation-frame probes. Passive course-file frames suspend periodic checks. Chrome, Edge and Firefox each recorded zero assessment scans during the 1.8-second idle fixture, while late course cards remained dark by their first animation frame (0–1 ms in the measured samples). These measurements characterize the extension's rendering work, and network and server loading times remain controlled by LEARN.
- Replaced Chromium-only shadow context selectors with adopted shadow stylesheets that are installed during dark mode and removed on restoration. Firefox and Edge fixture tests verified cards, menus, table layouts, rubric states, arrows, keyboard and visual restoration. Firefox additionally has a packaged temporary add-on integration test using GeckoDriver and intercepted synthetic LEARN pages.
- Verified 15 Node tests, full Chrome/Edge/Firefox layout and accessibility fixtures, real Chromium/Edge extension fresh install and V2.4 upgrade, and a real Firefox 162 temporary installation. Runtime tests exercise customized accent persistence, material reading and dimming, excluded assessments, and theme restoration. Firefox packaging lint reported zero errors, warnings, or notices. npm audit reported zero vulnerabilities.
- Live Chrome V3.0 confirmed dashboard rendering in GitHub Dark and OLED Dark, accent switching, higher contrast, and the rounded reading controls. The local preview retained the previously selected reading preference, and the original GitHub Dark/blue/standard-contrast choices were restored. PDF glare reduction was visually verified on a course document during development. The website passed 1440px and 390px layout and accessibility tests.
- Active quiz and survey workflows and self-registration retain the default theme. Dark reading applies only to eligible light HTML course files; PDF previews are dimmed and external tools remain original. Reading mode is opt-in because some instructor-authored backgrounds and diagrams can render differently. Actual authenticated Edge/Firefox course pages and every instructor-created HTML document have not been inspected. Firefox permanent distribution requires a signed add-on.

### V3.0 expired-session dialog follow-up

Live inspection of the preserved expired-session dialog identified the MVC wrapper `.d2l-dialog-mvc > .d2l-dialog-inner` containing `iframe.d2l-dialog-frame`. Its original white background and light border were outside the earlier legacy-dialog selectors. Applying the page surface, themed border, shadow removal and corner clipping corrected the frame visually without dismissing or reloading the dialog. The exact wrapper now has a synthetic regression fixture. Chrome, Edge and Firefox passed both palettes, unchanged wrapper dimensions and radius, and Site default restoration.
