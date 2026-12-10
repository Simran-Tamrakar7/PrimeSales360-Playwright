// Permission tests: a temporary QA-AUTO role and user with limited access.
// Agreed scope: the user and role are created by the test, used, then deleted (also after failures).
import { Browser } from '@playwright/test';
import { test, expect } from '../fixtures/testFixtures';
import { LoginPage } from '../PageObjects/LoginPage';
import { UserAccessPage } from '../PageObjects/UserAccessPage';
import { HrAdminPage } from '../PageObjects/HrAdminPage';
import { LmsPage } from '../PageObjects/LmsPage';
import { FavouritePage } from '../PageObjects/FavouritePage';
import { ReportsPage } from '../PageObjects/ReportsPage';
import { FieldSalesPage } from '../PageObjects/FieldSalesPage';
import { ApprovalPage } from '../PageObjects/ApprovalPage';
import { ChequePage } from '../PageObjects/ChequePage';
import { PrimeSalesPage } from '../PageObjects/PrimeSalesPage';
import { CollectionPage } from '../PageObjects/CollectionPage';
import { StoreManagementPage } from '../PageObjects/StoreManagementPage';
import { StoresPage } from '../PageObjects/StoresPage';
import { DistributorPage } from '../PageObjects/DistributorPage';
import { FactoryPage } from '../PageObjects/FactoryPage';

// Throwaway test account, unique per run (deleted at the end)
const runId = process.env.QA_RUN_ID;
const roleName = `QA-AUTO Role ${runId}`;
const qaUser = {
  fullName: `QA-AUTO User ${runId}`,
  username: `qa-auto-${runId}`,
  password: `QaAuto-${runId}!a`,
  roleName,
  designation: '5', // "HR" in the Role* list
};
const newPassword = `QaAuto-${runId}!b`;

// The role only gets the dashboard and the HR & Admin > Bank Names page
const rolePermissions = ['dashboard', 'hr and admin', 'hr-admin-setup', 'bank-list'];
const allowedPage = { path: '/define/bank/names', title: 'Bank Names' };

// Modules the role has no permission for: they should not be in the sidebar
const hiddenModules = [LmsPage, FavouritePage, ReportsPage, FieldSalesPage, ApprovalPage, ChequePage, PrimeSalesPage,
  CollectionPage, StoreManagementPage, StoresPage, DistributorPage, FactoryPage].map(p => p.moduleName);

// Pages outside the role: opening them by URL should show the 403 page
const forbiddenPages = [
  '/cheques', '/define/users', '/define/roles', '/admin/general-setting',
  '/distributor', '/factory/order/report', '/travel-category', '/give-away',
];

// Log in as the QA user in a fresh browser context (not the shared super admin session)
async function loginAsQaUser(browser: Browser, baseURL: string, password = qaUser.password) {
  const context = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const page = await context.newPage();
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(qaUser.username, password);
  await page.waitForLoadState('load');
  return { context, page, access: new UserAccessPage(page), loginPage };
}

