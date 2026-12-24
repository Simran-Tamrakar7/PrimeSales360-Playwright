// Detailed Attendance Reports (/attendance/detailed-reports), read-only.
// Covers both tabs (Employee Summary, Employee Detail), filters, months, data checks, downloads and edge cases.
// Nothing is saved on the server: the page only reads attendance, and downloads are deleted after each check.
import fs from 'fs';
import { test, expect } from '../fixtures/testFixtures';
import { DetailedAttendancePage as DAP, SummaryRow, DetailData } from '../PageObjects/detailed_attendance';

// Kartik 2083 (30 days): a finished month with plenty of UAT attendance data, used as the main data month
const DATA_MONTH = { year: 2083, month: 7, days: 30 };
const DATA_PARAMS = { year: DATA_MONTH.year, month: DATA_MONTH.month, total_days: DATA_MONTH.days };
// Older months seen on UAT: one with data a year back, one with no attendance at all, one the server fails on
const OLDER_MONTH = { year: 2082, month: 9 };    // Poush 2082
const EMPTY_MONTH = { year: 2079, month: 2 };    // Jestha 2079: no punches recorded
const ERROR_MONTH = { year: 2081, month: 1 };    // Baisakh 2081: server error 500 (bug)
const COMPANY = 'Highland Distillery Pvt.Ltd.';
// Employees checked in the Employee Detail tab (Aakrit Dahal was asked for; the others have leave, late days and out-of-area punches)
const EMPLOYEES = ['Aakrit Dahal', 'Arbind Chaudhary', 'Prakash Shrestha'];

const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kathmandu' });
const pad = (n: number) => String(n).padStart(2, '0');
const num = (t: string | number) => Number(String(t).replace(/[%,]/g, ''));
const close = (a: number, b: number, d = 0.051) => Math.abs(a - b) <= d;

// The "(YYYY-MM-DD to YYYY-MM-DD)" BS range from the period line
const bsRange = (label: string) => label.match(/\((\d{4}-\d{2}-\d{2}) to (\d{4}-\d{2}-\d{2})\)/)?.slice(1) ?? [];

