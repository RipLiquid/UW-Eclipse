# UW Eclipse privacy policy

Effective for version 3.4.0.

UW Eclipse changes the visual appearance of Waterloo LEARN and supported Brightspace interfaces. Its single purpose is to provide configurable dark themes for the learning platform.

## Data and storage

The extension stores your selected palette, background, text and accent colours, contrast, reading preference, switching mode and schedule times using local browser extension storage. Previous versions may have a legacy theme preference in that same storage. These settings remain on your device.

UW Eclipse applies CSS and observes interface changes on supported Brightspace pages so newly rendered components can be themed. It does not collect, retain, sell, share or transmit your account information, grades, submissions, messages, course materials or browsing history. There are no analytics, advertising integrations or remote code downloads.

## Permissions

- **Storage** allows preferences to persist across page reloads and browser sessions.
- **Supported Brightspace site access** allows content scripts to apply styles on `https://learn.uwaterloo.ca/d2l/*` and eligible embedded HTML files under `https://learn.uwaterloo.ca/content/enforced/*`, as well as the corresponding `/d2l/*` and `/content/enforced/*` paths at `https://hdsb.elearningontario.ca`. This access supports appearance changes, including dynamically loaded components and optional reading modes.

The extension uses your device's local time and system appearance preference for automatic switching. The operating system's forced-colors mode temporarily restores the site's appearance.

## External links

The popup contains links to Waterloo LEARN and the project's GitHub Issues page. Opening them takes you to those services, which have their own privacy practices. If you voluntarily file an issue, its contents are governed by GitHub's privacy practices. Avoid including private course or account information in public reports.

## Managing your preferences

Choose Site default in Manual mode to restore the original interface. Removing the extension or clearing its local extension storage removes its saved preferences.

## Contact and changes

Questions and privacy concerns can be raised through the [UW Eclipse repository](https://github.com/RipLiquid/UW-Eclipse/issues). Updates to this policy will be published in the repository.
