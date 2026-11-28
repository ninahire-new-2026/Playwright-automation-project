const { test, expect } = require('@playwright/test');
const { NewScientistPage } = require('../pages/new-scientist-page');

test.describe('New Scientist dark mode and consent', () => {
  test('uses the dark OS preference when no theme is stored', async ({ page }) => {
    const newScientist = new NewScientistPage(page);
    await newScientist.navigate();

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(await newScientist.getStoredThemePreference()).toBeNull();
  });

  test('accepts consent and switches to light mode', async ({ page }) => {
    const newScientist = new NewScientistPage(page);
    await newScientist.navigate();

    await expect(newScientist.consentModal, 'Expected the New Scientist consent overlay with its Accept button.')
      .toBeVisible({ timeout: 15_000 });
    await newScientist.acceptConsent();
    await expect(newScientist.consentModal, 'The consent modal should be removed after accepting.')
      .toHaveCount(0);

    await newScientist.switchToLightMode();

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    expect(await newScientist.getStoredThemePreference()).toBe('light');
  });

  test('keeps light mode and accepted consent after refresh', async ({ page }) => {
    const newScientist = new NewScientistPage(page);
    await newScientist.navigate();

    await expect(newScientist.consentModal, 'Expected the New Scientist consent overlay with its Accept button.')
      .toBeVisible({ timeout: 15_000 });
    await newScientist.acceptConsent();
    await expect(newScientist.consentModal).toHaveCount(0);
    await newScientist.switchToLightMode();

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.reload({ waitUntil: 'commit' });

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    expect(await newScientist.getStoredThemePreference()).toBe('light');
    await expect(newScientist.consentModal, 'The consent modal should not reappear after refresh.')
      .toHaveCount(0);
  });
});
