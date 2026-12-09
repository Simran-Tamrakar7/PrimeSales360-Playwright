// Login module tests (start logged out)
import { test, expect, loggedOut } from '../fixtures/testFixtures';
import { credentials, invalidCredentials, loginMessages } from '../utils/testData';

test.use(loggedOut);

test.describe('Login', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('Login page loads with all fields', async ({ loginPage }) => {
    await expect(loginPage.welcomeHeading).toBeVisible();
    await expect(loginPage.usernameInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.rememberMeCheckbox).toBeVisible();
    await expect(loginPage.signInButton).toBeEnabled();
  });

  test('Valid user can log in and reach dashboard', async ({ page, loginPage, dashboardPage }) => {
    await loginPage.login(credentials.username, credentials.password);
    await expect(page).toHaveURL(/\/home/);
    await expect(dashboardPage.welcomeHeading).toBeVisible();
  });

  test('Wrong credentials show error message', async ({ page, loginPage }) => {
    await loginPage.login(invalidCredentials.username, invalidCredentials.password);
    await expect(page).toHaveURL(/\/login/);
    await expect(loginPage.errorAlert).toContainText(loginMessages.wrongCredentials);
  });

  test('Correct username with wrong password shows error message', async ({ page, loginPage }) => {
    await loginPage.login(credentials.username, invalidCredentials.password);
    await expect(page).toHaveURL(/\/login/);
    await expect(loginPage.errorAlert).toContainText(loginMessages.wrongCredentials);
  });

  test('Empty username and password show validation messages', async ({ page, loginPage }) => {
    await loginPage.login('', '');
    await expect(page).toHaveURL(/\/login/);
    await expect(loginPage.errorAlert).toContainText(loginMessages.emptyUsername);
    await expect(loginPage.errorAlert).toContainText(loginMessages.emptyPassword);
  });

  test('Empty password shows validation message', async ({ page, loginPage }) => {
    await loginPage.login(invalidCredentials.username, '');
    await expect(page).toHaveURL(/\/login/);
    await expect(loginPage.errorAlert).toContainText(loginMessages.emptyPassword);
  });

  test('Protected page redirects to login when logged out', async ({ page }) => {
    await page.goto('/home');
    await expect(page).toHaveURL(/\/login/);
  });
});
