const { AnalyticsHelper, parseGA4Request } = require('../utils/analytics-helper');

class InewsPage {
  constructor(page) {
    this.page = page;
    this.analytics = new AnalyticsHelper(page);
    this.consentBanner = page
      .getByText('Choose how to use The i Paper', { exact: true })
      .locator('xpath=ancestor::*[.//button[normalize-space(.)="Accept"]][1]');
    this.acceptButton = this.consentBanner.getByRole('button', { name: 'Accept', exact: true });
  }

  async navigate() {
    await this.page.goto('https://inews.co.uk/category/news/politics', {
      waitUntil: 'commit',
    });
  }

  waitForPageViewRequest(options) {
    return this.page.waitForRequest((request) => parseGA4Request(request)?.eventName === 'page_view', options);
  }

  async acceptConsent() {
    await this.acceptButton.click();
  }

  async isConsentBannerVisible() {
    return this.consentBanner.isVisible();
  }

  getAnalyticsHits() {
    return this.analytics.getHits();
  }

  waitForNextAnalyticsHit(order, options) {
    return this.analytics.waitForHitAfter(order, options);
  }

  dispose() {
    this.analytics.dispose();
  }
}

module.exports = { InewsPage };
