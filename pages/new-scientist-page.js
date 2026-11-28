class NewScientistPage {
  constructor(page) {
    this.page = page;
    const accessibleConsentButton = page.getByRole('button', { name: /^(accept|got it)$/i });
    const gotItButtonFallback = page
      .getByText(/^got it$/i)
      .locator('xpath=ancestor-or-self::*[self::button or @role="button"]');
    this.consentButton = accessibleConsentButton.or(gotItButtonFallback).first();

    const ukConsentModal = page
      .locator('div[class*="overlay_"]')
      .filter({ has: this.consentButton });
    const alternateConsentModal = page
      .locator('div')
      .filter({ hasText: /We and our partners (process, store|use cookies)/i })
      .filter({ has: this.consentButton })
      .last();
    this.consentModal = ukConsentModal.or(alternateConsentModal).first();

    this.appearanceSwitch = page
      .getByRole('switch')
      .or(page.locator(
        'button[aria-label*="light" i], input[aria-label*="light" i], button[aria-label*="appearance" i], input[aria-label*="appearance" i]',
      ))
      .first();

    const notificationPrompt = page.getByText('Sign up to our notifications', { exact: true });
    page.addLocatorHandler(notificationPrompt, async () => {
      await page.getByRole('button', { name: 'Later', exact: true }).click();
    });
  }

  async navigate() {
    await this.page.goto('https://www.newscientist.com/', { waitUntil: 'domcontentloaded' });
  }

  async getCurrentTheme() {
    return this.page.locator('html').getAttribute('data-theme');
  }

  async getStoredThemePreference() {
    return this.page.evaluate(() => localStorage.getItem('colourSchemeAppearance'));
  }

  async getConsentVariant() {
    return (await this.consentButton.innerText()).trim();
  }

  async waitForConsentVariant(timeout = 15_000) {
    try {
      await this.consentButton.waitFor({ state: 'visible', timeout });
      return await this.getConsentVariant();
    } catch (error) {
      if (error.name === 'TimeoutError') {
        return null;
      }
      throw error;
    }
  }

  async acceptConsent() {
    await this.consentButton.click();
  }

  async isConsentModalVisible() {
    return this.consentModal.isVisible();
  }

  async switchToLightMode() {
    if (await this.getCurrentTheme() !== 'light') {
      await this.appearanceSwitch.click();
    }
  }
}

module.exports = { NewScientistPage };
