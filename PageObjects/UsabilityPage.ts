// Usability checks on a page: console errors, broken images, failed requests, load time, mobile layout
import { Page, Response } from '@playwright/test';
import { BasePage } from './BasePage';

export class UsabilityPage extends BasePage {
  // A spread of light pages from each area (heavy reports are left out to protect the shared UAT server)
  static readonly pages = [
    { name: 'Dashboard', path: '/home' },
    { name: 'Bank Names', path: '/define/bank/names' },
    { name: 'FAQs', path: '/faqs' },
    { name: 'Company Branches', path: '/company/branches' },
    { name: 'User Leaves', path: '/user/leaves' },
    { name: 'Approval List', path: '/all/approvals' },
    { name: 'EOD Report', path: '/employee/eod/report' },
    { name: 'Give Away', path: '/give-away' },
    { name: 'Outlet Groups', path: '/outlet-category-groups' },
    { name: 'Distributor Names', path: '/distributor/names' },
    { name: 'Excise Rate', path: '/excise/rate/setup' },
    { name: 'Profile', path: '/user/info' },
  ];

  readonly consoleErrors: string[] = [];
  readonly failedRequests: string[] = [];

  constructor(page: Page) {
    super(page);
    // Collect problems while the page loads
    page.on('console', msg => { if (msg.type() === 'error') this.consoleErrors.push(msg.text().slice(0, 200)); });
    page.on('pageerror', err => this.consoleErrors.push('Script error: ' + err.message.slice(0, 200)));
    page.on('response', (res: Response) => {
      if (res.status() >= 400) this.failedRequests.push(`${res.status()} ${res.url()}`);
    });
  }

  // Open the page and return how long it took to fully load (ms)
  async openAndTime(path: string) {
    const started = Date.now();
    await this.page.goto(path, { waitUntil: 'load', timeout: 60000 });
    return Date.now() - started;
  }

  // Images that failed to load (src set, but no picture)
  async brokenImages() {
    return this.page.locator('img').evaluateAll(imgs => (imgs as HTMLImageElement[])
      .filter(img => img.getAttribute('src') && img.complete && img.naturalWidth === 0)
      .map(img => img.getAttribute('src') ?? ''));
  }

  // How far the page is wider than the screen (0 = no sideways scrolling)
  async horizontalOverflow() {
    return this.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  }
}
