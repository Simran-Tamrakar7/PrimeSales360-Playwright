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

  // Expected file name of a summary export: built by the page from the period line
  async summaryFileBase() {
    return 'Employee_Summary_' + (await this.summaryMeta.innerText()).replace(/[^a-zA-Z0-9]+/g, '_');
  }

  // Save a download into the test's output folder and return its bytes
  static async save(download: Download, file: string) {
    await download.saveAs(file);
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
