// TADA Dashboard (/tada/compiled-report) and the TADA Monthly Report it links to
import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from '../../PageObjects/BasePage';

export type DayCounts = { present: number; eligible: number };
export type PersonRow = DayCounts & { id: string; monthlyReport: string };
export type LogDay = { day: number; status: string; approved: boolean };

// Values of the Range filter
export const range = { fullMonth: '1', first20Days: '2', custom: '4' };

export class TadaDashboardPage extends BasePage {
  readonly people: Locator;
  readonly headers: Locator;
  readonly loadStatus: Locator;
  readonly totalPresent: Locator;
  readonly totalEligible: Locator;

  constructor(page: Page) {
    super(page);
    this.people = page.locator('#crTableBody tr[data-person-id]');
    this.headers = page.locator('#compiledTable thead tr').first().locator('th');
    this.loadStatus = page.locator('#crMetaStatus');
    this.totalPresent = page.locator('#ft-da-days');
    this.totalEligible = page.locator('#ft-dae-days');
  }

  // Lock All / Unlock All must never reach the server; loading a person's row is a POST that only reads
  async blockSaves() {
    return this.stopSaves(/^\/tada\/compiled-report\/user-data$/);
  }

  // Open the dashboard with filters. With filters in the URL it loads every person by itself, two at a time.
  async openFiltered(filters: Record<string, string>) {
    const response = await this.open(`/tada/compiled-report?${new URLSearchParams(filters)}`);
    expect(response?.status(), 'TADA Dashboard answers').toBe(200);
    await expect(this.page, 'Still logged in').toHaveURL(/compiled-report/);
    await expect(this.loadStatus).toHaveText('Complete', { timeout: 150000 });
  }

  // Present (DA) and eligible (DAE) days of every person on the page
  async readPeople(): Promise<PersonRow[]> {
    return this.people.evaluateAll(rows => rows.map(row => {
      const cells = (row as HTMLTableRowElement).cells;
      return {
        id: (row as HTMLElement).dataset.personId ?? '',
        monthlyReport: row.querySelector('a')?.href ?? '',
        // "—" becomes NaN, so a missing number fails the test instead of counting as 0
        present: Number(cells[3].innerText.trim() || NaN),
        eligible: Number(cells[4].innerText.trim() || NaN),
      };
    }));
  }

  // Day counts in the summary table of a person's Monthly Report
  async monthlyCounts(url: string): Promise<DayCounts> {
    await this.open(url);
    const table = this.page.locator('table').filter({ hasText: /DA Eligible Days/i });
    const [headers, ...rows] = await table.locator('tr').evaluateAll(trs =>
      trs.map(tr => [...(tr as HTMLTableRowElement).cells].map(cell => (cell.textContent ?? '').trim().replace(/\s+/g, ' ').toLowerCase())));
    const value = (header: string) => Number(rows[0]?.[headers.indexOf(header)] || NaN);
    return { present: value('present days'), eligible: value('da eligible days') };
  }

  // Daily Attendance Log of the Monthly Report that is open now
  async dailyLog(): Promise<LogDay[]> {
    const table = this.page.locator('table').filter({ hasText: /Trip Ref/i });
    return table.locator('tr').evaluateAll(trs => trs
      .map(tr => [...(tr as HTMLTableRowElement).cells])
      .filter(cells => /^\d{4}-\d{1,2}-\d{1,2}$/.test(cells[1]?.textContent?.trim() ?? ''))
      .map(cells => ({
        day: Number(cells[1].textContent!.trim().split('-')[2]),
        status: cells[4].textContent!.trim(),
        approved: cells[cells.length - 1].querySelector('[title="Approved"]') !== null,
      })));
  }
}
