// Detailed Attendance Reports page (/attendance/detailed-reports): "Employee Summary" and "Employee Detail" tabs.
// The page loads its data from two JSON calls (/summary and /detail) and builds the tables in the browser.
import fs from 'fs';
import ExcelJS from 'exceljs';
import { Download, Locator, Page, Response, expect } from '@playwright/test';
import { BasePage } from './BasePage';

// One summary row as the /summary call returns it
export type SummaryRow = {
  user_id: number; employee: string; company: string; branch: string; working_days: number; present: number;
  incomplete_punch: number; absent: number; leave: number; off_day_worked: number; attendance_rate: number;
  late_days: number; total_late_min: number; avg_login: string; avg_logout: string; avg_hours_day: number;
  total_hours: number; overtime_hrs: number; early_outs: number; in_area_punches: number; out_area_punches: number;
  data_flags: number; profile: string;
};
export type PeriodMeta = { from: string; to: string; period_label: string; nepali_period_label: string; working_days: number; company: string; filter_area: string };
export type SummaryData = { data: SummaryRow[]; period_meta: PeriodMeta };
export type LogRow = Record<string, string | number>;
export type DetailData = {
  user: { id: number; name: string; company: string; branch: string };
  period_meta: PeriodMeta;
  kpis: Record<string, string | number>;
  charts: { hours_per_day: { date: string; hours: number }[]; login_logout_times: { date: string; login_hour: number | null; logout_hour: number | null }[] };
  daily_log: LogRow[];
};

// One piece of text in a PDF, in points from the top-left corner of its page
export type PdfText = { page: number; text: string; x: number; y: number; width: number; size: number; font: string };
export type PdfFile = { width: number; height: number; pages: number; items: PdfText[] };
export type Picture = { width: number; height: number; channels: number; data: Uint8Array | Uint8ClampedArray };
type Box = { left: number; top: number; right: number; bottom: number };
// What the "Download Image" / "Download PDF" capture draws, in CSS pixels from the capture's top-left corner
export type Capture = {
  width: number; height: number; tableRight: number; tableWidth: number;
  headers: (Box & { text: string })[]; rows: (Box & { text: string; overflow: boolean })[][];
  kpis: Record<string, Box & { text: string }>;
  charts: Record<'hours' | 'loginLogout', { width: number; box: Box; points: Box[]; ticks: Box[]; labels: (Box & { text: string })[] }>;
};

export class DetailedAttendancePage extends BasePage {
  static readonly path = '/attendance/detailed-reports';

  // The 21 summary columns, in screen order
  static readonly summaryColumns = [
    'Employee', 'Company', 'Working Days', 'Present', 'Incomplete Punch', 'Absent', 'Leave', 'Off-Day Worked',
    'Attendance Rate', 'Late Days', 'Total Late (min)', 'Avg Login', 'Avg Logout', 'Avg Hours / Day', 'Total Hours',
    'Overtime Hrs', 'Early-Outs', 'In Area', 'Out Area', 'Data Flags', 'Profile',
  ];
  // The 16 daily log columns
  static readonly detailColumns = [
    'Date', 'Nepali Date', 'Day', 'Status', 'Login', 'Login Radius', 'Logout', 'Logout Radius', 'Hours Worked',
    'Late (min)', 'Early-Out (min)', 'OT Hrs', 'Flag', 'Remark', 'Leave Type', 'Leave Status',
  ];
  static readonly months = ['Baisakh', 'Jestha', 'Ashar', 'Shrawan', 'Bhadra', 'Ashoj', 'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra'];

  // Filter card
  readonly filterHeader: Locator;
  readonly filterBody: Locator;
  readonly userSelect: Locator;
  readonly yearSelect: Locator;
  readonly monthSelect: Locator;
  readonly fiscalYearSelect: Locator;
  readonly companySelect: Locator;
  readonly totalDays: Locator;
  readonly filterButton: Locator;
  readonly clearLink: Locator;
  readonly exportToExcelButton: Locator;
  readonly officeAreaSelect: Locator;
  readonly radiusAreaSelect: Locator;
  readonly applyRadiusButton: Locator;

