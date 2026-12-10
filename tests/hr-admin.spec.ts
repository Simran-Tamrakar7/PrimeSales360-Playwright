// HR & Admin module tests (logged in)
import { test } from '../fixtures/testFixtures';
import { HrAdminPage } from '../PageObjects/HrAdminPage';
import { verifyPageOpens, verifyMenuNavigation, setupListCrudTests, listTableTests } from '../utils/commonFunctions';

const { moduleName, subPages, blocked, setupLists, listTables } = HrAdminPage;

test.describe(`${moduleName} module`, () => {
  // Every page opens by URL
  for (const subPage of subPages) {
    test(`${subPage.menu.join(' > ')} page opens`, async ({ page }) => {
      const reason = blocked[subPage.path];
      if (reason) test.info().annotations.push({ type: 'blocked', description: reason });
      test.skip(!!reason, reason);

      await verifyPageOpens(new HrAdminPage(page), subPage);
    });
  }

  // Sidebar navigation works
  test(`Sidebar menu opens ${subPages[0].menu.join(' > ')}`, async ({ page }) => {
    await verifyMenuNavigation(new HrAdminPage(page), moduleName, subPages[0]);
  });

  // Add / edit / delete on setup lists
  for (const list of setupLists) {
    setupListCrudTests(list, page => new HrAdminPage(page));
  }

  // Search, page size, pagination and sorting on list pages (read-only)
  for (const list of listTables) {
    listTableTests(list, page => new HrAdminPage(page));
  }
});
