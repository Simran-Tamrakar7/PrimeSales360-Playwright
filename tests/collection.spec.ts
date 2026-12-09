// Collection Management module tests (logged in)
import { test } from '../fixtures/testFixtures';
import { CollectionPage } from '../PageObjects/CollectionPage';
import { verifyMenuLinkHasUrl } from '../utils/commonFunctions';

const { moduleName } = CollectionPage;

test.describe(`${moduleName} module`, () => {
  // Menu items must link to a page
  for (const menu of CollectionPage.menuWithoutUrl) {
    test(`${menu.join(' > ')} menu item links to a page`, async ({ page }) => {
      await verifyMenuLinkHasUrl(new CollectionPage(page), moduleName, menu);
    });
  }
});
