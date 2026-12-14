// Quick login check: only logs in with the .env credentials (all other login cases are in login.spec.ts)
// The file name ends with "login.spec.ts", so the loginPage fixture does not log in by itself first.
import { test, expect, loggedOut } from '../fixtures/testFixtures';
import { credentials } from '../utils/testData';

test.use(loggedOut);

test('Log in with valid credentials', async ({ page, loginPage, dashboardPage }) => {
  await loginPage.goto();
  await loginPage.login(credentials.username, credentials.password);

  await expect(page, 'Should open the dashboard after login').toHaveURL(/\/home/);
  await expect(dashboardPage.welcomeHeading, 'Dashboard welcome message should show').toBeVisible();
});
