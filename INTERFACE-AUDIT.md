# Waterloo LEARN dark mode — interface audit and implementation plan

## Confirmed on the live site

Waterloo LEARN uses a mixed Brightspace Daylight interface built from modern custom elements and legacy HTML/CSS. The authenticated pages inspected all loaded the native color stylesheet, located at `style#d2l-colors`.

The live stylesheet defines `html[data-color-mode="dark"]` and an OS-controlled mode using `html[data-color-mode="os"]` with the prefers-color-scheme media query. The root has no color-mode attribute by default. The Account Settings view did not expose an appearance control in the labels inspected. The browser computed the default mode as light.

This confirms the extension can use the native theme mechanism as its primary implementation. The remaining engineering work is consistent rendering for legacy markup, embedded content, and interactions.

The audit was read-only. It did not modify LEARN's color mode, submit assignments, start quizzes, or change account settings. Dark rendering itself still needs an implementation-stage A/B test.

## Native design tokens

Values resolved from the live stylesheet and Brightspace's published palette.

| Role | Light | Native dark |
|---|---|---|
| Base | #ffffff | #161718 |
| Elevated and floating | #ffffff | #202122 |
| Sunken | #f6f7f8 | #000000 |
| Standard border | #cdd5dc | #494c4e |
| Primary text | #202122 | #cdd5dc |
| Subtle text | #494c4e | #90989d |
| Primary brand/action | #006fbf | #29a6ff |
| Interaction focus | #006fbf | #29a6ff |

Use semantic variables such as `--d2l-theme-background-color-base`, `--d2l-theme-background-color-elevated`, `--d2l-theme-text-color-static-standard`, `--d2l-theme-border-color-standard`, and `--d2l-theme-brand-color-primary-default`. Avoid globally remapping the old primitive color variables because native dark-mode tokens themselves depend on them.

Waterloo branding, course artwork, profile avatars and authored graphics should retain their original colors. Native token contrast, particularly muted text and interactive states, should be measured during implementation.

## Interface inventory

| Area | Components and structures observed | Theme considerations |
|---|---|---|
| Global navigation | `nav.d2l-navigation-s`, `d2l-labs-navigation`, labs header/footer/band, buttons, navigation links, mobile menu | Mixed legacy branded surface and modern elements. Preserve the Waterloo accent and logo. |
| Mobile navigation | `.d2l-navigation-s-mobile-menu-content`, `.d2l-navigation-s-mobile-menu-mask`, `.d2l-branding-navigation-background-color`, `d2l-menu-item-link` | Explicit white title and drawer surfaces in default appearance. Check open and closed states. |
| Dashboard | `body.d2l-tiles-container`, `.d2l-widget.d2l-tile`, `.d2l-custom-widget`, course image backgrounds, scrollable term tabs | Dashboard's default background is #f6f7f8 and widgets are #fff. Verify that both become appropriately layered dark surfaces. |
| Course cards | `d2l-my-courses-enrollment-card`, `d2l-card`, `d2l-card-content-meta`, `d2l-object-property-list`, `d2l-status-indicator`, `d2l-dropdown-more` | Native components should inherit theme tokens. Maintain image and status color distinctions. |
| Announcements | `d2l-html-block`, `li.d2l-datalist-item`, `.d2l-linkheading-link` | Distinguish application UI from instructor-authored rich text and images. |
| Course homepage | Course banner, collapsible panels, widgets, legacy data lists, empty states, same-site iframe | Check white widget headers and custom embedded widgets. |
| Content list and sidebar | `.d2l-twopanelselector-side`, `.d2l-collapsepane-content`, `.d2l-collapsepane-header`, `.d2l-datalist-item`, search input, progress chart | Two-panel legacy layout, selected module, separators, collapse/expand and progress states. |
| Document reader | `d2l-breadcrumb`, `.d2l-iterator-button`, `.d2l-page-collapsepane-handle`, `.d2l-documentToPdfViewer`, `.d2l-fileviewer-rendered-pdf` | Theme the toolbar and reader wrapper. A same-site PDF renderer frame and another content frame are present. Keep authored document pages readable and preserve document colors. |
| Grades | Legacy table cells, headers, scroll wrapper buttons, rich feedback blocks | Verify table headers/rows, horizontal scrolling, readable links, feedback and meaningful grade/status colors. |
| Dropbox | Tables, `select.d2l-select`, buttons, grouped rows | Verify filter menus, due dates, statuses, feedback, form fields and attachment controls. |
| Quizzes | Populated list table and empty state | Theme the quiz list and completed results. Active quiz attempts use LEARN's default theme. |
| Discussions | Empty states, populated legacy grid, `.d2l-grid-header-cell`, rich text | Check forum/list rows, thread view, editor and author content. |
| Classlist | Table, sort components, search, checkboxes, pagination/selection | Preserve selection, sort, hover and keyboard focus. |
| Groups | Tables and primary buttons | Check actions and grouped rows. |
| Other course tools | Checklist, Awards, Rubrics, Surveys | Shared page shell and empty-state or list patterns mapped. Populated variations need validation. Live survey-taking uses LEARN's default theme. |
| Account settings | `d2l-tab`, `d2l-tab-panel`, `input.d2l-checkbox`, `input.d2l-radio`, `select.d2l-select`, action buttons | Ensure labels and checked, disabled, focused states are readable. |
| Common overlays | `d2l-dropdown`, `d2l-dropdown-menu`, `d2l-dropdown-content`, `d2l-menu`, `d2l-tooltip`, `d2l-dialog-fullscreen`, `d2l-backdrop` | Test overlay surface, shadow, backdrop, focus trapping, menus and keyboard interaction. |

