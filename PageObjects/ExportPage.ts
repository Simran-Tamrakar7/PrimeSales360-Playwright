// Table export buttons (DataTables "Export" menu: Print, Csv, Excel, Pdf, copy)
import { Download, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export type ExportList = { name: string; path: string; button: string };

export class ExportPage extends BasePage {
  // Light pages only. These exports are built in the browser from the table, so they add no server load.
  static readonly lists: ExportList[] = [
    { name: 'Bank Names', path: '/define/bank/names', button: 'Export' },
    { name: 'User Leaves', path: '/user/leaves', button: 'Export Current Page' },
    { name: 'EOD Report', path: '/employee/eod/report', button: 'Export' },
  ];

  // First bytes each file type must start with
  static readonly formats = [
    { option: 'Csv', extension: '.csv' },
    { option: 'Excel', extension: '.xlsx', magic: 'PK' },   // xlsx is a zip file
    { option: 'Pdf', extension: '.pdf', magic: '%PDF' },
  ];

  readonly exportMenu: Locator;

  constructor(page: Page) {
    super(page);
    this.exportMenu = page.locator('.dt-button-collection');
  }

  // Open the Export menu, pick a format and wait for the file
  async download(button: string, option: string): Promise<Download> {
    const exportButton = this.page.locator('.app-content .dt-buttons').getByRole('button', { name: button, exact: true }).first();
    await exportButton.waitFor({ state: 'visible', timeout: 30000 });
    await exportButton.click();
    const [download] = await Promise.all([
      this.page.waitForEvent('download', { timeout: 30000 }),
      this.exportMenu.getByRole('button', { name: option, exact: true }).click(),
    ]);
    return download;
  }

  // Header texts of the visible table, to compare with the CSV
  async headers() {
    const texts = await this.page.locator('.app-content table').first().locator('thead th').allInnerTexts();
    return texts.map(t => t.trim()).filter(t => t && t !== '#' && !/^action$/i.test(t));
  }
}
