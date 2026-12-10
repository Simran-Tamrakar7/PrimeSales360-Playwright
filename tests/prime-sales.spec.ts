// Primes Sales Management module tests (logged in)
import { test } from '../fixtures/testFixtures';
import { PrimeSalesPage } from '../PageObjects/PrimeSalesPage';
import { verifyPageOpens, verifyMenuNavigation, listTableTests } from '../utils/commonFunctions';

const { moduleName, subPages, listTables } = PrimeSalesPage;

test.describe(`${moduleName} module`, () => {
  // Every page opens by URL
  for (const subPage of subPages) {
    test(`${subPage.menu.join(' > ')} page opens`, async ({ page }) => {
      await verifyPageOpens(new PrimeSalesPage(page), subPage);
    });
  }

  // Sidebar navigation works
  test(`Sidebar menu opens ${subPages[0].menu.join(' > ')}`, async ({ page }) => {
    await verifyMenuNavigation(new PrimeSalesPage(page), moduleName, subPages[0]);
  });

  // Search, page size, pagination and sorting on list pages (read-only)
  for (const list of listTables) {
    listTableTests(list, page => new PrimeSalesPage(page));
  }
});
