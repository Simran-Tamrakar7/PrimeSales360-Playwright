// Stores module tests (logged in)
import { test } from '../fixtures/testFixtures';
import { StoresPage } from '../PageObjects/StoresPage';
import { verifyPageOpens, verifyMenuNavigation } from '../utils/commonFunctions';

const { moduleName, subPages } = StoresPage;

test.describe(`${moduleName} module`, () => {
  // Every page opens by URL
  for (const subPage of subPages) {
    test(`${subPage.menu.join(' > ')} page opens`, async ({ page }) => {
      await verifyPageOpens(new StoresPage(page), subPage);
    });
  }

  // Sidebar navigation works
  test(`Sidebar menu opens ${subPages[0].menu.join(' > ')}`, async ({ page }) => {
    await verifyMenuNavigation(new StoresPage(page), moduleName, subPages[0]);
  });
});