## Representative view coverage

20 recorded views, including the main dashboard, two different course homepages, content list and document reader, expanded mobile menu, grades, Dropbox, quizzes, discussions, classlist, groups, checklist, awards, rubrics, surveys and account settings. Dropbox, quizzes, discussions and content were inspected in a second course to capture additional populated layouts.

This map records structural selectors, component families and colors only. It contains no account identifiers, course content, grades, submitted work or session data.

## Implementation architecture

1. **Native theme activation.** A Manifest V3 content script runs at document start on the Waterloo LEARN host and applies the chosen native root color-mode attribute. The user can select dark, light/site default or system appearance from an extension popup. Preference storage is local.
2. **Legacy compatibility.** Use carefully scoped CSS selectors tied to the observed Daylight markup. Derive colors from semantic native tokens with dark-mode fallbacks. Cover root/body variants, widgets, nav branding containers, data lists, table headers and grouped rows, secondary buttons, tabs, controls and overlay surfaces.
3. **Embedded content.** Inventory same-origin LEARN interface frames separately. Apply theme to interface frames where appropriate. Preserve authored documents and external application content unless separately supported.
4. **Dynamic UI.** Inherited color tokens should cover components as they render. Validate deferred widgets, menus, nested custom elements and shadow roots. Add targeted component treatment only where observed rendering requires it.
5. **Restoration.** Store the preference, keep it synchronized across open tabs and restore the site's original mode when disabled. Check navigation and storage initialization for flashes and races.

## Verification plan

- Compare light and dark renderings of representative student pages and both desktop and narrow/mobile layouts.
- Inspect computed colors before and after toggling the native attribute. Classify residual white surfaces as LEARN interface, authored content or a separate application.
- Exercise navigation drawers, dropdowns, tabs, dialogs and tooltips.
- Verify focus, hover, selected, disabled, loading, warning, success and error states.
- Test grade feedback, assignment detail, completed quiz result, discussions thread/editor, and content variants. Use safe test data or already-completed activities where necessary.
- Inspect calendar/schedule, notifications, message alerts, progress, full course list, and other tool variants before release.
- Confirm course images, PDFs, rich-text media and external applications remain readable.
- Validate dark/system/default switching, reloads, new tabs and uninstall/disable behavior.
- Check WCAG contrast for text, controls and focus indicators.

## Release scope

