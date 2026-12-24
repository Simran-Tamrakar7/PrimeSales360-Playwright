import { test, expect } from '../../fixtures/testFixtures';
import { BasePage } from '../../PageObjects/BasePage';
import { DetailedAttendancePage } from '../../PageObjects/detailed_attendance';
import { UsabilityPage } from '../../PageObjects/UsabilityPage';

// Upgrade regression smoke checks. These are intentionally read-only: CRUD mutation
// coverage remains in the existing module specs and is not run from this file.
test.use({ actionTimeout: 15000, video: 'off', trace: 'off' });

test.describe('HLD-8384-012 PHP 8.5 / Laravel 12 regression', () => {
  test.describe.configure({ timeout: 120000 });

  test.describe('Authentication', () => {
    test('authenticated session and dashboard remain usable', async ({ page, dashboardPage }) => {
      await dashboardPage.goto();
      await expect(page).toHaveURL(/\/home/);
      await expect(dashboardPage.welcomeHeading).toBeVisible();
      await expect(dashboardPage.sidebarMenu).toBeVisible();
    });
  });

  test('representative PrimeSales pages load without UI, console or HTTP errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', message => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
    page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
    page.on('response', response => {
      if (response.status() >= 400) errors.push(`http ${response.status()}: ${response.url()}`);
    });

    for (const target of UsabilityPage.pages) {
      const usability = new UsabilityPage(page);
      const ms = await usability.openAndTime(target.path);
      await page.waitForTimeout(500);
      test.info().annotations.push({ type: 'page', description: `${target.name}: ${ms} ms` });
      await expect(usability.serverError, `${target.name} should not show a server error`).toHaveCount(0);
      await expect(await usability.brokenImages(), `${target.name} should not have broken images`).toEqual([]);
    }
    expect(errors, 'No console or failed network responses').toEqual([]);
  });

  test('attendance summary API and table remain functional', async ({ page }) => {
    const attendance = new DetailedAttendancePage(page);
    const errors: string[] = [];
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('pageerror', error => errors.push(error.message));
    const result = await attendance.openPage();
    expect(result.response.status()).toBe(200);
    expect(result.data?.data).toBeDefined();
    await expect(attendance.summaryPane).toBeVisible();
    await expect(attendance.summaryHeaders).toHaveCount(DetailedAttendancePage.summaryColumns.length);
    expect(errors, 'Attendance should not emit browser errors').toEqual([]);
  });

  test('safe negative validation does not return a Laravel server error', async ({ page }) => {
    const bankNames = new BasePage(page);
    await bankNames.open('/define/bank/names');
    await bankNames.openAddForm();
    await bankNames.submitButton.click();
    await expect(bankNames.messageAlert).toContainText(/bank name field is required/i);
    await expect(bankNames.serverError).toHaveCount(0);
  });
});