test.describe('Detailed Attendance Reports', () => {
  test.describe.configure({ timeout: 120000 });
  // Edge re-renders the 359-row table slowly on this page; the global 5s action timeout made clicks time out there.
  test.use({ actionTimeout: 20000 });

  // ================= Employee Summary =================
  test.describe('Employee Summary', () => {
    test('Page opens on the current month with both tabs and all 21 columns', async ({ page }) => {
      const da = new DAP(page);
      const { response, data } = await da.openPage();
      expect(response.status(), 'Summary data should load').toBe(200);

      await expect(da.pageTitle('Detailed Summary & Radius')).toBeVisible();
      await expect(da.summaryTab).toHaveClass(/active/);
      await expect(da.detailTab).toBeVisible();
      await expect(da.summaryPane).toBeVisible();
      await expect(da.detailPane).toBeHidden();
      await expect(da.summaryHeaders).toHaveText(DAP.summaryColumns);

      // Period line: current BS month from day 1 up to today
      const bs = await da.currentBsMonth();
      const meta = data!.period_meta;
      expect(meta.to, 'Current month should run up to today').toBe(today);
      expect(await da.adToBs(meta.from), 'AD start should be BS day 1 of this month').toBe(`${bs.year}-${pad(bs.month)}-01`);
      expect(await da.adToBs(meta.to), 'AD end should be today in BS').toBe(`${bs.year}-${pad(bs.month)}-${pad(bs.day)}`);
      await expect(da.summaryMeta).toContainText(`Period: ${meta.period_label} | BS: ${meta.nepali_period_label} | ${meta.working_days} working days | Company: All | Scope: Active only`);
      await expect(da.radiusBadge).toHaveText(/Radius: 45m \(All\)/);
      expect((await da.infoNumbers()).total, 'Table should list every employee the server sent').toBe(data!.data.length);
      await expect(da.serverError).toHaveCount(0);
    });

    test('Filter & Radius Options expands and collapses', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage();
      await expect(da.filterBody, 'Filters start collapsed').toBeHidden();
      await da.expandFilters();
      for (const label of ['Select User', 'Year', 'Month', 'Fiscal Year', 'STATE', 'ASM', 'SE / SO', 'CM DCM', 'Company Name', 'New Shop', 'Office Branch (Radius Center)', 'Radius Area (45m)']) {
        await expect(da.filterBody.getByText(label, { exact: true }), `Filter "${label}" should be shown`).toBeVisible();
      }
      for (const control of [da.filterButton, da.clearLink, da.exportToExcelButton, da.applyRadiusButton]) await expect(control).toBeVisible();
      await da.collapseFilters();
    });

    test('Year and Month lists: last 5 BS years, 12 months, current month selected, days updated on change', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage();
      const bs = await da.currentBsMonth();
      const years = await page.locator('#nepali-years option:not([disabled])').allInnerTexts();
      expect(years.map(Number)).toEqual([4, 3, 2, 1, 0].map(n => bs.year - n));
      expect(await page.locator('#nepali-months option:not([disabled])').count()).toBe(12);
      await expect(page.locator('#nepali-years')).toHaveValue(String(bs.year));
      await expect(page.locator('#nepali-months')).toHaveValue(String(bs.month));
      expect(await page.locator('#filter-radius-area option').allInnerTexts()).toEqual(['All Punches', 'In Area (≤ 45m)', 'Out Area (> 45m)']);

      await da.expandFilters();
      await da.chooseMonth(DATA_MONTH.year, DATA_MONTH.month);
      await expect(da.totalDays, 'Hidden day count should follow the chosen month').toHaveValue(String(DATA_MONTH.days));
    });

    // Current, previous, older and oldest-year months, picked in the Filter form like a user does
    const monthCases = [
      { name: 'previous month', pick: (bs: { year: number; month: number }) => (bs.month > 1 ? { year: bs.year, month: bs.month - 1 } : { year: bs.year - 1, month: 12 }) },
      { name: 'older month (Poush 2082)', pick: () => OLDER_MONTH },
      { name: 'oldest year in the list (Poush 2079)', pick: () => ({ year: 2079, month: 9 }) },
    ];
    for (const c of monthCases) {
      test(`Filter by ${c.name}: whole month, AD and BS dates agree`, async ({ page }) => {
        const da = new DAP(page);
        await da.openPage();
        const { year, month } = c.pick(await da.currentBsMonth());
        const days = await da.daysInMonth(year, month);
        await da.expandFilters();
        await da.chooseMonth(year, month);
        const { response, data } = await da.applyFilters();
        expect(response.status(), 'Summary data should load').toBe(200);
        expect(da.params().get('year')).toBe(String(year));
        expect(da.params().get('month')).toBe(String(month));

        const meta = data!.period_meta;
        expect(bsRange(meta.nepali_period_label), 'BS range should be the whole month').toEqual([`${year}-${pad(month)}-01`, `${year}-${pad(month)}-${pad(days)}`]);
        expect(await da.adToBs(meta.from), 'AD start date should match BS day 1').toBe(`${year}-${pad(month)}-01`);
        expect(await da.adToBs(meta.to), 'AD end date should match the last BS day').toBe(`${year}-${pad(month)}-${pad(days)}`);
        await expect(da.summaryMeta).toContainText(meta.nepali_period_label);
        await expect(da.monthSelect, 'Chosen month should stay selected').toContainText(DAP.months[month - 1]);
        expect(data!.data.every(r => r.working_days === meta.working_days), 'Every row should use the period\'s working days').toBe(true);
      });
    }

    test('Month boundary: Chaitra 2082 ends the day before Baisakh 2083 starts', async ({ page }) => {
      const da = new DAP(page);
      const chaitra = (await da.openMonth(2082, 12)).data!.period_meta;
      const baisakh = (await da.openMonth(2083, 1)).data!.period_meta;
      const next = new Date(chaitra.to + 'T00:00:00Z');
      next.setUTCDate(next.getUTCDate() + 1);
      expect(baisakh.from, 'Months should not overlap or leave a gap').toBe(next.toISOString().slice(0, 10));
      expect(bsRange(baisakh.nepali_period_label)[0]).toBe('2083-01-01');
    });

    // Calls the same /summary URL the page calls, for each month of the year (one at a time)
    for (const year of [2081, 2082]) {
      test(`Every month of BS ${year} loads without a server error`, async ({ page }) => {
        const da = new DAP(page);
        await da.openPage();
        const failed = await page.evaluate(async y => {
          const bad: string[] = [];
          for (let m = 1; m <= 12; m++) {
            const days = (window as any).NepaliFunctions.BS.GetDaysInMonth(y, m);
            const r = await fetch(`/attendance/detailed-reports/summary?year=${y}&month=${m}&total_days=${days}`);
            if (!r.ok) bad.push(`month ${m}: HTTP ${r.status} ${(await r.text()).slice(0, 90)}`);
          }
          return bad;
        }, year);
        expect(failed, `Months of ${year} that fail`).toEqual([]);
      });
    }

    test('A month the server fails on is reported to the user (Baisakh 2081)', async ({ page }, testInfo) => {
      const da = new DAP(page);
      await da.openPage();
      await da.expandFilters();
      await da.chooseMonth(ERROR_MONTH.year, ERROR_MONTH.month);
      const { response } = await da.applyFilters();
      await testInfo.attach('baisakh-2081', { body: await page.screenshot(), contentType: 'image/png' });
      expect(response.status(), 'Summary for Baisakh 2081 should load (server answered with an error)').toBe(200);
    });

    test('Month with no attendance records (Jestha 2079) shows everyone with zero punches', async ({ page }) => {
      const da = new DAP(page);
      const { response, data } = await da.openMonth(EMPTY_MONTH.year, EMPTY_MONTH.month);
      expect(response.status()).toBe(200);
      expect(data!.data.length).toBeGreaterThan(0);
      expect(data!.data.filter(r => r.present + r.incomplete_punch + r.in_area_punches + r.out_area_punches > 0), 'No one should have punches').toEqual([]);
      await expect(da.summaryRows.first()).toBeVisible();
      await expect(da.serverError).toHaveCount(0);
    });

    test('A future month does not count days that have not happened yet as absent', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage();
      const bs = await da.currentBsMonth();
      const next = bs.month < 12 ? { year: bs.year, month: bs.month + 1 } : { year: bs.year + 1, month: 1 };
      const { data } = await da.openMonth(next.year, next.month);
      const absent = data!.data.filter(r => r.absent > 0);
      test.info().annotations.push({ type: 'future month', description: `${data!.period_meta.nepali_period_label}: ${absent.length} of ${data!.data.length} employees shown absent (e.g. ${absent[0]?.employee}: ${absent[0]?.absent} days)` });
      expect(absent.length, 'Nobody can be absent on days still to come').toBe(0);
    });

    test('Every Fiscal Year option can be used with Filter', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage();
      const options = await da.fiscalYearSelect.locator('option[value]:not([value=""])').evaluateAll(o => o.map(x => ({ value: (x as HTMLOptionElement).value, text: x.textContent!.trim() })));
      const failed: string[] = [];
      for (const o of options) {
        const { response } = await da.openPage({ ...DATA_PARAMS, fiscal_year: o.value });
        if (!response.ok()) failed.push(`${o.text}: HTTP ${response.status()}`);
      }
      expect(failed, 'Fiscal years that make the report fail').toEqual([]);
    });

    test('Company filter shows only that company', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage(DATA_PARAMS);
      await da.expandFilters();
      await da.chooseCompany(COMPANY);
      const { data } = await da.applyFilters();
      expect(da.params().get('company_name')).toBe(COMPANY);
      await expect(da.summaryMeta).toContainText(`Company: ${COMPANY}`);
      await da.showEntries('-1');
      const companies = await da.columnTexts(1);
      expect(companies.length).toBeGreaterThan(0);
      expect(new Set(companies), 'Only the chosen company').toEqual(new Set([COMPANY]));
      expect(companies.length).toBe(data!.data.length);
    });

    test('Combined filters: month, then company, keeps the whole month', async ({ page }) => {
      // User picks Kartik 2083 and filters, then adds a company and filters again
      const da = new DAP(page);
      await da.openPage();
      await da.expandFilters();
      await da.chooseMonth(DATA_MONTH.year, DATA_MONTH.month);
      const first = (await da.applyFilters()).data!.period_meta;
      await da.expandFilters();
      await da.chooseCompany(COMPANY);
      const second = (await da.applyFilters()).data!.period_meta;
      expect(second.company).toBe(COMPANY);
      expect(da.params().get('month')).toBe(String(DATA_MONTH.month));
      expect(second.nepali_period_label, 'Adding a company should not change the period').toBe(first.nepali_period_label);
    });

    test('Combined filters: month + company + In Area radius', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage({ ...DATA_PARAMS, company_name: COMPANY });
      await da.expandFilters();
      const { response, data } = await da.applyRadius('', 'in_area');
      expect(new URL(response.url()).searchParams.get('filter_area')).toBe('in_area');
      expect(new URL(response.url()).searchParams.get('company_name')).toBe(COMPANY);
      await expect(da.radiusBadge).toHaveText(/Radius: 45m \(In Area\)/);
      await expect(da.summaryMeta).toContainText(`Company: ${COMPANY}`);
      expect(data!.period_meta.filter_area).toBe('in_area');
      expect(new Set(data!.data.map(r => r.company))).toEqual(new Set([COMPANY]));
    });

    test('Radius filter: In Area, Out Area and office branch', async ({ page }) => {
      const da = new DAP(page);
      const all = (await da.openPage(DATA_PARAMS)).data!;
      await da.expandFilters();
      for (const [area, label] of [['in_area', 'In Area'], ['out_area', 'Out Area'], ['', 'All']] as const) {
        const { data } = await da.applyRadius('', area);
        await expect(da.radiusBadge).toHaveText(new RegExp(`Radius: 45m \\(${label}\\)`));
        expect(data!.period_meta.filter_area).toBe(area || 'all');
      }
      const { response, data } = await da.applyRadius('City Office', '');
      expect(new URL(response.url()).searchParams.get('office_area')).toBe('City Office');
      expect(data!.data.length, 'Office filter should narrow the list').toBeLessThan(all.data.length);
      expect(new Set(data!.data.map(r => r.branch)), 'Only City Office employees').toEqual(new Set(['City Office']));
      expect((await da.infoNumbers()).total).toBe(data!.data.length);
    });

    test('Clear resets every filter', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage({ ...DATA_PARAMS, company_name: COMPANY });
      await expect(da.summaryMeta).toContainText(`Company: ${COMPANY}`);
      await da.expandFilters();
      await Promise.all([page.waitForResponse(r => r.url().includes('/detailed-reports/summary'), { timeout: 30000 }), da.clearLink.click()]);
      expect(new URL(page.url()).search, 'Clear should drop every filter from the URL').toBe('');
      const bs = await da.currentBsMonth();
      await expect(page.locator('#nepali-months')).toHaveValue(String(bs.month));
      await expect(da.summaryMeta).toContainText('Company: All');
      await expect(da.summaryMeta).toContainText(`Period: `);
      await expect(da.summaryMeta).toContainText(`(${bs.year}-${pad(bs.month)}-01 to `);
    });

    test('Select User shows that employee only and opens the Employee Detail', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage(DATA_PARAMS);
      await da.expandFilters();
      await da.chooseUser('Aakrit Dahal');
      const detailCall = page.waitForResponse(r => r.url().includes('/detailed-reports/detail'));
      const { data } = await da.applyFilters();
      expect(da.params().get('user_id')).toBeTruthy();
      expect(data!.data.map(r => r.employee)).toEqual(['Aakrit Dahal']);
      await detailCall;
      await expect(da.detailTab).toHaveClass(/active/);
      await expect(da.detailName).toHaveText('Aakrit Dahal');
      await expect(da.detailMeta).toContainText(data!.period_meta.nepali_period_label);
    });

    test('Search by full name, partial name and company; empty result', async ({ page }) => {
      const da = new DAP(page);
      const total = (await da.openPage(DATA_PARAMS)).data!.data.length;

      await da.search('Aakrit Dahal');
      await expect(da.employeeLinks).toHaveText(['Aakrit Dahal']);

      await da.search('akri');
      const partial = await da.columnTexts(0);
      expect(partial.length).toBeGreaterThan(0);
      expect(partial.every(n => n.toLowerCase().includes('akri')), `Partial matches: ${partial.join(', ')}`).toBe(true);

      await da.search('Avanish');
      await da.showEntries('-1');
      const companies = await da.columnTexts(1);
      expect(companies.length).toBeGreaterThan(0);
      expect(companies.every(c => c.includes('Avanish')), 'Company search').toBe(true);

      await da.search('zzqq-no-such-employee');
      await expect(da.emptyRow).toHaveText('No matching records found');
      await expect(da.summaryInfo).toContainText(`Showing 0 to 0 of 0 entries (filtered from ${total} total entries)`);

      await da.search('');
      expect((await da.infoNumbers()).total).toBe(total);
    });

    test('Show entries: 25, 50, 100 and All', async ({ page }) => {
      const da = new DAP(page);
      const total = (await da.openPage(DATA_PARAMS)).data!.data.length;
      await expect(da.entriesSelect, 'Default page size').toHaveValue('50');
      expect(await da.entriesSelect.locator('option').allInnerTexts()).toEqual(['25', '50', '100', 'All']);
      for (const [value, size] of [['25', 25], ['50', 50], ['100', 100], ['-1', total]] as const) {
        await da.showEntries(value);
        const rows = Math.min(size, total);
        await expect(da.summaryRows).toHaveCount(rows);
        expect(await da.infoNumbers()).toEqual({ from: 1, to: rows, total });
      }
    });

    test('Pagination: Next, Previous and page numbers', async ({ page }) => {
      const da = new DAP(page);
      const total = (await da.openPage(DATA_PARAMS)).data!.data.length;
      await da.showEntries('25');
      await expect(da.previousButton).toHaveClass(/disabled/);
      const firstPage = await da.columnTexts(0);

      await da.nextButton.click();
      expect((await da.infoNumbers()).from).toBe(26);
      expect(await da.columnTexts(0), 'Page 2 shows other employees').not.toEqual(firstPage);

      await da.pagination.getByRole('link', { name: '3', exact: true }).click();
      expect((await da.infoNumbers()).from).toBe(51);

      await da.previousButton.click();
      expect((await da.infoNumbers()).from).toBe(26);

      const last = Math.ceil(total / 25);
      await da.pagination.getByRole('link', { name: String(last), exact: true }).click();
      expect(await da.infoNumbers()).toEqual({ from: (last - 1) * 25 + 1, to: total, total });
      await expect(da.nextButton).toHaveClass(/disabled/);
    });

    // Sorting: click each header, check the whole column (All entries) goes up, then down. Blank "-" cells are skipped.
    DAP.summaryColumns.forEach((column, index) => {
      test(`Sort by "${column}" ascending and descending`, async ({ page }) => {
        const da = new DAP(page);
        await da.openPage(DATA_PARAMS);
        await da.showEntries('-1');
        const header = da.headerCell(column);
        const directions = index === 0 ? ['descending', 'ascending'] : ['ascending', 'descending'];   // Employee starts sorted A-Z
        for (const dir of directions) {
          await header.click();
          await expect(header).toHaveAttribute('aria-sort', dir);
          const keys = (await da.columnTexts(index)).filter(t => t !== '-' && t !== '').map(DAP.sortKey);
          const wrong = keys.findIndex((k, i) => i > 0 && (dir === 'ascending' ? keys[i - 1] > k : keys[i - 1] < k));
          expect(wrong, `"${column}" ${dir}: out of order at row ${wrong + 1} (${keys[wrong - 1]} then ${keys[wrong]})`).toBe(-1);
        }
      });
    });

    test('All 21 columns hold valid values that match the server data', async ({ page }) => {
      const da = new DAP(page);
      const rows = (await da.openPage(DATA_PARAMS)).data!.data;
      await da.showEntries('-1');
      const table = await da.summaryRows.evaluateAll(trs => trs.map(tr => [...tr.querySelectorAll('td')].map(td => (td.textContent ?? '').trim())));
      expect(table.length).toBe(rows.length);

      const time = /^(-|\d{1,2}:\d{2} (AM|PM))$/;
      const problems: string[] = [];
      const byName = new Map(rows.map(r => [r.employee, r]));
      for (const cells of table) {
        const [employee, company, ...rest] = cells;
        const r = byName.get(employee);
        if (!r) { problems.push(`${employee}: not in server data`); continue; }
        if (!company) problems.push(`${employee}: empty Company`);
        const numeric = [rest[0], rest[1], rest[2], rest[3], rest[4], rest[5], rest[7], rest[8], rest[11], rest[12], rest[13], rest[14], rest[15], rest[16], rest[17]];
        if (numeric.some(v => isNaN(num(v)) || num(v) < 0)) problems.push(`${employee}: bad number in ${numeric.join('|')}`);
        if (!/^\d{1,3}\.\d%$/.test(rest[6]) || num(rest[6]) > 100) problems.push(`${employee}: Attendance Rate "${rest[6]}"`);
        if (!time.test(rest[9]) || !time.test(rest[10])) problems.push(`${employee}: Avg Login/Logout "${rest[9]}" "${rest[10]}"`);
        if (!['OK', 'Low attendance', 'Frequent late'].includes(rest[18])) problems.push(`${employee}: Profile "${rest[18]}"`);
        const expected = [r.employee, r.company, r.working_days, r.present, r.incomplete_punch, r.absent, r.leave, r.off_day_worked,
          `${Number(r.attendance_rate).toFixed(1)}%`, r.late_days, r.total_late_min, r.avg_login, r.avg_logout, r.avg_hours_day,
          r.total_hours, r.overtime_hrs, r.early_outs, r.in_area_punches, r.out_area_punches, r.data_flags, r.profile].map(String);
        if (expected.join('|') !== cells.join('|')) problems.push(`${employee}: screen ${cells.join('|')} vs server ${expected.join('|')}`);
      }
      expect(problems.slice(0, 20), `${problems.length} problem rows`).toEqual([]);
    });

    test('Data check: no duplicates, and Present + Incomplete + Absent + Leave = Working Days', async ({ page }) => {
      const da = new DAP(page);
      const rows = (await da.openPage(DATA_PARAMS)).data!.data;
      const ids = rows.map(r => r.user_id);
      expect(ids.length - new Set(ids).size, 'Duplicate employees').toBe(0);

      const gaps = rows.map(r => ({ r, diff: r.working_days - (r.present + r.incomplete_punch + r.absent + r.leave) })).filter(x => Math.abs(x.diff) > 0.001);
      const describe = (x: { r: SummaryRow; diff: number }) => `${x.r.employee}: P${x.r.present}+I${x.r.incomplete_punch}+A${x.r.absent}+L${x.r.leave} vs ${x.r.working_days} working days`;
      const halfDays = gaps.filter(x => Math.abs(x.diff) === 0.5);
      if (halfDays.length) test.info().annotations.push({ type: 'half-day leave (needs confirmation)', description: halfDays.map(describe).join('; ') });
      const allLeave = rows.filter(r => r.leave >= r.working_days && r.working_days > 0);
      if (allLeave.length) test.info().annotations.push({ type: 'all days on leave', description: allLeave.map(r => `${r.employee}: rate ${r.attendance_rate}%`).join('; ') });
      // A whole day missing from the counts is a real inconsistency
      expect(gaps.filter(x => Math.abs(x.diff) >= 1).map(describe), 'Rows where whole days are missing').toEqual([]);
    });

    test('Employee name opens the right Employee Detail', async ({ page }) => {
      const da = new DAP(page);
      const rows = (await da.openPage(DATA_PARAMS)).data!.data;
      const expected = rows.find(r => r.employee === 'Aakrit Dahal')!;
      const { response, data } = await da.openEmployee('Aakrit Dahal');
      expect(new URL(response.url()).searchParams.get('user_id')).toBe(String(expected.user_id));
      expect(data!.user.id).toBe(expected.user_id);
      await expect(da.detailTab).toHaveClass(/active/);
      await expect(da.summaryPane).toBeHidden();
      await expect(da.detailName).toHaveText('Aakrit Dahal');
    });
  });

  // ================= Employee Detail =================
  test.describe('Employee Detail', () => {
    test('Detail tab before choosing an employee asks for one', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage();
      await da.detailTab.click();
      await expect(da.detailPane).toBeVisible();
      await expect(da.detailName).toHaveText('Select an employee');
      await expect(da.detailMeta).toHaveText('Select an employee from the left sidebar or summary table.');
      await expect(da.detailContent).toBeHidden();
      for (const button of [da.downloadImageButton, da.downloadPdfButton]) {
        await button.click();
        await expect(da.toast.filter({ hasText: 'Please select an employee first.' }).first()).toBeVisible();
      }
    });

    for (const name of EMPLOYEES) {
      test(`${name}: header, KPIs and in/out area match the summary row`, async ({ page }) => {
        const da = new DAP(page);
        const row = (await da.openPage(DATA_PARAMS)).data!.data.find(r => r.employee === name);
        expect(row, `${name} should be in the summary`).toBeTruthy();
        const { data } = await da.openEmployee(name);
        const d = data!;
        const m = d.period_meta;

        await expect(da.detailName).toHaveText(name);
        await expect(da.detailMeta).toHaveText(`Company: ${d.user.company} | Branch: ${d.user.branch} | Period: ${m.period_label} | BS: ${m.nepali_period_label} | ${m.working_days} working days`);
        expect(d.user.company).toBe(row!.company);
        expect(bsRange(m.nepali_period_label)).toEqual([`2083-07-01`, `2083-07-30`]);

        // KPI cards = the employee's summary row
        const checks: [string, string | number][] = [
          ['working-days', row!.working_days], ['present', row!.present], ['absent', row!.absent], ['incomplete', row!.incomplete_punch],
          ['rate', `${row!.attendance_rate}%`], ['late-days', row!.late_days], ['avg-login', row!.avg_login], ['avg-logout', row!.avg_logout],
        ];
        for (const [id, value] of checks) await expect.soft(da.kpi(id), `KPI ${id}`).toHaveText(String(value));
        for (const [id, value] of [['leave', row!.leave], ['avg-hours', row!.avg_hours_day], ['ot-hours', row!.overtime_hrs]] as const) {
          expect.soft(num(await da.kpi(id).innerText()), `KPI ${id}`).toBe(Number(value));
        }
        await expect.soft(da.detailInArea, 'In Area').toHaveText(String(row!.in_area_punches));
        await expect.soft(da.detailOutArea, 'Out Area').toHaveText(String(row!.out_area_punches));
        await expect(da.kpi('pending-leave')).toHaveText(/^\d+(\.\d)?$/);
        await expect(da.kpi('late-pct')).toHaveText(/^\d+(\.\d+)?% of logins$/);
      });

      test(`${name}: daily log covers the period and agrees with the KPIs`, async ({ page }) => {
        const da = new DAP(page);
        await da.openPage(DATA_PARAMS);
        const d = (await da.openEmployee(name)).data!;
        await expect(da.detailHeaders).toHaveText(DAP.detailColumns);
        const log = await da.detailLog();
        expect(log.length, 'One row per day of the month').toBe(DATA_MONTH.days);

        const problems: string[] = [];
        const start = new Date(d.period_meta.from + 'T00:00:00Z');
        for (let i = 0; i < log.length; i++) {
          const [date, nepali, day, status, login, loginRadius, logout, logoutRadius, hours, late, early, ot] = log[i];
          const ad = new Date(start.getTime() + i * 86400000);
          const adText = ad.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });   // e.g. "01 Nov 2026"
          if (date !== adText) problems.push(`row ${i + 1}: date "${date}", expected "${adText}"`);
          const [y, mo, dd] = nepali.split('-').map(Number);
          if (`${y}-${pad(mo)}-${pad(dd)}` !== await da.adToBs(ad.toISOString().slice(0, 10))) problems.push(`row ${i + 1}: Nepali date ${nepali} does not match ${date}`);
          if (dd !== i + 1) problems.push(`row ${i + 1}: BS day ${dd}`);
          if (day !== ad.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })) problems.push(`row ${i + 1}: day "${day}" for ${date}`);
          if (!['Present', 'Incomplete', 'Absent', 'Leave', 'Half-Day Leave', 'Holiday', 'Saturday', 'Off-Day Worked'].includes(status)) problems.push(`row ${i + 1}: status "${status}"`);
          if (![login, logout].every(t => /^(-|\d{1,2}:\d{2} (AM|PM))$/.test(t))) problems.push(`row ${i + 1}: login/logout "${login}" "${logout}"`);
          if (![loginRadius, logoutRadius].every(t => /^(-|(In|Out) Area \(.+\))$/.test(t))) problems.push(`row ${i + 1}: radius "${loginRadius}" "${logoutRadius}"`);
          if (status === 'Present' && (login === '-' || logout === '-')) problems.push(`row ${i + 1}: Present without both punches`);
          if (status === 'Absent' && (login !== '-' || logout !== '-')) problems.push(`row ${i + 1}: Absent but has a punch`);
          if (![late, early, ot].every(v => !isNaN(num(v)) && num(v) >= 0) || !(hours === '-' || !isNaN(num(hours)))) problems.push(`row ${i + 1}: numbers "${hours}" "${late}" "${early}" "${ot}"`);
        }
        expect.soft(problems, 'Daily log rows').toEqual([]);

        // The KPI cards should be the totals of the log
        const count = (s: string) => log.filter(r => r[3] === s).length;
        const k = d.kpis;
        const halfDays = count('Half-Day Leave');   // half present, half leave, one working day
        const inArea = log.flatMap(r => [r[5], r[7]]).filter(t => t.startsWith('In Area')).length;
        const outArea = log.flatMap(r => [r[5], r[7]]).filter(t => t.startsWith('Out Area')).length;
        const totals = {
          'Full Days Present = Present rows + half days': [Number(k.full_days_present), count('Present') + halfDays / 2],
          'Absent Days = Absent rows': [Number(k.absent_days), count('Absent')],
          'Incomplete Punches = Incomplete rows': [Number(k.incomplete_punches), count('Incomplete')],
          'Leave Days = Leave rows': [Number(k.leave_days), count('Leave') + halfDays / 2],
          'Late Days = rows with late minutes': [Number(k.late_days), log.filter(r => num(r[9]) > 0).length],
          'Working Days = Present+Incomplete+Absent+Leave rows': [Number(k.working_days), count('Present') + count('Incomplete') + count('Absent') + count('Leave') + halfDays],
          'In Area = In Area punches in the log': [Number(k.in_area_punches), inArea],
          'Out Area = Out Area punches in the log': [Number(k.out_area_punches), outArea],
          'Pending Leave Days = Pending leave rows': [Number(k.pending_leave_days), log.filter(r => r[3] === 'Leave' && /pending/i.test(r[15])).length],
        };
        const half = log.filter(r => /half/i.test(r[14])).length;   // half-day leave rows count 0.5
        const mismatches = Object.entries(totals).filter(([label, [kpi, logValue]]) => !(kpi === logValue || (/Leave/.test(label) && half > 0 && close(kpi, logValue, half * 0.5))));
        expect(mismatches.map(([label, [kpi, logValue]]) => `${label}: KPI ${kpi}, log ${logValue}`), 'KPI totals vs daily log').toEqual([]);
      });

      test(`${name}: both charts match the daily log`, async ({ page }) => {
        const da = new DAP(page);
        await da.openPage(DATA_PARAMS);
        const d = (await da.openEmployee(name)).data!;
        await expect(page.getByRole('heading', { name: 'Hours worked per day' })).toBeVisible();
        await expect(page.getByRole('heading', { name: 'Login and logout times' })).toBeVisible();

        // Hours chart: one bar per day, labels = log dates, heights = hours worked
        await expect(da.hoursChart.locator('path.apexcharts-bar-area')).toHaveCount(d.daily_log.length, { timeout: 15000 });
        // (chart labels drop the leading zero: "1 Nov" in the chart is "01 Nov 2026" in the log)
        const day = (t: string) => t.replace(/^0/, '').replace(/ \d{4}$/, '');
        expect(d.charts.hours_per_day.map(h => day(h.date)), 'Chart days = log days').toEqual(d.daily_log.map(r => day(String(r.date))));
        await expect(da.hoursChart.locator('.apexcharts-xaxis-label title')).toHaveText(d.charts.hours_per_day.map(h => h.date));
        const hourProblems = d.daily_log
          .map((r, i) => ({ date: r.date, log: r.hours_worked === '-' ? 0 : num(r.hours_worked), chart: d.charts.hours_per_day[i].hours }))
          .filter(x => !close(x.log, x.chart, 0.02));
        expect.soft(hourProblems, 'Chart hours vs log hours').toEqual([]);

        // Login/logout chart: two series, one dot per punch
        await expect(da.loginLogoutChart.locator('.apexcharts-legend-text')).toHaveText(['Login', 'Logout']);
        const punches = d.charts.login_logout_times;
        const dots = punches.filter(p => p.login_hour !== null).length + punches.filter(p => p.logout_hour !== null).length;
        await expect(da.loginLogoutChart.locator('.apexcharts-series .apexcharts-marker')).toHaveCount(dots, { timeout: 15000 });
        const logPunches = d.daily_log.filter(r => r.login !== '-').length + d.daily_log.filter(r => r.logout !== '-').length;
        expect(dots, 'Dots = punches in the log').toBe(logPunches);
      });
    }

    test('Switching employees and months refreshes the detail', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage(DATA_PARAMS);
      const first = (await da.openEmployee(EMPLOYEES[0])).data!;
      await da.backButton.click();
      await expect(da.summaryPane).toBeVisible();
      const second = (await da.openEmployee(EMPLOYEES[1])).data!;
      await expect(da.detailName).toHaveText(EMPLOYEES[1]);
      await expect(da.detailMeta).toContainText(`Branch: ${second.user.branch}`);
      await expect(da.kpi('present')).toHaveText(String(second.kpis.full_days_present));
      expect(second.user.id).not.toBe(first.user.id);

      // Same employee, previous month, opened by link (user_id in the URL opens the detail by itself)
      const days = await da.daysInMonth(2083, 8);
      const detailCall = page.waitForResponse(r => r.url().includes('/detailed-reports/detail'));
      await da.openPage({ year: 2083, month: 8, total_days: days, user_id: first.user.id });
      const mangsir = await (await detailCall).json() as DetailData;
      await expect(da.detailName).toHaveText(EMPLOYEES[0]);
      await expect(da.detailMeta).toContainText('BS: Mangsir 2083 (2083-08-01 to 2083-08-29)');
      await expect(da.detailRows).toHaveCount(days);
      await expect(da.kpi('working-days')).toHaveText(String(mangsir.kpis.working_days));
    });

    test('Search in the daily log; Back to Summary', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage(DATA_PARAMS);
      await da.openEmployee('Aakrit Dahal');
      await da.detailSearch.fill('Holiday');
      const statuses = await da.detailRows.locator('td:nth-child(4)').allInnerTexts();
      expect(statuses.length).toBeGreaterThan(0);
      expect(new Set(statuses)).toEqual(new Set(['Holiday']));
      await da.detailSearch.fill('zzqq');
      await expect(da.detailRows.locator('td.dataTables_empty')).toHaveText('No matching records found');
      await da.backButton.click();
      await expect(da.summaryPane).toBeVisible();
      await expect(da.summaryTab).toHaveClass(/active/);
      await expect(da.detailPane).toBeHidden();
    });

    test('Radius filter also refreshes an open Employee Detail', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage(DATA_PARAMS);
      await da.openEmployee('Aakrit Dahal');
      await da.expandFilters();
      await da.radiusAreaSelect.selectOption('out_area');
      const [detail] = await Promise.all([
        page.waitForResponse(r => r.url().includes('/detailed-reports/detail')),
        da.applyRadiusButton.click(),
      ]);
      expect(new URL(detail.url()).searchParams.get('filter_area')).toBe('out_area');
      const d = await detail.json() as DetailData;
      await expect(da.kpi('present')).toHaveText(String(d.kpis.full_days_present));
      await expect(da.detailOutArea).toHaveText(String(d.kpis.out_area_punches));
    });
  });

  // ================= Downloads =================
  test.describe('Downloads', () => {
    // Save a download into this test's folder, run the checks, then delete it
    async function withFile(download: import('@playwright/test').Download, check: (bytes: Buffer, file: string) => Promise<void> | void) {
      const file = test.info().outputPath(download.suggestedFilename());
      const bytes = await DAP.save(download, file);
      test.info().annotations.push({ type: 'file', description: `${download.suggestedFilename()} (${bytes.length} bytes, deleted after the check)` });
      try { await check(bytes, file); } finally { fs.rmSync(file, { force: true }); }
    }

    test('Summary CSV: name, headers and every row match the table', async ({ page }) => {
      const da = new DAP(page);
      const rows = (await da.openPage(DATA_PARAMS)).data!.data;
      const base = await da.summaryFileBase();
      const download = await da.downloadTable('summary', 'CSV');
      expect(download.suggestedFilename()).toBe(`${base}.csv`);
      await withFile(download, async bytes => {
        const csv = DAP.parseCsv(bytes.toString('utf8'));
        expect(csv[0], 'CSV headers').toEqual(DAP.summaryColumns);
        const body = csv.slice(1);
        expect(body.length, 'Every employee exported (not just the visible page)').toBe(rows.length);
        expect(new Set(body.map(r => r[0])).size, 'No duplicate employees').toBe(body.length);
        expect(new Set(body.map(r => r[0]))).toEqual(new Set(rows.map(r => r.employee)));
        const screen = await da.summaryRows.first().locator('td').allInnerTexts();
        expect(body[0], 'First CSV row = first table row').toEqual(screen.map(t => t.trim()));
      });
    });

    test('Summary Excel and PDF are valid files with the right names', async ({ page }) => {
      const da = new DAP(page);
      const rows = (await da.openPage(DATA_PARAMS)).data!.data;
      const base = await da.summaryFileBase();
      const excel = await da.downloadTable('summary', 'Excel');
      expect(excel.suggestedFilename()).toBe(`${base}.xlsx`);
      await withFile(excel, async (bytes, file) => {
        expect(bytes.subarray(0, 2).toString('latin1'), 'xlsx is a zip file').toBe('PK');
        const sheet = await DAP.readXlsx(file);
        const headerRow = sheet.findIndex(r => r[0] === 'Employee');
        expect(sheet[headerRow], 'Excel headers').toEqual(DAP.summaryColumns);
        expect(sheet.length - headerRow - 1, 'Excel rows').toBe(rows.length);
      });
      const pdf = await da.downloadTable('summary', 'PDF');
      expect(pdf.suggestedFilename()).toBe(`${base}.pdf`);
      await withFile(pdf, bytes => {
        expect(bytes.subarray(0, 4).toString('latin1')).toBe('%PDF');
        expect(bytes.length).toBeGreaterThan(10000);
      });
    });

    // CSV for current, previous and older months: the rows and the period in the name follow the month
    const periods = [
      { name: 'current month', pick: (bs: { year: number; month: number }) => bs },
      { name: 'previous month', pick: (bs: { year: number; month: number }) => (bs.month > 1 ? { year: bs.year, month: bs.month - 1 } : { year: bs.year - 1, month: 12 }) },
      { name: 'older month (Poush 2082)', pick: () => OLDER_MONTH },
    ];
    for (const p of periods) {
      test(`Summary CSV for the ${p.name} matches that period`, async ({ page }) => {
        const da = new DAP(page);
        await da.openPage();
        const { year, month } = p.pick(await da.currentBsMonth());
        const data = (await da.openMonth(year, month)).data!;
        const download = await da.downloadTable('summary', 'CSV');
        const [from] = bsRange(data.period_meta.nepali_period_label);
        expect(download.suggestedFilename(), 'File name carries the period').toContain(from.replace(/-/g, '_'));
        await withFile(download, bytes => {
          const csv = DAP.parseCsv(bytes.toString('utf8')).slice(1);
          expect(csv.length).toBe(data.data.length);
          const byName = new Map(data.data.map(r => [r.employee, r]));
          const wrong = csv.filter(r => String(byName.get(r[0])?.present) !== r[3] || String(byName.get(r[0])?.working_days) !== r[2]);
          expect(wrong.map(r => r[0]).slice(0, 10), 'Rows whose numbers differ from the period data').toEqual([]);
        });
      });
    }

    test('Summary CSV after company filter and search holds only matching rows', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage({ ...DATA_PARAMS, company_name: COMPANY });
      await da.search('Shrestha');
      const shown = (await da.infoNumbers()).total;
      expect(shown).toBeGreaterThan(0);
      const download = await da.downloadTable('summary', 'CSV');
      expect(download.suggestedFilename()).toContain(`Company_${COMPANY.replace(/[^a-zA-Z0-9]+/g, '_')}`);
      await withFile(download, bytes => {
        const body = DAP.parseCsv(bytes.toString('utf8')).slice(1);
        expect(body.length, 'Only the searched rows').toBe(shown);
        expect(body.every(r => r[1] === COMPANY && r.join(' ').includes('Shrestha'))).toBe(true);
      });
    });

    test('Summary CSV of an empty search has only the header row', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage(DATA_PARAMS);
      await da.search('zzqq-no-such-employee');
      await expect(da.emptyRow).toBeVisible();
      await withFile(await da.downloadTable('summary', 'CSV'), bytes => {
        expect(DAP.parseCsv(bytes.toString('utf8'))).toEqual([DAP.summaryColumns]);
      });
    });

    test('Repeated summary downloads give the same file', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage(DATA_PARAMS);
      const files: Buffer[] = [];
      for (let i = 0; i < 3; i++) await withFile(await da.downloadTable('summary', 'CSV'), bytes => { files.push(bytes); });
      expect(files[1].equals(files[0]) && files[2].equals(files[0]), 'Same bytes each time').toBe(true);
    });

    test('Summary Print opens a print view with every row; Copy copies every row', async ({ page }) => {
      const da = new DAP(page);
      const rows = (await da.openPage(DATA_PARAMS)).data!.data.length;
      // The print view prints and closes itself straight away, so keep it open long enough to check it
      await page.evaluate(() => {
        const open = window.open.bind(window);
        window.open = (...args: Parameters<typeof window.open>) => { const w = open(...args); if (w) { w.print = () => {}; w.close = () => {}; } return w; };
      });
      const [popup] = await Promise.all([page.waitForEvent('popup'), da.summaryWrapper.getByRole('button', { name: 'Print' }).click()]);
      await expect(popup.locator('table tbody tr')).toHaveCount(rows);
      await expect(popup.locator('table thead th')).toHaveText(DAP.summaryColumns);
      await popup.close();
      await da.summaryWrapper.getByRole('button', { name: 'Copy' }).click();
      await expect(da.copyMessage).toContainText(`Copied ${rows} rows to clipboard`);
    });

    test('Employee Detail exports: CSV, Excel, PDF of the daily log', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage(DATA_PARAMS);
      await da.openEmployee('Aakrit Dahal');
      const log = await da.detailLog();
      const csv = await da.downloadTable('detail', 'CSV');
      expect(csv.suggestedFilename()).toBe('Employee_Detail_Aakrit_Dahal.csv');
      await withFile(csv, bytes => {
        const rows = DAP.parseCsv(bytes.toString('utf8'));
        expect(rows[0]).toEqual(DAP.detailColumns);
        expect(rows.slice(1), 'CSV rows = daily log on screen').toEqual(log);
      });
      const excel = await da.downloadTable('detail', 'Excel');
      expect(excel.suggestedFilename()).toBe('Employee_Detail_Aakrit_Dahal.xlsx');
      await withFile(excel, async (_bytes, file) => {
        const sheet = await DAP.readXlsx(file);
        const headerRow = sheet.findIndex(r => r[0] === 'Date');
        expect(sheet[headerRow]).toEqual(DAP.detailColumns);
        expect(sheet.length - headerRow - 1).toBe(log.length);
      });
      const pdf = await da.downloadTable('detail', 'PDF');
      expect(pdf.suggestedFilename()).toBe('Employee_Detail_Aakrit_Dahal.pdf');
      await withFile(pdf, bytes => expect(bytes.subarray(0, 4).toString('latin1')).toBe('%PDF'));
    });

    test('Employee Detail "Download Image" and "Download PDF" save the whole detail', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage(DATA_PARAMS);
      await da.openEmployee('Aakrit Dahal');
      const image = await da.downloadDetail('image');
      expect(image.suggestedFilename()).toBe('Employee_Detail_Aakrit_Dahal.png');
      await withFile(image, bytes => {
        expect(bytes.subarray(1, 4).toString('latin1')).toBe('PNG');
        expect(bytes.length).toBeGreaterThan(50000);
      });
      await expect(da.downloadImageButton, 'Button comes back after the capture').toHaveText(/Download Image/);
      const pdf = await da.downloadDetail('pdf');
      expect(pdf.suggestedFilename()).toBe('Employee_Detail_Aakrit_Dahal.pdf');
      await withFile(pdf, bytes => expect(bytes.subarray(0, 4).toString('latin1')).toBe('%PDF'));
      await expect(da.downloadPdfButton).toHaveText(/Download PDF/);
    });

    test('Employee Detail CSV after searching the log holds only matching rows', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage(DATA_PARAMS);
      await da.openEmployee('Aakrit Dahal');
      await da.detailSearch.fill('Present');
      const shown = await da.detailLog();
      await withFile(await da.downloadTable('detail', 'CSV'), bytes => {
        expect(DAP.parseCsv(bytes.toString('utf8')).slice(1)).toEqual(shown);
      });
    });

    // Server-side export button in the Filter card
    const serverExports = [
      { name: 'data month (Kartik 2083)', params: DATA_PARAMS },
      { name: 'data month + company', params: { ...DATA_PARAMS, company_name: COMPANY } },
    ];
    for (const e of serverExports) {
      test(`"Export to Excel" downloads the report: ${e.name}`, async ({ page }, testInfo) => {
        const da = new DAP(page);
        await da.openPage(e.params);
        await da.expandFilters();
        const download = page.waitForEvent('download', { timeout: 60000 }).catch(() => null);
        const [response] = await Promise.all([
          page.waitForResponse(r => r.url().includes('/detailed-reports/export'), { timeout: 60000 }),
          // The click waits for the server's answer, and a whole month can take longer than the usual 20 s
          da.exportToExcelButton.click({ timeout: 60000 }),
        ]);
        if (!response.ok()) await testInfo.attach('export-error', { body: await page.screenshot(), contentType: 'image/png' });
        expect(response.status(), 'Export to Excel should not fail on the server').toBe(200);
        const file = await download;
        expect(file, 'A file should download').not.toBeNull();
        expect(file!.suggestedFilename()).toMatch(/\.xlsx$/);
      });
    }
  });

  // ================= Edge cases =================
  test.describe('Edge cases', () => {
    test('Loading message shows while the summary is computed', async ({ page }) => {
      const da = new DAP(page);
      await page.route('**/attendance/detailed-reports/summary**', async route => {
        await new Promise(r => setTimeout(r, 2500));
        await route.continue();
      });
      await page.goto(DAP.path);
      await expect(da.summaryLoading).toBeVisible();
      await expect(da.summaryLoading).toContainText('Computing summary metrics');
      await expect(da.summaryLoading).toBeHidden({ timeout: 30000 });
      await expect(da.employeeLinks.first()).toBeVisible();
    });

    test('Summary API failure: page stays usable and tells the user', async ({ page }) => {
      const da = new DAP(page);
      const errors: string[] = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.route('**/attendance/detailed-reports/summary**', route => route.fulfill({ status: 500, body: '{"error":"test"}', contentType: 'application/json' }));
      await page.goto(DAP.path);
      await expect(da.summaryLoading).toBeHidden({ timeout: 30000 });
      await expect(da.summaryRows.locator('td.dataTables_empty')).toHaveText('No data available in table');
      expect(errors, 'No script errors').toEqual([]);
      await da.expandFilters();
      await expect(da.filterButton, 'Filters still usable').toBeEnabled();
      await expect(da.toast, 'User should be told the report failed (the Detail tab does this with "Failed to load employee detail.")').toBeVisible();
    });

    test('Detail API failure shows "Failed to load employee detail."', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage(DATA_PARAMS);
      await page.route('**/attendance/detailed-reports/detail**', route => route.fulfill({ status: 500, body: '{}' }));
      await da.search('Aakrit Dahal');
      await da.employeeLinks.first().click();
      await expect(da.toast.filter({ hasText: 'Failed to load employee detail.' })).toBeVisible();
      await expect(da.detailLoading).toBeHidden();
    });

    test('Unknown employee id in the URL shows an empty table', async ({ page }) => {
      const da = new DAP(page);
      const { response, data } = await da.openPage({ user_id: 99999999 });
      expect(response.status()).toBe(200);
      expect(data!.data).toEqual([]);
      await expect(da.summaryRows.locator('td.dataTables_empty')).toHaveText('No data available in table');
      await expect(da.summaryPane).toBeVisible();
    });

    test('Invalid year and month in the URL are handled without a server error', async ({ page }) => {
      const da = new DAP(page);
      const { response } = await da.openPage({ year: 'abc', month: 13 });
      expect(response.status(), 'Bad filter values should be rejected or ignored, not crash (500)').toBeLessThan(500);
    });

    test('A month link without total_days still covers the whole month', async ({ page }) => {
      // e.g. a shared or bookmarked link: ?year=2083&month=8
      const da = new DAP(page);
      await da.openPage();
      const days = await da.daysInMonth(2083, 8);
      const { data } = await da.openPage({ year: 2083, month: 8 });
      expect(bsRange(data!.period_meta.nepali_period_label), 'Period should be the whole of Mangsir 2083').toEqual(['2083-08-01', `2083-08-${pad(days)}`]);
    });

    test('Rapid radius filter changes end on the last choice', async ({ page }) => {
      const da = new DAP(page);
      const total = (await da.openPage(DATA_PARAMS)).data!.data.length;
      await da.expandFilters();
      const calls: Promise<unknown>[] = [];
      page.on('request', r => { if (r.url().includes('/detailed-reports/summary')) calls.push(r.response()); });
      for (const area of ['in_area', 'out_area', 'in_area', ''] as const) {
        await da.radiusAreaSelect.selectOption(area);
        await da.applyRadiusButton.click();
      }
      await expect.poll(() => calls.length).toBe(4);
      await Promise.all(calls);
      await expect(da.summaryLoading).toBeHidden();
      await expect(da.radiusBadge, 'Badge should show the last choice').toHaveText(/Radius: 45m \(All\)/);
      expect((await da.infoNumbers()).total).toBe(total);
    });

    test('Browser refresh keeps the filters', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage({ ...DATA_PARAMS, company_name: COMPANY });
      const before = await da.summaryMeta.innerText();
      const url = page.url();
      await Promise.all([page.waitForResponse(r => r.url().includes('/detailed-reports/summary')), page.reload()]);
      await expect(da.summaryLoading).toBeHidden();
      expect(page.url()).toBe(url);
      await expect(da.summaryMeta).toHaveText(before);
      await expect(da.monthSelect).toContainText(DAP.months[DATA_MONTH.month - 1]);
    });

    test('Back and Forward move between filtered views', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage();
      const current = await da.summaryMeta.innerText();
      await da.expandFilters();
      await da.chooseMonth(DATA_MONTH.year, DATA_MONTH.month);
      await da.applyFilters();
      const kartik = await da.summaryMeta.innerText();
      expect(kartik).not.toBe(current);
      await Promise.all([page.waitForResponse(r => r.url().includes('/detailed-reports/summary')), page.goBack()]);
      await expect(da.summaryMeta).toHaveText(current);
      await Promise.all([page.waitForResponse(r => r.url().includes('/detailed-reports/summary')), page.goForward()]);
      await expect(da.summaryMeta).toHaveText(kartik);
    });

    test('Large list: "All" shows every employee quickly', async ({ page }) => {
      const da = new DAP(page);
      const total = (await da.openPage(DATA_PARAMS)).data!.data.length;
      const start = Date.now();
      await da.showEntries('-1');
      await expect(da.summaryRows).toHaveCount(total);
      const ms = Date.now() - start;
      test.info().annotations.push({ type: 'render time', description: `${total} rows in ${ms} ms` });
      expect(ms).toBeLessThan(5000);
    });

    test('Image/PDF download failure shows an error and the button recovers', async ({ page }) => {
      const da = new DAP(page);
      await da.openPage(DATA_PARAMS);
      await da.openEmployee('Aakrit Dahal');
      // Make the page's screenshot library fail, as a broken download would
      await page.evaluate(() => { (window as any).html2canvas = () => Promise.reject(new Error('simulated failure')); });
      await da.downloadImageButton.click();
      await expect(da.toast.filter({ hasText: 'Failed to generate export.' })).toBeVisible();
      await expect(da.downloadImageButton).toBeEnabled();
      await expect(da.downloadImageButton).toHaveText(/Download Image/);
    });
  });
});
