// Field Sales > Setup > Merge Outlet ("Merge Duplicate Outlets")
import { Locator, Page } from '@playwright/test';
import { UsabilityPage } from './UsabilityPage';

// (UsabilityPage collects console errors and failed requests)
export class MergeOutletsPage extends UsabilityPage {
  static readonly path = '/all/outlet/merge';
  static readonly menuName = 'Merge Outlet';

  readonly mergeFor: Locator;
  readonly duration: Locator;
  readonly state: Locator;
  readonly dateFrom: Locator;
  readonly groups: Locator;
  readonly groupCheckboxes: Locator;
  readonly selectAll: Locator;
  readonly mergeButton: Locator;

  constructor(page: Page) {
    super(page);
    this.mergeFor = page.locator('select[name="merge_for"]');
    this.duration = page.locator('#DurationLST');
    this.state = page.locator('#STATELST');
    this.dateFrom = page.locator('#from-english-date');
    this.groups = page.locator('tr.row1');
    this.groupCheckboxes = page.locator('.merge-checkbox');
    this.selectAll = page.locator('.selectAllOutlets');
    this.mergeButton = page.getByRole('button', { name: 'Merge Selected Duplicates' });
  }

  async openWith(query: Record<string, string> = {}) {
    return this.page.goto(`${MergeOutletsPage.path}?${new URLSearchParams(query)}`, { waitUntil: 'load' });
  }

  // Each duplicate group: its key, the number in the Count column and the outlets really listed
  async groupList() {
    return this.groups.evaluateAll(rows => rows.map(row => ({
      key: (row as HTMLTableRowElement).cells[1].innerText.trim(),
      count: Number(row.querySelector('.dup-count-badge')?.textContent),
      outlets: row.querySelectorAll('.nested-dup-table tbody tr').length,
    })));
  }
}
