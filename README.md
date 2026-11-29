# Playwright QA Automation Assessment

A JavaScript Playwright automation project covering two end-to-end test suites: iNews analytics and consent, and New Scientist dark mode and consent.

The project uses the Page Object Model (POM), Chromium browser emulation, and GitHub Actions for continuous integration.

## Requirements

- Node.js 22 or later
- npm

## Setup

```bash
npm install
npx playwright install chromium
```

## Running the Tests

```bash
npm test          # Run all test suites
npm run test:headed
npm run test:ui
npm run report    # Open the latest HTML report
```

List configured tests without executing them:

```bash
npx playwright test --list
```

## Test Suites

### Test Suite 1 – iNews Analytics & Consent

- Mobile Chrome emulation using an iPhone device profile.
- Locale: `en-GB`.
- Timezone: `Europe/London`.
- Validates the initial GA4 page_view before consent.
- Verifies consent parameters `gcs=G101` and `npa=1`.
- Accepts the consent banner and verifies it is removed from the DOM.
- Validates that the immediate next GA4 hit reflects updated consent (`gcs=G111` and `npa=0` or absent).
- Supports Google Analytics regional subdomains.

### Test Suite 2 – New Scientist Dark Mode & Consent

- Desktop Chromium.
- Locale: `en-GB`.
- Emulated OS colour scheme: Dark.
- Verifies dark mode is applied by default when no theme preference is stored.
- Accepts consent and verifies the consent modal is removed from the DOM.
- Switches the appearance preference to Light.
- Verifies the theme preference is stored in Local Storage.
- Refreshes the page and confirms the saved Light preference overrides the device's Dark setting.

## Project Structure

- `tests/analytics-consent.spec.js`: iNews analytics and consent tests.
- `tests/dark-mode-consent.spec.js`: New Scientist theme and consent tests.
- `pages/InewsPage.js`: iNews navigation, consent interactions and analytics capture.
- `pages/new-scientist-page.js`: New Scientist navigation, theme controls and consent interactions.
- `utils/analytics-helper.js`: GA4 request parsing, ordered hit capture and event-based waiting.
- `playwright.config.js`: Browser projects, locale, timezone, timeouts, retries, reporters, screenshots and traces.
- `.github/workflows/playwright.yml`: GitHub Actions CI workflow.

## CI – GitHub Actions

The GitHub Actions workflow runs automatically on:

- Push to any branch.
- Pull requests.

The workflow:

1. Checks out the repository.
2. Sets up Node.js.
3. Installs dependencies using `npm ci`.
4. Installs Playwright Chromium and required system dependencies.
5. Executes both test suites.
6. Uploads Playwright reports, screenshots and traces as GitHub Actions artifacts.

Test artifacts are retained for 14 days to support failure investigation.

## Long-term CI Stability

These tests intentionally use real production websites because the assessment requires validation of actual analytics, consent and theme behaviour.

For long-term CI stability, I would reduce reliance on live third-party production sites by introducing controlled staging environments and mocking or intercepting external services where appropriate.

For example:
- Mock third-party analytics requests for deterministic functional tests.
- Use controlled test environments for consent and theme testing.
- Retain a smaller set of scheduled production smoke tests to validate real integrations.

This balances reliable CI execution with confidence in production behaviour.

## Diagnosing CI Failures

When a CI test fails, I would use the Playwright HTML report, traces, screenshots, DOM snapshots, console logs and network requests to investigate the failure.

**1. Selector or Site Changes**

If an element can no longer be located, I would inspect the current DOM and compare it with the expected page structure. If the site has changed its HTML structure or accessibility attributes without breaking functionality, I would update the relevant Page Object selectors.

**2. Genuine Application Regression**

If the expected elements are present but the application behaviour or analytics values are incorrect, I would investigate the application and network requests as a potential functional regression.

**3. Test Flakiness**

If failures are inconsistent, I would investigate timing issues, network delays, asynchronous events and third-party service availability. I would use traces and repeated runs to identify the underlying cause rather than simply increasing timeouts or relying on retries.

CI retries help identify intermittent failures but should not hide genuine defects.

## Cross-browser and Real-device Testing

The current implementation uses Chromium browser emulation.

To extend coverage, I would:

- Add Firefox and WebKit projects to identify browser-specific issues.
- Extend mobile coverage to representative Android and iOS devices.
- Use a real-device cloud platform such as BrowserStack for physical device testing.
- Include different screen sizes, operating systems and browser versions.

The trade-offs include longer execution times, additional infrastructure costs and increased maintenance.

To manage this, I would run a smaller representative browser matrix on every pull request and a broader cross-browser and real-device matrix during scheduled or release validation.

## Reports and Test Evidence

- HTML reports: `playwright-report/`
- Test results: `test-results/`
- Failure screenshots: `test-results/`
- Execution traces: `test-results/`

In CI, these artifacts are uploaded to GitHub Actions and retained for 14 days.

## AI usage declaration

**Suite 1 (iNews analytics & consent):** I wrote the test flow from the acceptance criteria. I used AI to write the `Analytics Helper` (`utils/analytics-helper.js`), which captures GA4 requests, matches them by path and measurement ID rather than by hostname, and lets the test wait for the next hit after a checkpoint. I also used AI to help debug why the test failed after the consent step in CI. I reviewed and tested the helper locally and can explain how it works.

**Suite 2 (New Scientist dark mode & consent):** I wrote the test flow from the acceptance criteria. I used AI to help debug CI failures and improve code related to Suite 2's handling of the consent dialog in the CI pipeline. I reviewed and tested these changes myself.