test.describe('Permissions with a limited QA-AUTO user', () => {
  // Some pages on UAT are slow for limited users; allow extra time
  test.describe.configure({ timeout: 180000 });
  // Only run once (in the first browser project) so two browsers do not create two users at once
  // (access rules are checked by the server, so one browser is enough)
  test.skip(({ channel }) => channel === 'msedge', 'Runs in Chrome only');

  test('Super admin creates a QA-AUTO role with limited permissions', async ({ page }) => {
    const access = new UserAccessPage(page);
    const response = await access.createRole(roleName, rolePermissions);
    expect(response.status()).toBeLessThan(500);
    await expect(access.messageAlert).toContainText('Role added');
  });

  test('Super admin creates a QA-AUTO user with that role', async ({ page }) => {
    const access = new UserAccessPage(page);
    const response = await access.createUser(qaUser);
    expect(response.status()).toBeLessThan(500);
    await expect(access.messageAlert).toContainText('User added');

    await access.searchUser(qaUser.username);
    await expect(access.row(qaUser.username)).toHaveCount(1);
  });

  test('QA user can log in and sees the dashboard', async ({ browser, baseURL }) => {
    const { context, page } = await loginAsQaUser(browser, baseURL!);
    await expect(page).toHaveURL(/\/home/);
    await expect(page.getByText(`Welcome ${qaUser.fullName}`)).toBeVisible();
    await context.close();
  });

  test('Sidebar hides modules the role has no permission for', async ({ browser, baseURL }) => {
    const { context, access } = await loginAsQaUser(browser, baseURL!);
    const modules = (await access.menuModules.allInnerTexts()).map(t => t.trim());
    test.info().annotations.push({ type: 'actual', description: `Sidebar modules: ${modules.join(', ')}` });

    expect(modules).toContain(HrAdminPage.moduleName);
    for (const name of hiddenModules) {
      expect.soft(modules, `"${name}" should not be in the sidebar`).not.toContain(name);
    }
    await context.close();
  });

  test('Every sidebar link the QA user sees can be opened', async ({ browser, baseURL }) => {
    const { context, page, access } = await loginAsQaUser(browser, baseURL!);
    const links = [...new Set(await access.menuLinks.evaluateAll(as => as.map(a => (a as HTMLAnchorElement).pathname)))];
    const forbidden: string[] = [];
    for (const link of links) {
      const response = await access.open(link);
      if (response?.status() === 403) forbidden.push(link);
    }
    test.info().annotations.push({ type: 'actual', description: `Links that return 403: ${forbidden.join(', ') || 'none'}` });
    expect(forbidden, 'The sidebar should only show pages the user may open').toEqual([]);
    await page.close();
    await context.close();
  });

  test('Allowed page opens for the QA user', async ({ browser, baseURL }) => {
    const { context, access } = await loginAsQaUser(browser, baseURL!);
    const response = await access.open(allowedPage.path);
    expect(response?.status()).toBe(200);
    await expect(access.pageTitle(allowedPage.title)).toBeVisible();
    await context.close();
  });

  test('Pages outside the role show "403" when opened by URL', async ({ browser, baseURL }) => {
    const { context, access } = await loginAsQaUser(browser, baseURL!);
    const opened: string[] = [];
    for (const path of forbiddenPages) {
      const response = await access.open(path);
      // Blocked = the 403 page, or sent away to another page (e.g. back to /home)
      const blocked = response?.status() === 403 || !new URL(access.page.url()).pathname.startsWith(path);
      if (!blocked) {
        const heading = (await access.page.locator('.content-header-title').first().textContent({ timeout: 5000 }).catch(() => ''))?.trim();
        opened.push(`${path} (HTTP ${response?.status()}, page "${heading}")`);
      }
    }
    test.info().annotations.push({ type: 'actual', description: `Opened without permission: ${opened.join(', ') || 'none'}` });
    expect(opened, 'These pages opened for a user without permission').toEqual([]);
    await context.close();
  });

  test('QA user changes their password; new password works and old one is refused', async ({ browser, baseURL }) => {
    const first = await loginAsQaUser(browser, baseURL!);
    await first.access.changePassword(qaUser.password, newPassword);
    await expect(first.page.locator('.alert')).toContainText(['password updated successfully']);
    await first.context.close();

    const withNew = await loginAsQaUser(browser, baseURL!, newPassword);
    await expect(withNew.page, 'New password should log in').toHaveURL(/\/home/);
    await withNew.context.close();

    const withOld = await loginAsQaUser(browser, baseURL!, qaUser.password);
    await expect(withOld.page, 'Old password should be refused').toHaveURL(/\/login/);
    await expect(withOld.loginPage.errorAlert).toContainText('These credentials do not match our records.');
    await withOld.context.close();
  });

  // Last step, also after failures: delete the QA user, then the role
  test('Clean up: delete the QA-AUTO user and role', async ({ page }) => {
    const access = new UserAccessPage(page);
    await access.searchUser(qaUser.username);
    if (await access.row(qaUser.username).count()) await access.deleteRow(qaUser.username);
    await access.searchUser(qaUser.username);
    await expect(access.row(qaUser.username), 'QA user should be gone').toHaveCount(0);

    await access.open(UserAccessPage.rolesPath);
    await access.showAllRows();
    if (await access.row(roleName).count()) await access.deleteRow(roleName);
    await access.open(UserAccessPage.rolesPath);
    await access.showAllRows();
    await expect(access.row(roleName), 'QA role should be gone').toHaveCount(0);
  });
});