  // Tabs
  readonly summaryTab: Locator;
  readonly detailTab: Locator;
  readonly summaryPane: Locator;
  readonly detailPane: Locator;

  // Employee Summary tab
  readonly radiusBadge: Locator;
  readonly summaryMeta: Locator;
  readonly summaryLoading: Locator;
  readonly summaryWrapper: Locator;
  readonly summaryHeaders: Locator;
  readonly summaryRows: Locator;
  readonly employeeLinks: Locator;
  readonly entriesSelect: Locator;
  readonly searchBox: Locator;
  readonly summaryInfo: Locator;
  readonly pagination: Locator;
  readonly nextButton: Locator;
  readonly previousButton: Locator;
  readonly emptyRow: Locator;
  readonly copyMessage: Locator;

  // Employee Detail tab
  readonly detailName: Locator;
  readonly detailMeta: Locator;
  readonly detailInArea: Locator;
  readonly detailOutArea: Locator;
  readonly detailLoading: Locator;
  readonly detailContent: Locator;
  readonly downloadImageButton: Locator;
  readonly downloadPdfButton: Locator;
  readonly backButton: Locator;
  readonly hoursChart: Locator;
  readonly loginLogoutChart: Locator;
  readonly detailWrapper: Locator;
  readonly detailHeaders: Locator;
  readonly detailRows: Locator;
  readonly detailSearch: Locator;
  readonly toast: Locator;

  constructor(page: Page) {
    super(page);
    this.filterHeader = page.locator('#headingCollapseTimes');
    this.filterBody = page.locator('#collapsetimes');
    // select2 dropdowns: the visible box sits right after the hidden <select>
    this.userSelect = page.locator('#AllUsers + .select2');
    this.yearSelect = page.locator('#nepali-years + .select2');
    this.monthSelect = page.locator('#nepali-months + .select2');
    this.companySelect = page.locator('select[name="company_name"] + .select2');
    this.fiscalYearSelect = page.locator('select[name="fiscal_year"]');
    this.totalDays = page.locator('input.total_days');
    this.filterButton = this.filterBody.getByRole('button', { name: 'Filter', exact: true });
    this.clearLink = this.filterBody.getByRole('link', { name: 'Clear', exact: true });
    this.exportToExcelButton = this.filterBody.getByRole('button', { name: 'Export to Excel' });
    this.officeAreaSelect = page.locator('#filter-office-area');
    this.radiusAreaSelect = page.locator('#filter-radius-area');
    this.applyRadiusButton = page.locator('#apply-radius-filter');

    this.summaryTab = page.locator('#tab-summary-link');
    this.detailTab = page.locator('#tab-detail-link');
    this.summaryPane = page.locator('#pane-summary');
    this.detailPane = page.locator('#pane-detail');

    this.radiusBadge = page.locator('#summary-radius-badge');
    this.summaryMeta = page.locator('#summary-meta-text');
    this.summaryLoading = page.locator('#summary-loading');
    this.summaryWrapper = page.locator('#summary-table_wrapper');
    this.summaryHeaders = page.locator('#summary-table thead th');
    this.summaryRows = page.locator('#summary-table tbody tr');
    this.employeeLinks = page.locator('#summary-table tbody .emp-link');
    this.entriesSelect = page.locator('select[name="summary-table_length"]');
    this.searchBox = page.locator('#summary-table_filter input');
    this.summaryInfo = page.locator('#summary-table_info');
    this.pagination = page.locator('#summary-table_paginate');
    this.nextButton = page.locator('#summary-table_next');
    this.previousButton = page.locator('#summary-table_previous');
    this.emptyRow = page.locator('#summary-table td.dataTables_empty');
    this.copyMessage = page.locator('.dt-button-info');

    this.detailName = page.locator('#detail-emp-name');
    this.detailMeta = page.locator('#detail-meta-text');
    this.detailInArea = page.locator('#detail-in-area');
    this.detailOutArea = page.locator('#detail-out-area');
    this.detailLoading = page.locator('#detail-loading');
    this.detailContent = page.locator('#detail-content');
    this.downloadImageButton = page.locator('#btn-download-detail-img');
    this.downloadPdfButton = page.locator('#btn-download-detail-pdf');
    this.backButton = page.locator('#btn-back-summary');
    this.hoursChart = page.locator('#chart-hours-per-day');
    this.loginLogoutChart = page.locator('#chart-login-logout');
    this.detailWrapper = page.locator('#detail-table_wrapper');
    this.detailHeaders = page.locator('#detail-table thead th');
    this.detailRows = page.locator('#detail-table tbody tr');
    this.detailSearch = page.locator('#detail-table_filter input');
    this.toast = page.locator('#toast-container .toast');
  }

