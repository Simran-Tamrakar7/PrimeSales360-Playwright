// Reports module tests (logged in)
import { test } from '../fixtures/testFixtures';
import { ReportsPage } from '../PageObjects/ReportsPage';
import { verifyPageOpens, verifyMenuNavigation } from '../utils/commonFunctions';

const { moduleName, subPages } = ReportsPage;

test.describe(`${moduleName} module`, () => {
  // Every page opens by URL
  for (const subPage of subPages) {
    test(`${subPage.menu.join(' > ')} page opens`, async ({ page }) => {
      await verifyPageOpens(new ReportsPage(page), subPage);
    });
  }

  // Sidebar navigation works
  test(`Sidebar menu opens ${subPages[0].menu.join(' > ')}`, async ({ page }) => {
    await verifyMenuNavigation(new ReportsPage(page), moduleName, subPages[0]);
  });
});
