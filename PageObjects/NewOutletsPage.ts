// Field Sales > Setup > New Outlets ("New Outlet Verification")
import { expect, Locator, Page } from '@playwright/test';
import { UsabilityPage } from './UsabilityPage';

// (UsabilityPage collects console errors and failed requests)
export class NewOutletsPage extends UsabilityPage {
  static readonly path = '/new/outlet/lists';
  static readonly menuName = 'New Outlets';

  readonly rows: Locator;
  readonly summary: Locator;
  readonly search: Locator;
  readonly duration: Locator;
  readonly state: Locator;
  readonly dateFrom: Locator;
  readonly userFilter: Locator;
  readonly addButton: Locator;
  readonly form: Locator;
  readonly formPopup: Locator;
  readonly detailsPopup: Locator;
  readonly panel: Locator;
  readonly candidates: Locator;
  readonly mergeButton: Locator;
  readonly verifyAsNewButton: Locator;

  constructor(page: Page) {
    super(page);
    this.rows = page.locator('tr.row1');
    this.summary = page.getByText(/Showing \d+–\d+ of \d+ outlets/);
    this.search = page.getByPlaceholder('Search by outlet name');
    this.duration = page.locator('#DurationLST');
    this.state = page.locator('#STATELST');
    this.dateFrom = page.locator('#from-english-date');
    this.userFilter = page.locator('#selUser + .select2');
    this.addButton = page.getByRole('button', { name: 'Add New Outlet' });
    this.form = page.locator('form.route-name');
    this.formPopup = page.locator('#modals-route-name');
    this.detailsPopup = page.locator('#shop-details');
    this.panel = page.locator('#similarity-panel');
    this.candidates = page.locator('.candidate-card');
    this.mergeButton = page.locator('#btn-do-merge');
    this.verifyAsNewButton = page.locator('#btn-verify-from-drawer');
  }

  async openWith(query: Record<string, string> = {}) {
    return this.page.goto(`${NewOutletsPage.path}?${new URLSearchParams(query)}`, { waitUntil: 'load' });
  }

  // Total number of outlets in "Showing 1–10 of 213 outlets"
  async total() {
    return Number((await this.summary.innerText()).match(/of (\d+)/)![1]);
  }

  // The saved record behind each row (the page keeps it on the Edit button)
  async records(): Promise<Record<string, any>[]> {
    return this.page.locator('.edit-shop').evaluateAll(links => links.map(a => JSON.parse(a.getAttribute('data-values')!)));
  }

  // Field of the Add / Edit form
  input(name: string) {
    return this.form.locator(`[name="${name}"]`);
  }

  async openAdd() {
    await this.addButton.click();
    await this.input('outletname').waitFor();
  }

  // Fill the Add form with QA-AUTO values and submit it. Returns the message shown.
  async create(name: string, values: Record<string, string> = {}) {
    await this.openWith();
    await this.openAdd();
    await this.input('province_id').selectOption('3', { force: true }); // fills district and municipality
    await expect(this.input('municipality_id').locator('option').first()).toBeAttached();
    await this.input('district_id').selectOption('35', { force: true }); // not the first one, so a change shows
    const all: Record<string, string> = {
      outletname: name, billing_name: 'QA-AUTO Billing', ward_number: '1', city: 'QA-AUTO City', tole: 'QA-AUTO Tole',
      address: 'QA-AUTO Address', ownername: 'QA-AUTO Owner',
      contactnumber: '0099' + String(Math.floor(Math.random() * 1e6)).padStart(6, '0'), // not a real mobile number
      ...values,
    };
    for (const [field, value] of Object.entries(all)) await this.input(field).fill(value);
    return this.save();
  }

  // Submit the Add / Edit form and return the message on the reloaded page
  async save() {
    const loaded = this.page.waitForEvent('load', { timeout: 60000 });
    await this.form.getByRole('button', { name: 'Submit' }).click();
    await loaded;
    return (await this.messageAlert.first().innerText()).replace(/\s+/g, ' ');
  }

  // Outlets whose name starts with a text. `all` = every outlet, `new` = only the unverified ones.
  async find(name: string, list: 'all' | 'new' = 'all') {
    const path = list === 'all' ? '/define/shop/name' : NewOutletsPage.path;
    await this.page.goto(`${path}?${new URLSearchParams({ search: name })}`, { waitUntil: 'load' });
    return (await this.records()).filter(r => String(r.outletname).startsWith(name));
  }

  // Click a row's Verify or Delete, answer Yes, and return the server's answer
  async confirmRow(button: '.verify-shop' | '.delete-shop', id: number) {
    await this.page.locator(`${button}[data-id="${id}"]`).click();
    const answer = this.page.waitForResponse(r => r.request().method() === 'POST' && /shop\/(name|verify)$/.test(r.url()), { timeout: 60000 });
    await this.confirmPopup.locator('.swal2-confirm').click();
    return (await answer).json();
  }

  // "Analyze & Merge" side panel of a row, ready with its result
  async openPanel(row = 0) {
    await this.rows.nth(row).locator('.btn-analyze').click();
    await this.panel.locator('#sp-source-card').waitFor({ timeout: 30000 });
  }

  // Can the user really click this button, or does something lie on top of it?
  async isOnTop(button: Locator) {
    return button.evaluate(el => {
      const box = el.getBoundingClientRect();
      const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      return !!top && el.contains(top);
    });
  }
}
