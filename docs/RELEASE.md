# Release checklist

## Development

- [ ] Start the release on a separate branch from current main; verify the version in manifest.json, package.json and popup.html.
- [ ] Run npm ci, npm test, npm run test:browser, npm run test:browser:edge, npm run test:browser:firefox, npm run test:extension, npm run test:extension:edge and npm run test:site. After packaging, run npm run test:extension:firefox with GeckoDriver available.
- [ ] Run npm audit and inspect runtime permissions, storage behavior, and dependencies.
- [ ] Verify both packages with npm run package; check manifest.json is at the archive root and that only runtime files are included. Validate the Firefox package using web-ext lint.
- [ ] Test the current unpacked build in Chrome with an authenticated LEARN session.
- [ ] Check GitHub Dark first, then OLED Dark and Site default restoration.
- [ ] Review known limitations and record any inaccessible workflows in VALIDATION.md.
- [ ] Confirm release listing screenshots contain no private student information. Use the labeled demo screenshots or approved anonymized live screenshots.

## Owner review and launch

- [ ] Open a pull request and review the CI results. Owner merges.
- [ ] Review the description, privacy policy and disclosure answers.
- [ ] Create a versioned GitHub release and attach the verified ZIP.
- [ ] Prepare the Chrome Web Store developer account, upload the ZIP, complete the listing and privacy disclosures, and submit for review.
- [ ] After approval, update installation links and proceed with the website and Google indexing work.

The package and listing preparation do not publish the extension. Store submission requires the owner's developer account and review.