  // ---------- loading ----------

  private waitForCall(name: 'summary' | 'detail') {
    return this.page.waitForResponse(r => r.url().includes(`/attendance/detailed-reports/${name}`), { timeout: 60000 });
  }

  // Read a JSON reply; null when the server failed
  private async json<T>(response: Response): Promise<T | null> {
    return response.ok() ? (await response.json()) as T : null;
  }

  // Open the page (with URL filters) and wait for the summary call. Returns its JSON (null on a server error).
  async openPage(params: Record<string, string | number> = {}) {
    const query = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();
    const [response] = await Promise.all([
      this.waitForCall('summary'),
      this.page.goto(DetailedAttendancePage.path + (query ? `?${query}` : ''), { waitUntil: 'domcontentloaded' }),
    ]);
    const data = await this.json<SummaryData>(response);
    await expect(this.summaryLoading).toBeHidden({ timeout: 30000 });
    return { response, data };
  }

  // Open a whole BS month the way the Filter form sends it (with the right number of days)
  async openMonth(year: number, month: number, extra: Record<string, string | number> = {}) {
    await this.openPage();
    const days = await this.daysInMonth(year, month);
    return this.openPage({ year, month, total_days: days, ...extra });
  }

  // ---------- filter card ----------

  async expandFilters() {
    if (!(await this.filterBody.isVisible())) await this.filterHeader.click();
    await expect(this.filterBody).toBeVisible();
    await expect(this.filterButton).toBeVisible();
  }

  async collapseFilters() {
    if (await this.filterBody.isVisible()) await this.filterHeader.click();
    await expect(this.filterBody).toBeHidden();
  }

  // Pick an option in a select2 box (type to search when it has a search field)
  async pickSelect2(box: Locator, option: string, typeText?: string) {
    await box.click();
    if (typeText) await this.page.locator('.select2-container--open .select2-search__field').fill(typeText);
    await this.page.locator('.select2-container--open .select2-results__option').filter({ hasText: option }).first().click();
  }

  async chooseMonth(year: number, month: number) {
    await this.pickSelect2(this.yearSelect, String(year));
    await this.pickSelect2(this.monthSelect, DetailedAttendancePage.months[month - 1]);
  }

  async chooseCompany(company: string) {
    await this.pickSelect2(this.companySelect, company);
  }

  async chooseUser(name: string) {
    await this.pickSelect2(this.userSelect, name, name);
  }

  // Press Filter (full page load) and wait for the new summary
  async applyFilters() {
    const [response] = await Promise.all([this.waitForCall('summary'), this.filterButton.click()]);
    await expect(this.summaryLoading).toBeHidden({ timeout: 30000 });
    return { response, data: await this.json<SummaryData>(response) };
  }

  // Radius / office filter (no page reload, only the summary call again)
  async applyRadius(office: string, area: '' | 'in_area' | 'out_area') {
    await this.officeAreaSelect.selectOption(office);
    await this.radiusAreaSelect.selectOption(area);
    const [response] = await Promise.all([this.waitForCall('summary'), this.applyRadiusButton.click()]);
    await expect(this.summaryLoading).toBeHidden({ timeout: 30000 });
    return { response, data: await this.json<SummaryData>(response) };
  }

