# Playwright QA Automation Assessment

JavaScript Playwright project with two suites: iNews analytics and consent, and New Scientist dark mode and consent. Both use Chromium and the Page Object Model.

## Setup

Requires Node.js 22+ and npm.

```sh
npm install
npx playwright install chromium
```

Run all tests with `npm test`. List tests with `npx playwright test --list`.

## Suites

- `tests/analytics-consent.spec.js`: iNews mobile GA4 checks before and immediately after consent.
- `tests/dark-mode-consent.spec.js`: New Scientist dark preference, consent, light mode, and persistence checks.

## Structure

- `pages/InewsPage.js`: iNews navigation, consent interactions, and analytics capture.
- `pages/new-scientist-page.js`: New Scientist consent and theme interactions.
- `utils/analytics-helper.js`: GA4 parameter parsing and ordered hit capture.
- `playwright.config.js`: Chromium device projects, locale, timezone, timeouts, retries, and reporters.
- `.github/workflows/playwright.yml`: GitHub Actions workflow.

The workflow runs on pushes and pull requests, installs Chromium, runs `npm test` under Xvfb, and retains reports, screenshots, and traces for 14 days.
