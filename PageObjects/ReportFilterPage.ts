// Duration filter used on report pages (read-only: filters only change what is shown)
import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export type FilterReport = {
  name: string;
  path: string;
  durations: string[]; // Duration options to try, e.g. 'Today', 'This Fiscal Year'
};

export class ReportFilterPage extends BasePage {
  // Light report pages only: the heavy ones (stock, visit) slow the shared UAT server down
  static readonly reports: FilterReport[] = [
    { name: 'User Leaves', path: '/user/leaves', durations: ['Today', 'This Fiscal Year'] },
    { name: 'Approval List', path: '/all/approvals', durations: ['Today', 'This Fiscal Year'] },
    // This Fiscal Year took over 45s here on 2026-12-10, so only Today is tried
    { name: 'EOD Report', path: '/employee/eod/report', durations: ['Today'] },
  ];

  // Value of each Duration option in the <select name="month">
  static readonly durationValues: Record<string, string> = { 'Today': '1', 'This Fiscal Year': '9' };

  readonly filterForm: Locator;
  readonly durationSelect: Locator;
  readonly durationBox: Locator;
  readonly filterButton: Locator;
  readonly serverError: Locator;

  constructor(page: Page) {
    super(page);
    this.filterForm = page.locator('form').filter({ has: page.locator('[name="month"]') }).first();
    this.durationSelect = this.filterForm.locator('select[name="month"]');
    // select2 draws its own box next to the hidden <select>
    this.durationBox = this.filterForm.locator('[name="month"] + .select2-container .select2-selection');
    this.filterButton = this.filterForm.getByRole('button', { name: 'Filter' });
    this.serverError = page.getByText(/Whoops|Server Error|SQLSTATE/);
  }

  // Open the filter card if it is closed
  async openFilters() {
    if (!(await this.filterButton.isVisible())) {
      const target = await this.filterForm.evaluate(f => '#' + f.closest('.collapse')?.id);
      await this.page.locator(`[data-target="${target}"]`).click();
      await this.filterButton.waitFor({ state: 'visible' });
    }
  }

  // Pick a Duration option the way a user does, then press Filter and wait for the new page
  async filterByDuration(option: string) {
    await this.openFilters();
    await this.durationBox.click();
    await this.page.locator('.select2-results').getByRole('option', { name: option, exact: true }).click();
    const started = Date.now();
    await Promise.all([this.page.waitForEvent('load', { timeout: 60000 }), this.filterButton.click()]);
    return Date.now() - started;
  }

  // The query string after filtering
  params() {
    return new URL(this.page.url()).searchParams;
  }
}
