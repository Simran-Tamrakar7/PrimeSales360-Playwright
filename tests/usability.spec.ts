// Usability checks (read-only): console errors, broken images, failed requests, load time, mobile layout
import { test, expect } from '../fixtures/testFixtures';
import { UsabilityPage } from '../PageObjects/UsabilityPage';

const slowPageMs = 10000; // a page taking longer than this is reported as slow

test.describe('Usability', () => {
  test.describe.configure({ timeout: 120000 });

  for (const target of UsabilityPage.pages) {
    test(`${target.name}: loads fast with no console errors or broken images`, async ({ page }) => {
      const check = new UsabilityPage(page);
      const ms = await check.openAndTime(target.path);
      await page.waitForTimeout(1500); // let late scripts and images finish
      test.info().annotations.push({ type: 'load time', description: `${ms} ms` });

      // Soft checks: report every problem on the page, not just the first
      expect.soft(check.consoleErrors, 'Browser console should have no errors').toEqual([]);
      expect.soft(check.failedRequests, 'No request should fail (HTTP 400+)').toEqual([]);
      expect.soft(await check.brokenImages(), 'No image should be broken').toEqual([]);
      expect.soft(ms, `Page should load within ${slowPageMs / 1000} seconds`).toBeLessThan(slowPageMs);
    });

    test(`${target.name}: fits a phone screen (375 px wide)`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      const check = new UsabilityPage(page);
      await check.openAndTime(target.path);
      // Small sideways scroll inside a table is normal; the page itself should not be wider than the phone
      expect.soft(await check.horizontalOverflow(), 'Page should not scroll sideways on a phone').toBeLessThanOrEqual(5);
      await expect(page.locator('.menu-toggle, .nav-link.menu-toggle').first(), 'Mobile menu button should show').toBeVisible();
    });
  }
});
