const { test, expect } = require('@playwright/test');
const { NewScientistPage } = require('../pages/new-scientist-page');

async function acceptConsent(page, newScientist) {
  await newScientist.navigate();

  const consentLabel = await newScientist.waitForConsentVariant();
  test.info().annotations.push({
    type: 'consent-variant',
    description: consentLabel
      ? consentLabel.toLowerCase() === 'accept' ? 'UK (Accept)' : `non-UK (${consentLabel})`
      : 'consent prompt not displayed',
  });

  if (consentLabel) {
    await expect(newScientist.consentModal, 'Expected the displayed consent banner to be visible.')
      .toBeVisible();
    await newScientist.acceptConsent();
    if (consentLabel.toLowerCase() === 'accept') {
      await expect(newScientist.consentModal, 'The UK consent overlay should be removed after Accept.')
        .toHaveCount(0);
    } else {
      await expect(newScientist.consentModal, 'The regional consent banner should be hidden after Got it.')
        .toBeHidden();
    }
  } else {
    await expect(newScientist.consentModal, 'No consent prompt should be visible in this region.')
      .toBeHidden();
  }

  return consentLabel;
}

async function switchToLightMode(page, newScientist) {
  await newScientist.switchToLightMode();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect.poll(() => newScientist.getStoredThemePreference()).toBe('light');
}

async function expectConsentDismissedAfterRefresh(newScientist, consentLabel) {
  if (consentLabel && consentLabel.toLowerCase() === 'accept') {
    await expect(newScientist.consentModal, 'The UK consent overlay should remain removed after refresh.')
      .toHaveCount(0);
  } else {
    await expect(newScientist.consentModal, 'The regional consent banner should remain hidden after refresh.')
      .toBeHidden();
  }
}

test.describe('New Scientist dark mode and consent', () => {
  test('uses the dark OS preference before consent', async ({ page }) => {
    const newScientist = new NewScientistPage(page);
    await newScientist.navigate();

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect.poll(() => newScientist.getStoredThemePreference()).toBeNull();
  });

  test('accepts consent and switches to light mode', async ({ page }) => {
    const newScientist = new NewScientistPage(page);
    await acceptConsent(page, newScientist);
    await switchToLightMode(page, newScientist);
  });

  test('keeps light mode and accepted consent after refresh', async ({ page }) => {
    const newScientist = new NewScientistPage(page);
    const consentLabel = await acceptConsent(page, newScientist);
    await switchToLightMode(page, newScientist);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect.poll(() => newScientist.getStoredThemePreference()).toBe('light');
    await expectConsentDismissedAfterRefresh(newScientist, consentLabel);
  });
});