  params() {
    return new URL(this.page.url()).searchParams;
  }

  // ---------- summary table ----------

  async showEntries(value: '25' | '50' | '100' | '-1') {
    await this.entriesSelect.selectOption(value);
  }

  async search(text: string) {
    await this.searchBox.fill(text);
  }

  // Texts of one column on the current table page (0-based column number)
  async columnTexts(column: number) {
    return (await this.summaryRows.locator(`td:nth-child(${column + 1})`).allInnerTexts()).map(t => t.trim());
  }

  headerCell(name: string) {
    return this.summaryHeaders.filter({ hasText: new RegExp(`^${name.replace(/[()/]/g, '\\$&')}$`) });
  }

  // Every summary row as shown on screen (all table pages, current order)
  async allSummaryRows(): Promise<string[][]> {
    await this.summaryTab.click();
    await this.showEntries('-1');
    const rows = await this.summaryRows.evaluateAll(trs => trs.map(tr => [...tr.querySelectorAll('td')].map(td => (td.textContent ?? '').trim())));
    await this.showEntries('50');
    return rows.filter(r => r.length > 1);
  }

  // Values and texts of a filter dropdown (without its "Select ..." line)
  async filterOptions(name: 'company_name' | 'fiscal_year' | 'year') {
    const all = await this.page.locator(`select[name="${name}"] option`).evaluateAll(o => o.map(x => ({ value: (x as HTMLOptionElement).value, text: (x.textContent ?? '').trim() })));
    return all.filter(o => o.value && !/select/i.test(o.text));
  }

  // "Showing 1 to 50 of 359 entries" -> { from, to, total }
  async infoNumbers() {
    const m = (await this.summaryInfo.innerText()).match(/Showing (\d+) to (\d+) of ([\d,]+) entries/);
    return m ? { from: +m[1], to: +m[2], total: +m[3].replace(/,/g, '') } : { from: 0, to: 0, total: 0 };
  }

  // ---------- employee detail ----------

  async openEmployee(name: string) {
    await this.summaryTab.click();
    await this.search(name);
    const link = this.employeeLinks.filter({ hasText: new RegExp(`^${name}$`) }).first();
    const [response] = await Promise.all([this.waitForCall('detail'), link.click()]);
    const data = await this.json<DetailData>(response);
    if (data) await expect(this.detailContent).toBeVisible({ timeout: 30000 });
    return { response, data };
  }

  // Same as openEmployee, but by id: exact also for names with brackets or double spaces
  async openEmployeeById(id: number, name: string) {
    await this.summaryTab.click();
    await this.search(name.replace(/\s+/g, ' '));
    const [response] = await Promise.all([this.waitForCall('detail'), this.summaryPane.locator(`.emp-link[data-user-id="${id}"]`).click()]);
    const data = await this.json<DetailData>(response);
    if (data) await expect(this.detailContent).toBeVisible({ timeout: 30000 });
    return { response, data };
  }

  // KPI value by its element id (kpi-present, kpi-rate, ...)
  kpi(id: string) {
    return this.page.locator(`#kpi-${id}`);
  }

  // All daily log rows as arrays of cell texts
  async detailLog() {
    return this.detailRows.evaluateAll(rows => rows.map(r => [...r.querySelectorAll('td')].map(td => (td.textContent ?? '').trim())));
  }

  // ---------- dates (uses the Nepali date library the page itself loads) ----------

  async daysInMonth(year: number, month: number): Promise<number> {
    return this.page.evaluate(([y, m]) => (window as any).NepaliFunctions.BS.GetDaysInMonth(y, m), [year, month]);
  }

  async currentBsMonth(): Promise<{ year: number; month: number; day: number }> {
    return this.page.evaluate(() => {
      const bs = (window as any).NepaliFunctions.BS;
      return { year: bs.GetCurrentYear(), month: bs.GetCurrentMonth(), day: bs.GetCurrentDay() };
    });
  }