Version 1 should focus on Waterloo LEARN's student-facing interface. Modern semantic theme support is primary, with tested legacy CSS compatibility. The extension should request only its LEARN host and preference storage. No network service or account-data collection is required.

Reference: https://github.com/BrightspaceUI/core/blob/main/components/colors/colors.js

## Expanded audit — additional student-facing workflows

The second audit recorded 52 additional observations, including repeat captures of asynchronously loaded views. Together with the original 20 view observations, this provides coverage of the major student-facing page families, detail views, and common overlays. Multiple observations of the same page are intentional. All accessible pages that exposed the normal Brightspace shell continued to load the native color stylesheet.

No assignment was submitted, file uploaded, message sent, post published, account setting changed, or active quiz started. Some views were unavailable in the signed-in account, as recorded below.

### Global tools and discovery

| View | Live findings and theming requirements |
|---|---|
| Course picker and full course list | Fullscreen dialog, backdrop, modern course cards, `d2l-my-courses-search-v2`, filters, sorting, tabs, search field and pagination. The dialog includes `.d2l-dialog-outer` and a fullscreen mobile variant. |
| Advanced course search | Separate legacy search page, input and dropdown filters, dates, sortable `d2l-table-wrapper`, `.d2l-grid-header-cell` and horizontal scrolling. |
| Profile menu | Existing navigation dropdown, profile avatar, settings and logout links. Preserve profile image and branding. |
| Message, subscription and update alerts | Each popover opened and inspected. Includes empty states, buttons and alert content. |
| Email | Legacy `/d2l/lms/email/frame.d2l` parent, nested `iframe[name=content]`, `frame#frame_right`, and `frame#frame_item` composing a message at `/d2l/le/email/:id/Compose`. Native stylesheet present in the compose document. |
| Email composer | `d2l-htmleditor`, `.d2l-multiselect-input`, `.d2l-form-primary`, `.d2l-fileinput` and upload progress/errors. The rich-text editing area is a separate frame. |
| Announcements list and detail | Legacy searchable/sortable table and individual announcement page with breadcrumbs and `d2l-html-block`. |
| Self Registration | The shell loads a same-site legacy iframe. Inner document remained about:blank in this session, so registration form details could not be verified. |
| Media Library | Capture Central page using modern `d2l-create-space`, content search controls, search input and action buttons. |

### Calendar and progress

| View | Live findings and theming requirements |
|---|---|
| Agenda, Day, Week, Month and List | All five calendar controls inspected, with confirmed Day, Week, Month and List layouts. Legacy `.d2l-column-side-bg`, `.d2l-column-flip-side`, `.d2l-page-header-dark`, `.d2l-button-filter-item`, `.d2l-le-calendar-day`, `.d2l-le-calendar-week`, `.d2l-le-calendar-month`, `.d2l-le-calendar-today`, `.d2l-le-calendar-weekend`, and `.d2l-le-calendar-sep`. |
| Calendar event popover | Event colors are course-coded. Preserve their identity and ensure text contrast. Popover uses `.d2l-floating-container`; sidebar mini-calendar uses `button.d2l-calendar-date`. |
| Class progress summary | Legacy nested datalist and accordion, collapsible panels and accessible charts. |
| Progress reports | All ten detail routes opened: Grades, Content, Discussions, Dropbox/Assignments, Quizzes, Checklists, Surveys, Course Access, Login History, System Access History. Shared `.d2l-datalist-nesteditem-accordion`, `.d2l-datalist-item-content-first`, `.d2l-le-DataListItem-Selected` and nested lists. |

### Assessment and communication detail views

