// Shared locators and actions used by every module page
import { Page, Locator } from '@playwright/test';

// One page inside a module (menu path, URL and the title shown on the page)
export type SubPage = {
  menu: string[];
  path: string;
  title: string;
};

export class BasePage {
  readonly page: Page;
  readonly sidebar: Locator;
  readonly serverError: Locator;

  constructor(page: Page) {
    this.page = page;

    // Common locators
    this.sidebar = page.locator('#main-menu-navigation');
    this.serverError = page.getByText(/Whoops|Server Error|SQLSTATE|Page Not Found/i);
  }

  // Open a page by URL (do not wait for maps/charts to finish)
  async open(path: string) {
    return this.page.goto(path, { waitUntil: 'domcontentloaded' });
  }

  // Breadcrumb or heading that shows the page title
  pageTitle(title: string) {
    return this.page
      .locator('.breadcrumb, h1, h2, h3, h4, h5, .card-title')
      .filter({ hasText: title })
      .filter({ visible: true })
      .first();
  }

  // Sidebar menu item, e.g. ['Reports', 'Graph & Map', 'Attendance']
  menuItem(menuPath: string[]) {
    // Top level items are direct children of the menu, sub items sit in a nested <ul>
    let item = this.sidebar.locator(`xpath=./li[a[normalize-space()="${menuPath[0]}"]]`);
    for (const name of menuPath.slice(1)) {
      item = item.locator(`xpath=./ul/li[a[normalize-space()="${name}"]]`);
    }
    return item.locator(':scope > a');
  }

  // Click through the sidebar menu to open a page
  async openFromMenu(menuPath: string[]) {
    // Menu toggles only work after page scripts finish loading
    await this.page.waitForLoadState('load');
    for (let i = 1; i <= menuPath.length; i++) {
      const link = this.menuItem(menuPath.slice(0, i));
      const isLeaf = i === menuPath.length;

      // Skip groups that are already open, clicking would close them
      const groupClass = (await link.locator('xpath=..').getAttribute('class')) ?? '';
      if (isLeaf) {
        // Leaf click starts a page load, which can be slower than actionTimeout
        await link.click({ timeout: 30000 });
      } else if (!groupClass.includes('open')) {
        await link.click();
      }
    }
  }
}
