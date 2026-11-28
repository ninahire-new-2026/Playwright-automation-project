const { test, expect } = require('@playwright/test');
const { NewScientistPage } = require('../pages/new-scientist-page');

async function acceptConsentAndSetLightMode(page, newScientist, assertConsentStaysDismissed) {
  await newScientist.navigate();

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect.poll(() => newScientist.getStoredThemePreference()).toBeNull();

  await expect(newScientist.consentModal, 'Expected a New Scientist consent banner.')
    .toBeVisible({ timeout: 15_000 });
  const consentLabel = await newScientist.getConsentVariant();
  test.info().annotations.push({
    type: 'consent-variant',
    description: consentLabel.toLowerCase() === 'accept' ? 'UK (Accept)' : `non-UK (${consentLabel})`,
  });

  await newScientist.acceptConsent();
  if (consentLabel.toLowerCase() === 'accept') {
    await expect(newScientist.consentModal, 'The UK consent overlay should be removed after Accept.')
      .toHaveCount(0);
  } else {
    await expect(newScientist.consentModal, 'The regional consent banner should be hidden after Got it.')
      .toBeHidden();
  }

  await newScientist.switchToLightMode();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect.poll(() => newScientist.getStoredThemePreference()).toBe('light');

  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect.poll(() => newScientist.getStoredThemePreference()).toBe('light');

  if (assertConsentStaysDismissed) {
    if (consentLabel.toLowerCase() === 'accept') {
      await expect(newScientist.consentModal, 'The UK consent overlay should remain removed after refresh.')
        .toHaveCount(0);
    } else {
      await expect(newScientist.consentModal, 'The regional consent banner should remain hidden after refresh.')
        .toBeHidden();
    }
  }
}

test.describe('New Scientist dark mode and consent', () => {
  test('accepts consent and switches to light mode', async ({ page }) => {
    const newScientist = new NewScientistPage(page);
    await acceptConsentAndSetLightMode(page, newScientist, false);
  });

  test('keeps light mode and accepted consent after refresh', async ({ page }) => {
    const newScientist = new NewScientistPage(page);
    await acceptConsentAndSetLightMode(page, newScientist, true);
  });
});
