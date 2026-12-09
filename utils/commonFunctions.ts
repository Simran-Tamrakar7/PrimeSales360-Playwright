// Reusable checks shared by all module tests
import { expect } from '@playwright/test';
import { BasePage, SubPage } from '../PageObjects/BasePage';

// Open a page by URL and verify it loaded correctly
export async function verifyPageOpens(modulePage: BasePage, subPage: SubPage) {
  const response = await modulePage.open(subPage.path);

  expect(response?.status(), `"${subPage.menu.join(' > ')}" should not return an error status`).toBeLessThan(400);
  await expect(modulePage.page, 'Should stay on the page and not redirect to login').toHaveURL(new RegExp(`${subPage.path}$`));
  await expect(modulePage.pageTitle(subPage.title), `Page title "${subPage.title}" should be visible`).toBeVisible();
  await expect(modulePage.serverError, 'Page should not show a server error').toHaveCount(0);
}

// Click through the sidebar menu and verify the right page opens
export async function verifyMenuNavigation(modulePage: BasePage, moduleName: string, subPage: SubPage) {
  await modulePage.page.goto('/home');
  await modulePage.openFromMenu([moduleName, ...subPage.menu]);

  await expect(modulePage.page).toHaveURL(new RegExp(`${subPage.path}$`));
  await expect(modulePage.pageTitle(subPage.title)).toBeVisible();
}

// Menu items without a URL do nothing when clicked
export async function verifyMenuLinkHasUrl(modulePage: BasePage, moduleName: string, menu: string[]) {
  await modulePage.page.goto('/home');
  const link = modulePage.menuItem([moduleName, ...menu]);

  await expect(link, `"${[moduleName, ...menu].join(' > ')}" menu item should exist`).toHaveCount(1);
  await expect(link, `"${[moduleName, ...menu].join(' > ')}" menu item should link to a page`).toHaveAttribute('href', /\S+/);
}
