// Shared locators and actions used by every module page
import { Page, Locator, expect } from '@playwright/test';

// One page inside a module (menu path, URL and the title shown on the page)
export type SubPage = {
  menu: string[];
  path: string;
  title: string;
};

// A list page used for search / page size / pagination tests (read-only).
// searchColumn = table column whose first-row text is used as the search term (0 = "#").
// type: 'client' = DataTables (search box + Next/Previous), 'server' = search form + ?page=N links
export type ListTable = {
  name: string;
  path: string;
  type: 'client' | 'server';
  searchColumn: number;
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
  serverSearch?: boolean;           // list is paged by the server: find records with its search box
  richText?: Record<string, string>; // rich-text editor fields (e.g. FAQ answer): name -> value
  lifecycleBlocked?: string;        // reason create/edit/delete cannot run (e.g. delete is broken, so records could not be removed)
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
  readonly validationMessage: Locator;
  readonly tableRows: Locator;
  readonly noMatchingRecords: Locator;
  readonly nextPageButton: Locator;
  readonly previousPageButton: Locator;
  readonly sortableHeaders: Locator;
  readonly serverSearch: Locator;
  readonly serverRows: Locator;
  readonly serverPagination: Locator;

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
    // Any visible validation / error text (page alert or message under a field)
    this.validationMessage = page.locator('.alert, .invalid-feedback, .text-danger, label.error, span.error')
      .filter({ visible: true }).filter({ hasText: /[A-Za-z]{3,}/ });

    // DataTables controls
    this.tableSearch = page.locator('.dataTables_filter input');
    this.pageSizeSelect = page.locator('.dataTables_length select');
    this.tableInfo = page.locator('.dataTables_info');
    this.tableRows = page.locator('.dataTables_wrapper table tbody tr');
    this.noMatchingRecords = page.locator('td.dataTables_empty');
    this.nextPageButton = page.locator('.dataTables_paginate .next');
    this.previousPageButton = page.locator('.dataTables_paginate .previous');
    // This app turns sorting off with the "sorting_disabled" class on each header
    this.sortableHeaders = page.locator('.dataTables_wrapper thead th:not(.sorting_disabled)');

    // Server-side lists: search form (GET ?search=) and Laravel page links (?page=N)
    this.serverSearch = page.locator('.app-content input[name="search"]');
    // (skips the "No data available in table" row some of these lists show)
    this.serverRows = page.locator('.app-content table > tbody > tr:not(:has(td.dataTables_empty))');
    this.serverPagination = page.locator('.app-content .pagination');
  }

  // Wait until the DataTables list has finished drawing
  async waitForTable() {
    await this.page.waitForLoadState('load');
    await this.tableInfo.waitFor();
  }

  // One cell (column index) in a row. Some lists put the "#" number in a <th>, so both are counted.
  cell(row: Locator, column: number) {
    return row.locator(':scope > td, :scope > th').nth(column);
  }

  // Text of one cell in a row
  async cellText(row: Locator, column: number) {
    return (await this.cell(row, column).innerText()).trim();
  }

  // Link to a page number in the server-side pagination
  serverPageLink(pageNumber: number) {
    return this.serverPagination.getByRole('link', { name: String(pageNumber), exact: true });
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
    // Wait until the popup has slid in, so checks inside it see its fields
    await this.openModal.waitFor();
  }

  // Fill popup fields: text, textarea and select
  async fillForm(values: Record<string, string>) {
    for (const [name, value] of Object.entries(values)) {
      const field = this.field(name);
      const tag = await field.evaluate(el => el.tagName);
      // force: some lists are select2 boxes that hide the real <select>
      if (tag === 'SELECT') await field.selectOption(value, { force: true });
      else await field.fill(value);
    }
  }

  // Type into a rich-text editor (CKEditor 5 or 4) inside the open popup
  async fillRichText(value: string) {
    const editor5 = this.openModal.locator('.ck-editor__editable');
    if (await editor5.count()) {
      await editor5.first().fill(value);
    } else {
      await this.openModal.frameLocator('iframe.cke_wysiwyg_frame').locator('body').fill(value);
    }
  }

  // Submit the popup form, wait for the reloaded page, and return the server response.
  // (Waiting for the new page matters: otherwise the next step can act on the old page.)
  // Most forms post the whole page; a few (e.g. FAQ edit) send the data in the background instead.
  async submitForm() {
    const pageLoaded = this.page.waitForEvent('load', { timeout: 30000 }).catch(() => undefined);
    const [response] = await Promise.all([
      // any page load (also a GET: a form with method="put" is sent as GET by browsers),
      // or a background save request
      this.page.waitForResponse(res => res.request().resourceType() === 'document'
        || (res.request().method() !== 'GET' && ['xhr', 'fetch'].includes(res.request().resourceType()))),
      this.submitButton.click(),
    ]);
    if (response.request().resourceType() === 'document') await pageLoaded;
    return response;
  }

  // Show all rows of a DataTables list (largest "Show entries" option)
  async showAllRows() {
    await this.page.waitForLoadState('load');
    // The table script adds the "Show entries" box after load; lists without it have nothing to do
    // (first table only: some pages, like User Roles, have two)
    const pageSize = this.pageSizeSelect.first();
    const hasPageSize = await pageSize.waitFor({ timeout: 10000 }).then(() => true, () => false);
    if (!hasPageSize) return;

    const options = await pageSize.locator('option').evaluateAll(opts => opts.map(o => (o as HTMLOptionElement).value));
    const largest = options[options.length - 1];
    // Retry until the table really shows the larger page (first change can be lost while the table starts)
    await expect(async () => {
      await pageSize.selectOption(largest);
      await expect(this.tableInfo.first()).not.toHaveText(/ to 10 of (1[1-9]|[2-9]\d|\d{3,})/, { timeout: 1000 });
    }).toPass({ timeout: 15000 });
  }

  // Open a setup list showing the records that contain a text:
  // server-paged lists use their search box, DataTables lists show all rows
  async showRecords(list: SetupList, text: string) {
    if (list.serverSearch) {
      await this.page.goto(`${list.path}?search=${encodeURIComponent(text)}`, { waitUntil: 'load' });
    } else {
      await this.open(list.path);
      await this.showAllRows();
    }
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

  // Find a page with the "Search menu..." box and open it
  async openFromMenuSearch(name: string) {
    await this.page.goto('/home', { waitUntil: 'load' });
    await this.page.locator('#menu-search').pressSequentially(name);
    await this.sidebar.getByRole('link', { name, exact: true }).filter({ visible: true }).click({ timeout: 30000 });
    await this.page.waitForLoadState('load');
  }

  // Safety net for pages with real records: requests that save data never reach the server.
  // Lookups (POST requests that only read) must be named in `lookups`. Returns the stopped requests.
  // `allow` may let single saves through, for tests that only touch their own QA-AUTO records.
  async stopSaves(lookups: RegExp, allow: (path: string, body: string) => boolean = () => false) {
    const stopped: { url: string; body: string }[] = [];
    await this.page.route('**/*', route => {
      const request = route.request();
      const path = new URL(request.url()).pathname;
      if (request.method() === 'GET' || lookups.test(path)) return route.fallback();
      const body = request.postDataBuffer()?.toString('utf8') ?? '';
      if (allow(path, body)) return route.fallback();
      stopped.push({ url: path, body });
      return route.fulfill({ status: 204 }); // "no content": the browser stays on the page
    });
    return stopped;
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
