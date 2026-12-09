// Store Management module tests (logged in)
import { test } from '../fixtures/testFixtures';
import { StoreManagementPage } from '../PageObjects/StoreManagementPage';
import { verifyPageOpens, verifyMenuNavigation, verifyMenuLinkHasUrl } from '../utils/commonFunctions';

const { moduleName, subPages } = StoreManagementPage;

test.describe(`${moduleName} module`, () => {
  // Every page opens by URL
  for (const subPage of subPages) {
    test(`${subPage.menu.join(' > ')} page opens`, async ({ page }) => {
      await verifyPageOpens(new StoreManagementPage(page), subPage);
    });
  }

  // Sidebar navigation works
  test(`Sidebar menu opens ${subPages[0].menu.join(' > ')}`, async ({ page }) => {
    await verifyMenuNavigation(new StoreManagementPage(page), moduleName, subPages[0]);
  });

  // Menu items must link to a page
  for (const menu of StoreManagementPage.menuWithoutUrl) {
    test(`${menu.join(' > ')} menu item links to a page`, async ({ page }) => {
      await verifyMenuLinkHasUrl(new StoreManagementPage(page), moduleName, menu);
    });
  }
});