  // AD "2026-10-18" -> BS "2083-07-01"
  async adToBs(ad: string): Promise<string> {
    return this.page.evaluate(d => {
      const [y, m, day] = d.split('-').map(Number);
      const bs = (window as any).NepaliFunctions.AD2BS({ year: y, month: m, day });
      return `${bs.year}-${String(bs.month).padStart(2, '0')}-${String(bs.day).padStart(2, '0')}`;
    }, ad);
  }

  // ---------- downloads ----------

  // DataTables buttons (Excel, PDF, CSV) of the summary or detail table
  async downloadTable(table: 'summary' | 'detail', button: 'Excel' | 'PDF' | 'CSV'): Promise<Download> {
    const wrapper = table === 'summary' ? this.summaryWrapper : this.detailWrapper;
    const [download] = await Promise.all([
      this.page.waitForEvent('download', { timeout: 60000 }),
      wrapper.locator('.dt-buttons').getByRole('button', { name: button, exact: true }).click(),
    ]);
    return download;
  }

  async downloadDetail(kind: 'image' | 'pdf'): Promise<Download> {
    const [download] = await Promise.all([
      this.page.waitForEvent('download', { timeout: 90000 }),
      (kind === 'image' ? this.downloadImageButton : this.downloadPdfButton).click(),
    ]);
    return download;
  }

  // Open the summary Print view and keep it open (it normally prints and closes itself straight away)
  async openPrintView(): Promise<Page> {
    await this.page.evaluate(() => {
      const w = window as any;
      if (w.qaPrint) return;
      w.qaPrint = true;
      const open = window.open.bind(window);
      window.open = (...args: Parameters<typeof window.open>) => { const p = open(...args); if (p) { p.print = () => {}; p.close = () => {}; } return p; };
    });
    const [popup] = await Promise.all([this.page.waitForEvent('popup'), this.summaryWrapper.getByRole('button', { name: 'Print' }).click()]);
    await popup.waitForLoadState();
    await popup.emulateMedia({ media: 'print' });
    return popup;
  }

  // Each capture loads all styles, fonts and pictures again (40+ requests). Keep them in memory: faster, and far less load on UAT.
  async keepStaticFiles() {
    const files = new Map<string, Promise<{ status: number; headers: Record<string, string>; body: Buffer }>>();
    await this.page.route(url => /\.(css|png|jpe?g|svg|gif|ico|woff2?|ttf)$|^\/css2?$/i.test(url.pathname), async route => {
      const url = route.request().url();
      if (!files.has(url)) files.set(url, route.fetch().then(async r => ({ status: r.status(), headers: r.headers(), body: await r.body() })));
      try { await route.fulfill(await files.get(url)!); } catch { files.delete(url); await route.continue().catch(() => {}); }
    });
  }

