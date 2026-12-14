// Dashboard module tests (logged in)
import { test, expect, loggedOut } from '../fixtures/testFixtures';
import { credentials } from '../utils/testData';

test.describe('Dashboard', () => {
  test.beforeEach(async ({ dashboardPage }) => {
    await dashboardPage.goto();
  });

  test('Dashboard shows welcome message and sidebar', async ({ page, dashboardPage }) => {
    await expect(page).toHaveURL(/\/home/);
    await expect(dashboardPage.welcomeHeading).toBeVisible();
    await expect(dashboardPage.sidebarMenu).toBeVisible();
  });

  test('Dashboard shows all widgets', async ({ dashboardPage }) => {
    for (const title of dashboardPage.widgetTitles) {
      await expect(dashboardPage.widget(title), `Widget "${title}" should be visible`).toBeVisible();
    }
  });
});

test.describe('Logout', () => {
  // Own login so logout does not end the shared session
  test.use(loggedOut);

  test('User can log out', async ({ page, loginPage, dashboardPage }) => {
    // The loginPage fixture has usually logged in already; this only logs in if it has not
    await loginPage.loginIfNeeded(credentials.username, credentials.password);
    await dashboardPage.logout();
    await expect(page).toHaveURL(/\/login/);

    // Protected page should redirect back to login
    await dashboardPage.goto();
    await expect(page).toHaveURL(/\/login/);
  });
});
