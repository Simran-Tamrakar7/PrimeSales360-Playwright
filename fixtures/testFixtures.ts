// Custom fixtures shared by all tests
import { test as base, expect } from '@playwright/test';
import { LoginPage } from '../PageObjects/LoginPage';
import { DashboardPage } from '../PageObjects/DashboardPage';
import { credentials } from '../utils/testData';

type Fixtures = {
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
};

// Protected tests normally start logged in (session saved by tests/auth.setup.ts).
// The loginPage fixture also logs in when that session is missing, and skips it when already logged in.
export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use, testInfo) => {
    const loginPage = new LoginPage(page);

    // Login tests must start logged out
    if (!testInfo.file.endsWith('login.spec.ts')) {
      await loginPage.loginIfNeeded(credentials.username, credentials.password);
    }

    await use(loginPage);
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
});

// Use in tests that must start logged out
export const loggedOut = { storageState: { cookies: [], origins: [] } };

export { expect };
