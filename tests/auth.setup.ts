// Logs in once and saves the session for all protected tests
import { test as setup } from '@playwright/test';
import { LoginPage } from '../PageObjects/LoginPage';
import { credentials, authFile } from '../utils/testData';

setup('Log in as super admin', async ({ page }) => {
  if (!credentials.username || !credentials.password) {
    throw new Error('APP_USERNAME and APP_PASSWORD must be set in .env');
  }

  await new LoginPage(page).loginAsValidUser(credentials.username, credentials.password);
  await page.context().storageState({ path: authFile });
});