| View | Live findings and theming requirements |
|---|---|
| Assignment feedback | Breadcrumbs, structured feedback `d2l-html-block`, legacy table, sort buttons and `d2l-floating-buttons`. |
| Assignment submission history | Table, select controls and breadcrumbs. |
| Assignment submission form | /d2l/lms/dropbox/user/folder_submit_files.d2l with upload/record controls, comments editor and floating submit/cancel buttons. The rich-text editing frame uses `iframe.tox-edit-area__iframe`. |
| Assignment upload dialog | Opened picker without attaching anything. Legacy `.d2l-shim.d2l-shim-opaque`, modal shell and `.d2l-floating-buttons-container` with semi-transparent light background. |
| Completed quiz submissions | Attempt-history table and contextual menu. |
| Completed quiz result | Attempt feedback page with rich HTML blocks and selected static answer row `.d2l-rowshadeonhover-selected-static` using a light blue background. |
| Discussion topic | Legacy pane handle, search and filter controls, unread posts `.d2l-le-disc-post.d2l-le-disc-post-border.d2l-le-disc-post-unread`, actions, pagination and inline rich content. |
| Discussion thread | Previous/next controls, post list and reply controls. |
| Discussion reply composer | Blank editor opened and cancelled. Includes required subject input, `.d2l-htmleditor-container`, TinyMCE editing iframe, attachment drop region `.d2l-fileinput.d2l-filedrop`, buttons and checkbox inputs. |

### Content and settings detail views

- Content Overview, Bookmarks and Course Schedule opened. All share the classic two-panel content layout, search input, menus and rich text or empty states.
- Authored HTML lesson viewer inspected, with a course-authored content frame and Brightspace's navigation and tabs around it. Native interface styling and the document's own styling require different handling.
- Profile form inspected. Legacy selectors include `input.d2l-edit.d2l-edit-legacy`, `textarea.d2l-longedit.d2l-longedit-legacy`, action buttons and select controls.
- Notification settings inspected. Includes checkboxes, selectors and floating buttons.
- Account Settings, Discussions and Email settings tabs inspected.

### Implementation consequences

- Use the native semantic color-mode attribute as the primary theme for all interface documents.
- Implement frame-aware coverage for Brightspace Email, document viewers, rich-text editing frames and registration. Distinguish UI frames from authored documents, PDF pages and unrelated external sites.
- Legacy compatibility needs rules for fixed-light table headers, nested accordion panels, selected rows, calendar grid/weekend/today states, toolbars, form controls, upload pickers, modal shims and sticky/floating action bars.
- Preserve event/category, grade/status and accessibility cues, ensuring contrast after changing the surrounding palette.
- Test the same component families under three palettes: Brightspace Native Dark, GitHub Dark and OLED Dark. Maintain one set of compatibility rules referencing palette tokens.
- Active quiz-taking, live survey-taking and the entire self-registration interface are intentionally excluded from all three custom themes. Keep native LEARN default appearance throughout those workflows. The current enrollments exposed completed attempts but no safely accessible practice attempt, and the registration interior was blank. External LTI tools and administrative pages were outside the student-interface audit.
- All the above observations were in default/light mode. Testing actual dark, GitHub and OLED rendering is a separate implementation and validation phase.

### Palette specification

| Role | Native Dark | GitHub Dark | OLED Dark |
|---|---|---|---|
| Base | #161718 | #0d1117 | #000000 |
| Elevated | #202122 | #161b22 | #101010 |
| Standard border | #494c4e | #30363d | #262626 |
| Standard text | #cdd5dc | #e6edf3 | #e6e6e6 |
| Interactive link | #29a6ff | #58a6ff | #58a6ff |

These are starting values. The palette must define semantic hover, selected, disabled, floating, focus, alert and contrast roles as well, with native constants and custom palettes tested independently.

### Explicit default-theme exclusions

By design, the following workflows always use LEARN's original appearance regardless of the selected extension palette:

- Active quiz attempts, including any attempt-specific controls and frames.
- Live survey-taking, including answer fields and submission controls.
- Self-registration, including its outer shell and legacy registration frame.

Quiz lists and completed quiz results, and survey listings, remain eligible for theming. Implement route and view detection with conservative fallback for ambiguous active-assessment states. When a user enters an excluded workflow, restore the site's own native color-mode attribute and disable compatibility styles in applicable documents and nested frames. On returning to an eligible page, restore the selected custom palette. Verify entry, exit, reload and browser history transitions for each exclusion.
