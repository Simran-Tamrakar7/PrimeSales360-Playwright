// Reads any page of the app the same way: its filters, tables, search boxes and buttons (used by the application-wide audit)
import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export type Field = { name: string; nth: number; type: string; label: string; value: string; options: { value: string; text: string }[] };
export type Table = { headers: string[]; rows: string[][]; total: number; pages: number; emptyText: string };

export class AppAuditPage extends BasePage {
  // Requests that only read, although some are sent as POST
  static readonly lookups = /\/(custom\/user\/(search|find)|city\/user\/search|get\/shop\/details|outlet\/similar|custom\/address\/search|get\/mnu\/vdc)$/;
  // Ticks in a filter form that start a download: tested with the downloads, not as filters
  static readonly downloadTicks = /excel_download|file_download|file_type|download_chunk|export_pdf|export_excel|export_parameters/;

  readonly filterForm: Locator;
  readonly problems: string[] = [];   // console errors, script errors and failed requests since the last clear

  constructor(page: Page) {
    super(page);
    // The page's own filter: a form that reads (GET), is not in a popup, and has more than a search box
    this.filterForm = page.locator('.app-content form:not(.modal form)').filter({ has: page.locator('select, input:not([type=hidden]):not([name=search])') })
      .filter({ has: page.locator('button, input[type=submit]') }).and(page.locator('form:not([method=post i])')).first();
    page.on('pageerror', e => this.problems.push(`script error: ${e.message.slice(0, 160)}`));
    page.on('response', r => { if (r.status() >= 400) this.problems.push(`HTTP ${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`); });
  }

  // After a request without an answer: wait until UAT answers again, so the audit does not pile more work on a struggling server
  async waitForServer(minutes = 5) {
    for (const end = Date.now() + minutes * 60000; Date.now() < end; await this.page.waitForTimeout(30000)) {
      const ok = await this.page.request.get('/login', { timeout: 20000 }).then(r => r.ok(), () => false);
      if (ok) return;
    }
    throw new Error('UAT_DOWN: the server does not answer any more');
  }

  // Open a page and give its scripts time to draw the tables
  async visit(path: string) {
    const started = Date.now();
    const response = await this.page.goto(path, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await this.settle();
    if ([502, 503, 504].includes(response?.status() ?? 0)) throw new Error(`UAT_DOWN: HTTP ${response!.status()}`);
    // An expired session answers with the login form, which has no filters or downloads and would look like a pass
    if (new URL(this.page.url()).pathname === '/login') throw new Error('The session has expired: the login page opened instead');
    return { status: response?.status() ?? 0, ms: Date.now() - started };
  }

  async settle() {
    await this.page.waitForLoadState('load', { timeout: 60000 }).catch(() => undefined);
    await this.page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => undefined);
  }

  async errorText() {
    const error = this.serverError.filter({ visible: true }).first();
    return (await error.count()) ? (await error.innerText()).replace(/\s+/g, ' ').slice(0, 160) : '';
  }

  // Every field a user can set in the filter form
  async fields(): Promise<Field[]> {
    if (!(await this.filterForm.count())) return [];
    return this.filterForm.evaluate((form: HTMLFormElement) => {
      const seen: Record<string, number> = {};
      return ([...form.elements] as HTMLInputElement[]).filter(e => e.name && /INPUT|SELECT|TEXTAREA/.test(e.tagName) && !['hidden', 'submit', 'button'].includes(e.type)).map(e => {
        const nth = seen[e.name] = (seen[e.name] ?? -1) + 1, select = e as unknown as HTMLSelectElement;
        const box = e.closest('.form-group, [class*=col-], .mb-1');
        return { name: e.name, nth, type: e.tagName === 'SELECT' ? (select.multiple ? 'multi' : 'select') : e.type, label: (box?.querySelector('label')?.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40),
          value: ['checkbox', 'radio'].includes(e.type) ? String(e.checked) : select.multiple ? [...select.selectedOptions].map(o => o.value).join('|') : e.value,
          options: e.tagName === 'SELECT' ? [...select.options].map(o => ({ value: o.value, text: o.text.trim().replace(/\s+/g, ' ') })) : [] };
      });
    });
  }

  // Set a field like its select2 box / tick box does, so the page's own scripts react
  async set(name: string, nth: number, value: string) {
    await this.filterForm.evaluate((form: HTMLFormElement, a) => {
      const e = ([...form.elements] as HTMLInputElement[]).filter(x => x.name === a.name && x.type !== 'hidden')[a.nth], $ = (window as any).jQuery;
      if (['checkbox', 'radio'].includes(e.type)) { if (String(e.checked) !== a.value) e.click(); return; }
      if (e.tagName === 'SELECT' && (e as any).multiple) [...(e as unknown as HTMLSelectElement).options].forEach(o => { o.selected = a.value !== '' && a.value.split('|').includes(o.value); });
      else e.value = a.value;
      if ($) $(e).trigger('change'); else e.dispatchEvent(new Event('change', { bubbles: true }));
    }, { name, nth, value });
  }

