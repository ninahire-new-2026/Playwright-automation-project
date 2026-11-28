const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  timeout: 60_000,
  expect: {
    timeout: 5_000,
  },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],
  use: {
    locale: 'en-GB',
    timezoneId: 'Europe/London',
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'inews-ios-chromium',
      testMatch: 'analytics-consent.spec.js',
      use: {
        ...devices['iPhone 17'],
        browserName: 'chromium',
        locale: 'en-GB',
        timezoneId: 'Europe/London',
        launchOptions: { headless: false },
      },
    },
    {
      name: 'new-scientist-desktop-dark',
      testMatch: 'dark-mode-consent.spec.js',
      use: {
        ...devices['Desktop Chrome'],
        browserName: 'chromium',
        colorScheme: 'dark',
        launchOptions: { headless: false },
      },
    },
  ],
});
