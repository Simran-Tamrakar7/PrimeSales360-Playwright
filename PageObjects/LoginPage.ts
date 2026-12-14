// Login page locators and actions
import { Page, Locator, expect } from '@playwright/test';

export class LoginPage {
  readonly page: Page;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly signInButton: Locator;
  readonly rememberMeCheckbox: Locator;
  readonly welcomeHeading: Locator;
  readonly errorAlert: Locator;

  constructor(page: Page) {
    this.page = page;

    // Page locators
    this.usernameInput = page.getByLabel('User Name');
    this.passwordInput = page.getByLabel('Password', { exact: true });
    this.signInButton = page.getByRole('button', { name: 'Sign in' });
    this.rememberMeCheckbox = page.getByLabel('Remember Me');
    this.welcomeHeading = page.getByRole('heading', { name: /Welcome to PrimeSales360/ });
    // Top error box (field messages also use role=alert)
    this.errorAlert = page.getByRole('alert').filter({ hasText: 'Error!' });
  }

  // Open login page
  async goto() {
    await this.page.goto('/login');
  }

  // Fill credentials and submit
  async login(username: string, password: string) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.signInButton.click();
  }

  // Log in only when the browser is not logged in yet.
  // (With a saved session, /login sends the user straight to the dashboard, so there is no form to fill.)
  async loginIfNeeded(username: string, password: string) {
    await this.goto();
    if (!/\/login/.test(this.page.url())) return;
    await this.login(username, password);
    await expect(this.page, 'Login should redirect away from /login').not.toHaveURL(/\/login/);
  }

  // Login and make sure we left the login page
  async loginAsValidUser(username: string, password: string) {
    await this.goto();
    await this.login(username, password);
    await expect(this.page, 'Login should redirect away from /login').not.toHaveURL(/\/login/);
  }
}