  // Type a Nepali date; the page turns it into the hidden English date
  async setDate(box: Locator, value: string) {
    await box.evaluate((e: HTMLInputElement) => { for (let p: HTMLElement | null = e; p; p = p.parentElement) if (p.classList.contains('collapse')) p.classList.add('show'); });
    await box.fill(value, { force: true });
    await box.press('Tab');
  }

  // Press Filter. Most pages load again with the filter in the address; map pages fetch in the background
  async apply() {
    const started = Date.now();
    const loads = this.page.waitForRequest(r => r.isNavigationRequest() && r.frame() === this.page.mainFrame(), { timeout: 4000 }).then(r => r, () => null);
    // Listen before the click: the old page still shows while the new one is on its way
    const shown = this.page.waitForEvent('domcontentloaded', { timeout: 90000 }).then(() => true, () => false);
    const button = this.filterForm.locator('button[type=submit], button:not([type]), input[type=submit]').filter({ hasNotText: /excel|export|download/i }).first();
    await ((await button.count()) ? button : this.filterForm.locator('button').first()).evaluate((b: HTMLElement) => b.click());
    const request = await loads;
    if (request && !(await shown)) throw new Error('No answer within 90 seconds');
    const response = await request?.response();
    await this.settle();
    return { status: response?.status() ?? 0, navigated: !!response, ms: Date.now() - started };
  }

  // The page's main table: the visible one with most columns, with all rows the browser holds
  // alone: only the first table, for the search box and page size that belong to it
  async table(alone = false): Promise<Table | null> {
    return this.page.evaluate(alone => {
      const $ = (window as any).jQuery, text = (e: Element | null) => ((e as HTMLElement)?.innerText || e?.textContent || '').trim().replace(/\s+/g, ' ');
      const all = [...document.querySelectorAll<HTMLTableElement>('.app-content table')].filter(t => !t.closest('.modal') && !t.parentElement!.closest('table') && t.getClientRects().length && t.tHead);
      const width = (t: HTMLTableElement) => Math.max(...[...t.tHead!.rows].map(r => r.cells.length), 0);
      const t = all.sort((a, b) => width(b) - width(a))[0];
      if (!t) {   // some pages replace an empty table with a "No ... found" box
        const box = [...document.querySelectorAll('.app-content h4, .app-content h5, .app-content p, .app-content td')].map(text).find(x => /^no .{0,40}(found|available|records?)/i.test(x));
        return box ? { headers: [], rows: [], total: 0, pages: 1, emptyText: box } : null;
      }
      const dt = $?.fn?.dataTable?.isDataTable(t) ? $(t).DataTable() : null;
      const headers = dt ? dt.columns().header().toArray().map(text) : [...([...t.tHead!.rows].sort((a, b) => b.cells.length - a.cells.length)[0]?.cells ?? [])].map(text);
      // Some pages split one list over several tables (e.g. open and closed tickets): read them together
      const parts = alone ? [t] : all.filter(x => x === t || (width(x) === width(t) && text(x.tHead) === text(t.tHead)) || (width(x) === width(t) && text(x.tHead).toLowerCase() === text(t.tHead).toLowerCase()));
      const nodes: HTMLTableRowElement[] = parts.flatMap(x => ($?.fn?.dataTable?.isDataTable(x) ? $(x).DataTable().rows({ search: 'applied' }).nodes().toArray() : [...x.tBodies].flatMap(b => [...b.rows])));
      const real = nodes.filter(r => r && r.cells.length > 1 && !r.classList.contains('child') && !r.querySelector('.dataTables_empty')
        && !(r.cells.length > 5 && [...r.cells].slice(0, 4).every(c => !c.textContent!.trim())));   // a second heading line inside the list
      const links = [...document.querySelectorAll('.app-content .pagination a[href*="page="]')].map(a => Number(new URL((a as HTMLAnchorElement).href).searchParams.get('page')) || 1);
      return { headers, rows: real.slice(0, 1500).map(r => [...r.cells].map(c => { const s = c.querySelector('select'); return s ? s.selectedOptions[0]?.text ?? '' : text(c).slice(0, 3000); })), total: real.length, pages: Math.max(1, ...links),
        emptyText: real.length ? '' : text(t.tBodies[0] ?? null).slice(0, 100) };
    }, alone);
  }

  // Address parameters of the current page
  param(name: string) {
    return new URL(this.page.url()).searchParams.getAll(name);
  }

  // Clear / Reset next to the Filter button
  get clearButton() {
    return this.filterForm.locator('a, button').filter({ hasText: /^\s*(clear|reset|reload)/i }).first();
  }
}
