// Field Sales Management module tests (logged in)
import { test } from '../fixtures/testFixtures';
import { FieldSalesPage } from '../PageObjects/FieldSalesPage';
import { verifyPageOpens, verifyMenuNavigation, setupListCrudTests } from '../utils/commonFunctions';

const { moduleName, subPages, setupLists } = FieldSalesPage;

test.describe(`${moduleName} module`, () => {
  // Every page opens by URL
  for (const subPage of subPages) {
    test(`${subPage.menu.join(' > ')} page opens`, async ({ page }) => {
      await verifyPageOpens(new FieldSalesPage(page), subPage);
    });
  }

  // Sidebar navigation works
  test(`Sidebar menu opens ${subPages[0].menu.join(' > ')}`, async ({ page }) => {
    await verifyMenuNavigation(new FieldSalesPage(page), moduleName, subPages[0]);
  });

  // Add / edit / delete on setup lists
  for (const list of setupLists) {
    setupListCrudTests(list, page => new FieldSalesPage(page));
  }
});