  // Record where the detail capture (html2canvas) puts every cell and chart point. The capture itself is not changed.
  async watchCapture() {
    await this.page.evaluate(() => {
      const w = window as any;
      if (w.qaCapture !== undefined) return;
      w.qaCapture = null;
      const original = w.html2canvas;
      w.html2canvas = (el: Element, options: any) => original(el, { ...options, onclone: (doc: Document, clone: Element) => {
        options.onclone?.(doc, clone);   // the page's own changes to the copy come first
        const o = clone.getBoundingClientRect();
        const width = options.width ?? o.width;   // the picture can be wider than the element
        const rel = (r: DOMRect) => ({ left: r.left - o.left, top: r.top - o.top, right: r.right - o.left, bottom: r.bottom - o.top });
        const box = (e: Element) => rel(e.getBoundingClientRect());
        const cell = (e: Element) => {
          const range = doc.createRange(); range.selectNodeContents(e);
          const text = (e.textContent ?? '').trim(), t = text ? rel(range.getBoundingClientRect()) : box(e), c = box(e);
          return { ...t, text, overflow: t.right > c.right + 1 || t.left < c.left - 1 };
        };
        const table = doc.querySelector('#detail-table')!;
        let tableRight = width;   // scroll boxes around the table hide what is past their right edge
        for (let e = table.parentElement; e && e !== clone; e = e.parentElement) if (doc.defaultView!.getComputedStyle(e).overflowX !== 'visible') tableRight = Math.min(tableRight, box(e).right);
        const chart = (id: string) => {
          const c = doc.querySelector(id)!, svg = c.querySelector('svg');
          return { width: svg?.getBoundingClientRect().width ?? 0, box: box(svg ?? c), points: [...c.querySelectorAll('.apexcharts-series .apexcharts-marker, path.apexcharts-bar-area')]
              .filter((m, _, all) => !all.some(o => o !== m && o.closest('.apexcharts-series') === m.closest('.apexcharts-series') && ['cx', 'cy'].every(k => m.hasAttribute(k) && o.getAttribute(k) === m.getAttribute(k)) && Number(o.getAttribute('r')) > Number(m.getAttribute('r')))).map(box),   // a line with one point gets a second, tiny dot under it
            ticks: [...c.querySelectorAll('.apexcharts-xaxis-tick')].map(box),
            labels: [...c.querySelectorAll('.apexcharts-xaxis-label')].map(l => ({ ...box(l), text: l.querySelector('title')?.textContent ?? '' })) };
        };
        w.qaCapture = {
          width, height: o.height, tableRight, tableWidth: table.getBoundingClientRect().width,
          headers: [...table.querySelectorAll('thead th')].map(cell),
          rows: [...table.querySelectorAll('tbody tr')].map(r => [...r.querySelectorAll('td')].map(cell)),
          kpis: Object.fromEntries([...clone.querySelectorAll('[id^="kpi-"]')].map(k => [k.id.slice(4), cell(k)])),
          charts: { hours: chart('#chart-hours-per-day'), loginLogout: chart('#chart-login-logout') },
        };
      } });
    });
  }

  // The charts grow in when an employee opens; a download before that shows nearly invisible dots
  async waitForCharts() {
    // On a busy computer the growing can start late, so dots that are still small do not count as finished
    await this.page.waitForFunction(() => {
      const w = window as any, size = [...document.querySelectorAll('#pane-detail .apexcharts-marker, #pane-detail path.apexcharts-bar-area')].map(m => { const b = m.getBoundingClientRect(); return `${b.width}x${b.height}`; }).join();
      const same = w.qaChartSize === size, small = [...document.querySelectorAll('#chart-login-logout .apexcharts-marker:not([class*=" "])')].some(m => m.getBoundingClientRect().width < 8); w.qaChartSize = size; return same && !small;
    }, undefined, { polling: 400 });
  }

  async lastCapture(): Promise<Capture> {
    return this.page.evaluate(() => (window as any).qaCapture);
  }

  // Expected file name of a summary export: built by the page from the period line
  async summaryFileBase() {
    return 'Employee_Summary_' + (await this.summaryMeta.innerText()).replace(/[^a-zA-Z0-9]+/g, '_');
  }

  // Save a download into the test's output folder and return its bytes
  static async save(download: Download, file: string) {
    await download.saveAs(file);
    await download.delete();   // Playwright's own copy: hundreds of 23 MB PDFs would fill the disk
    return fs.readFileSync(file);
  }

