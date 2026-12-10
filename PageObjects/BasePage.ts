// Shared locators and actions used by every module page
import { Page, Locator, expect } from '@playwright/test';

// One page inside a module (menu path, URL and the title shown on the page)
export type SubPage = {
  menu: string[];
  path: string;
  title: string;
};

// A setup list page with an "Add New" popup form (used for CRUD tests)
export type SetupList = {
  name: string;                     // page name for test titles
  path: string;                     // page URL
  nameField: string;                // field holding the record name (shown in the table)
  fields: Record<string, string>;   // other fields to fill: name -> value
  editField: string;                // field changed in the edit test
  requiredMessages: string[];       // messages shown when the form is submitted empty
  createdMessage?: string;          // success text, only where it was seen in the app
  updatedMessage?: string;
  deletedMessage?: string;
};

export class BasePage {
  readonly page: Page;
  readonly sidebar: Locator;
  readonly serverError: Locator;
  readonly addNewButton: Locator;
  readonly openModal: Locator;
  readonly submitButton: Locator;
  readonly resetButton: Locator;
  readonly closeModalButton: Locator;
  readonly messageAlert: Locator;
  readonly tableSearch: Locator;
  readonly pageSizeSelect: Locator;
  readonly tableInfo: Locator;
  readonly confirmPopup: Locator;

  constructor(page: Page) {
    this.page = page;

    // Common locators
    this.sidebar = page.locator('#main-menu-navigation');
    this.serverError = page.getByText(/Whoops|Server Error|SQLSTATE|Page Not Found/i);

    // Popup form (fields have no linked labels in this app, so fields are found by name)
    this.addNewButton = page.locator('.app-content').getByRole('button', { name: 'Add New' });
    this.openModal = page.locator('.modal.show');
    this.submitButton = this.openModal.getByRole('button', { name: 'Submit' });
    this.resetButton = this.openModal.getByRole('button', { name: 'Reset' });
    this.closeModalButton = this.openModal.locator('[data-dismiss="modal"], [data-bs-dismiss="modal"]').first();

    // Messages: page alert after a save, SweetAlert popup for delete
    // (success box has no role="alert", so the .alert class is used)
    this.messageAlert = page.locator('.alert').filter({ hasText: /Success!|Error!/ });
    this.confirmPopup = page.locator('.swal2-popup');

    // DataTables controls
    this.tableSearch = page.locator('.dataTables_filter input');
    this.pageSizeSelect = page.locator('.dataTables_length select');
    this.tableInfo = page.locator('.dataTables_info');
  }

  // Form field inside the open popup
  field(name: string) {
    return this.openModal.locator(`[name="${name}"]`);
  }

  // Table row containing a text
  row(text: string) {
    return this.page.locator('table tbody tr').filter({ hasText: text });
  }

  // Open the Add New popup
  async openAddForm() {
    // Buttons only work after page scripts finish loading
    await this.page.waitForLoadState('load');
    await this.addNewButton.click();
  }

  // Fill popup fields: text, textarea and select
  async fillForm(values: Record<string, string>) {
    for (const [name, value] of Object.entries(values)) {
      const field = this.field(name);
      const tag = await field.evaluate(el => el.tagName);
      if (tag === 'SELECT') await field.selectOption(value);
      else await field.fill(value);
    }
  }

  // Submit the popup form, wait for the reloaded page, and return the server response.
  // (Waiting for the new page matters: otherwise the next step can act on the old page.)
  async submitForm() {
    const [response] = await Promise.all([
      this.page.waitForResponse(res => res.request().method() === 'POST' && res.request().resourceType() === 'document'),
      this.page.waitForEvent('load'),
      this.submitButton.click(),
    ]);
    return response;
  }

  // Show all rows of a DataTables list (largest "Show entries" option)
  async showAllRows() {
    await this.page.waitForLoadState('load');
    // The table script adds the "Show entries" box after load; lists without it have nothing to do
    const hasPageSize = await this.pageSizeSelect.waitFor({ timeout: 10000 }).then(() => true, () => false);
    if (!hasPageSize) return;

    const options = await this.pageSizeSelect.locator('option').evaluateAll(opts => opts.map(o => (o as HTMLOptionElement).value));
    const largest = options[options.length - 1];
    // Retry until the table really shows the larger page (first change can be lost while the table starts)
    await expect(async () => {
      await this.pageSizeSelect.selectOption(largest);
      await expect(this.tableInfo).not.toHaveText(/ to 10 of (1[1-9]|[2-9]\d|\d{3,})/, { timeout: 1000 });
    }).toPass({ timeout: 15000 });
  }

  // Click Edit or Delete in a record's row (some pages use links, some buttons)
  async rowAction(text: string, action: 'Edit' | 'Delete') {
    await this.row(text).locator('a, button').filter({ hasText: action }).first().click();
  }

  // Confirm the "Are you sure?" popup
  async confirmDelete() {
    await this.confirmPopup.getByRole('button', { name: 'Yes, delete it!' }).click();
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
