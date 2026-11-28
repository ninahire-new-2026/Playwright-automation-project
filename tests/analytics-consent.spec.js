const { test, expect } = require('@playwright/test');
const { InewsPage } = require('../pages/InewsPage');

test.describe('analytics-consent1', () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
    await context.addInitScript(() => {
      try {
        localStorage.clear();
        sessionStorage.clear();
      } catch {
        // A fresh browser context may run this before the page has an origin.
      }
    });
  });

  test('checks the GA4 page_view before consent', async ({ page }) => {
    const inews = new InewsPage(page);
    try {
      const pageViewRequest = inews.waitForPageViewRequest({ timeout: 30_000 });
      await inews.navigate();
      await pageViewRequest;

      const pageView = inews.getAnalyticsHits().find((hit) => hit.eventName === 'page_view');
      const pageViewDetails = JSON.stringify(pageView || inews.getAnalyticsHits(), null, 2);

      expect(pageView, `Expected a GA4 page_view request. Captured hits:\n${pageViewDetails}`).toBeDefined();
      expect(pageView.fields.en, `Expected en=page_view. Hit:\n${pageViewDetails}`).toBe('page_view');
      expect(pageView.fields.tid, `Expected a GA4 measurement ID. Hit:\n${pageViewDetails}`)
        .toMatch(/^G-[A-Z0-9]+$/i);
      expect(pageView.fields.ep.sub_channel_1, `Unexpected page sub-channel. Hit:\n${pageViewDetails}`)
        .toBe('news/politics');
      expect(pageView.fields.gcs, `Expected pre-consent gcs=G101. Hit:\n${pageViewDetails}`)
        .toBe('G101');
      expect(pageView.fields.npa, `Expected pre-consent npa=1. Hit:\n${pageViewDetails}`)
        .toBe('1');
      expect(pageView.fields.dl, `Expected the Politics page URL. Hit:\n${pageViewDetails}`)
        .toContain('https://inews.co.uk/category/news/politics');
    } finally {
      inews.dispose();
    }
  });

  test('checks the immediate GA4 hit after Accept', async ({ page }) => {
    test.skip(Boolean(process.env.CI), 'The live iNews consent banner is geolocation-dependent in CI.');

    const inews = new InewsPage(page);
    try {
      const pageViewRequest = inews.waitForPageViewRequest({ timeout: 30_000 });
      await inews.navigate();
      await pageViewRequest;
      await expect(inews.consentBanner, 'Expected the iNews consent banner to be visible.')
        .toBeVisible({ timeout: 15_000 });
      await expect(inews.acceptButton, 'Expected an accessible Accept button in the iNews banner.')
        .toBeVisible({ timeout: 15_000 });

      const lastHitOrderBeforeAccept = inews.getAnalyticsHits().at(-1)?.order || 0;
      const nextHitPromise = inews.waitForNextAnalyticsHit(lastHitOrderBeforeAccept, { timeout: 15_000 });
      await inews.acceptConsent();
      await expect(inews.consentBanner, 'The iNews consent banner should be removed after Accept.')
        .toHaveCount(0);

      const nextHit = await nextHitPromise;
      const nextHitDetails = JSON.stringify(nextHit, null, 2);

      expect(nextHit.fields.gcs, `The immediate next GA4 hit must have gcs=G111. Hit:\n${nextHitDetails}`)
        .toBe('G111');
      expect([undefined, '0'], `The immediate next GA4 hit must omit npa or set npa=0. Hit:\n${nextHitDetails}`)
        .toContain(nextHit.fields.npa);
    } finally {
      inews.dispose();
    }
  });
});
