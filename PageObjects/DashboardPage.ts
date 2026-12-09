// Dashboard (home) page locators and actions
import { Page, Locator } from '@playwright/test';

export class DashboardPage {
  readonly page: Page;
  readonly welcomeHeading: Locator;
  readonly userMenu: Locator;
  readonly profileLink: Locator;
  readonly logoutLink: Locator;
  readonly sidebarMenu: Locator;

  // Dashboard widgets shown to super admin ("Order Report" card is hidden in the app)
  readonly widgetTitles = [
    'Attendance',
    'Recent users (Sales 360)',
    'Recent users (SalesMania)',
    'Device Categorization',
    "Today's Company Wise Attendance Summary",
  ];

  constructor(page: Page) {
    this.page = page;

    // Page locators
    this.welcomeHeading = page.getByRole('heading', { name: /Welcome super admin/i });
    this.userMenu = page.locator('#dropdown-user');
    this.profileLink = page.getByRole('link', { name: 'Profile' });
    this.logoutLink = page.getByRole('link', { name: 'Logout' });
    this.sidebarMenu = page.locator('#main-menu-navigation');
  }

  // Open dashboard
  async goto() {
    await this.page.goto('/home');
  }

  // Widget heading by title
  widget(title: string) {
    return this.page.getByRole('heading', { name: title, exact: true });
  }

  // Logout from user dropdown
  async logout() {
    // Dropdown only works after page scripts finish loading
    await this.page.waitForLoadState('load');
    await this.userMenu.click();
    await this.logoutLink.click();
  }
}
