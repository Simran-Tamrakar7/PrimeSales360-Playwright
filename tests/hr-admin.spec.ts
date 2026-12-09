// HR & Admin module tests (logged in)
import { test } from '../fixtures/testFixtures';
import { HrAdminPage } from '../PageObjects/HrAdminPage';
import { verifyPageOpens, verifyMenuNavigation } from '../utils/commonFunctions';

const { moduleName, subPages } = HrAdminPage;

test.describe(`${moduleName} module`, () => {
  // Every page opens by URL
  for (const subPage of subPages) {
    test(`${subPage.menu.join(' > ')} page opens`, async ({ page }) => {
      await verifyPageOpens(new HrAdminPage(page), subPage);
    });
  }

  // Sidebar navigation works
  test(`Sidebar menu opens ${subPages[0].menu.join(' > ')}`, async ({ page }) => {
    await verifyMenuNavigation(new HrAdminPage(page), moduleName, subPages[0]);
  });
});
