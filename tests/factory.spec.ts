// Factory module tests (logged in)
import { test } from '../fixtures/testFixtures';
import { FactoryPage } from '../PageObjects/FactoryPage';
import { verifyPageOpens, verifyMenuNavigation, verifyMenuLinkHasUrl, listTableTests } from '../utils/commonFunctions';

const { moduleName, subPages, listTables } = FactoryPage;

test.describe(`${moduleName} module`, () => {
  // Every page opens by URL
  for (const subPage of subPages) {
    test(`${subPage.menu.join(' > ')} page opens`, async ({ page }) => {
      await verifyPageOpens(new FactoryPage(page), subPage);
    });
  }

  // Sidebar navigation works
  test(`Sidebar menu opens ${subPages[0].menu.join(' > ')}`, async ({ page }) => {
    await verifyMenuNavigation(new FactoryPage(page), moduleName, subPages[0]);
  });

  // Menu items must link to a page
  for (const menu of FactoryPage.menuWithoutUrl) {
    test(`${menu.join(' > ')} menu item links to a page`, async ({ page }) => {
      await verifyMenuLinkHasUrl(new FactoryPage(page), moduleName, menu);
    });
  }

  // Search, page size, pagination and sorting on list pages (read-only)
  for (const list of listTables) {
    listTableTests(list, page => new FactoryPage(page));
  }
});
