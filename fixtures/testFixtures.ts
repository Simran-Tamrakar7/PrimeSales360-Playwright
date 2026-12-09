// Custom fixtures shared by all tests
import { test as base, expect } from '@playwright/test';
import { LoginPage } from '../PageObjects/LoginPage';
import { DashboardPage } from '../PageObjects/DashboardPage';

type Fixtures = {
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
};

// Tests run already logged in (session saved by tests/auth.setup.ts)
export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
});

// Use in tests that must start logged out
export const loggedOut = { storageState: { cookies: [], origins: [] } };

export { expect };