  // Read a CSV export into rows of cells (quoted values, "" for a quote)
  static parseCsv(text: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [], cell = '', quoted = false;
    const t = text.replace(/^\uFEFF/, '');
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (quoted) {
        if (c === '"' && t[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c;
      } else if (c === '"') quoted = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(c => c !== ''));
  }

  // Read the first sheet of an xlsx export into rows of cell texts
  static async readXlsx(file: string): Promise<string[][]> {
    const book = new ExcelJS.Workbook();
    await book.xlsx.readFile(file);
    const rows: string[][] = [];
    book.worksheets[0].eachRow(r => rows.push((r.values as any[]).slice(1).map(v => (v === null || v === undefined ? '' : String(v)))));
    return rows;
  }

  // Every text in a PDF with its position. Text past the right edge is returned too (x > width), to tell
  // "not exported" from "off the page": the page box is widened in memory, the file is not touched.
  static async readPdf(file: string): Promise<PdfFile> {
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const raw = fs.readFileSync(file).toString('latin1');
    const [, width, height] = raw.match(/MediaBox *\[ *0 +0 +([\d.]+) +([\d.]+)/)!;
    const wide = raw.replace(/(MediaBox *\[ *0 +0 +)([\d.]+)/g, (_, a: string, w: string) => a + '9999.99999999999999999'.slice(0, w.length));
    const doc = await getDocument({ data: new Uint8Array(Buffer.from(wide, 'latin1')), verbosity: 0 }).promise;
    const items: PdfText[] = [];
    for (let page = 1; page <= doc.numPages; page++) {
      for (const i of (await (await doc.getPage(page)).getTextContent()).items) {
        if ('str' in i && i.str.trim()) items.push({ page, text: i.str, x: i.transform[4], y: +height - i.transform[5], width: i.width, size: Math.abs(i.transform[3]), font: i.fontName });
      }
    }
    const pages = doc.numPages;
    await doc.loadingTask.destroy();
    return { width: +width, height: +height, pages, items };
  }

  // Picture of one PDF page, as a reader sees it
  static async pdfPageImage(file: string, page = 1): Promise<Buffer> {
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const { createCanvas } = await import('@napi-rs/canvas');
    const doc = await getDocument({ data: new Uint8Array(fs.readFileSync(file)), verbosity: 0 }).promise;
    const p = await doc.getPage(page), viewport = p.getViewport({ scale: 2 });
    const canvas = createCanvas(viewport.width, viewport.height);
    await p.render({ canvas: canvas as any, viewport }).promise;
    await doc.loadingTask.destroy();
    return canvas.toBuffer('image/png');
  }

  static async readPng(bytes: Buffer): Promise<Picture> {
    const { createCanvas, loadImage } = await import('@napi-rs/canvas');
    const image = await loadImage(bytes), context = createCanvas(image.width, image.height).getContext('2d');
    context.drawImage(image, 0, 0);
    return { width: image.width, height: image.height, channels: 4, data: context.getImageData(0, 0, image.width, image.height).data };
  }

  // "Download PDF" holds one picture placed on each page. Returns the picture and the part of it each page shows (0-1).
  static readPicturePdf(bytes: Buffer) {
    const raw = bytes.toString('latin1');
    const m = /\/Subtype \/Image\s+\/Width (\d+)\s+\/Height (\d+)\s+\/ColorSpace \/DeviceRGB[\s\S]{0,300}?stream\r?\n/.exec(raw);
    if (!m) throw new Error('No picture found inside the PDF');
    const width = +m[1], height = +m[2], start = m.index + m[0].length;
    const picture: Picture = { width, height, channels: 3, data: bytes.subarray(start, start + width * height * 3) };
    const [, pageWidth, pageHeight] = raw.match(/MediaBox \[0 0 ([\d.]+) ([\d.]+)/)!.map(Number);
    const pages = [...raw.matchAll(/q\s+([\d.-]+) 0 0 ([\d.-]+) ([\d.-]+) ([\d.-]+) cm\s+\/I\d+ Do/g)].map(p => {
      const [w, h, x, y] = p.slice(1).map(Number);
      return { from: Math.max(0, (y + h - pageHeight) / h), to: Math.min(1, (y + h) / h), insideWidth: x >= 0 && x + w <= pageWidth + 0.5 };
    });
    return { picture, pages };
  }

  // Sort key for a summary cell: numbers, "9:05 AM" times, percentages, or text
  static sortKey(text: string): number | string {
    const t = text.trim();
    const time = t.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (time) return ((+time[1] % 12) + (/pm/i.test(time[3]) ? 12 : 0)) * 60 + +time[2];
    const n = t.replace(/[%,]/g, '');
    if (n !== '' && !isNaN(Number(n))) return Number(n);
    return t.toLowerCase();
  }
}
