class NewScientistPage {
  constructor(page) {
    this.page = page;
    this.consentButton = page.getByRole('button', { name: 'Accept', exact: true });
    this.consentModal = page.locator('div[class*="overlay_"]').filter({ has: this.consentButton });
    this.appearanceSwitch = page.getByRole('switch');
  }

  async navigate() {
    await this.page.goto('https://www.newscientist.com/', { waitUntil: 'commit' });
  }

  async getCurrentTheme() {
    return this.page.locator('html').getAttribute('data-theme');
  }

  async getStoredThemePreference() {
    return this.page.evaluate(() => localStorage.getItem('colourSchemeAppearance'));
  }

  async acceptConsent() {
    await this.consentButton.click();
  }

  async isConsentModalVisible() {
    return this.consentModal.isVisible();
  }

  async switchToLightMode() {
    await this.appearanceSwitch.uncheck();
  }
}

module.exports = { NewScientistPage };
