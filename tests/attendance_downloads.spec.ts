// Attendance downloads (/attendance/detailed-reports), read-only: is everything on screen also in the downloaded file?
//   Employee Summary: PDF, Print (A4 portrait)     Employee Detail: Download Image, Download PDF
// Run:    npx playwright test tests/attendance_downloads.spec.ts --project=chromium
// Report: test-results/attendance-downloads/<browser>/REPORT.md, checks.xlsx and the evidence files
import fs from 'fs';
import path from 'path';
import ExcelJS from 'exceljs';
import { test, expect } from '../fixtures/testFixtures';
import { Capture, DetailedAttendancePage as DAP, PdfFile, PdfText, Picture, SummaryData, SummaryRow } from '../PageObjects/detailed_attendance';

// ===================== CHANGE ONLY THIS PART =====================
// true = run, false = skip
const TEST_CONFIG = {
  employeeSummaryPDF: true,
  employeeSummaryPrint: true,
  employeeDetailImage: true,
  employeeDetailPDF: true,
  filterCombinationTests: true,   // does the PDF follow company / employee / month / fiscal year?
  otherScreenSizes: true,         // the detail capture depends on the window size: repeat it for one employee

  // Which data. mode 'all' needs value ''. Names must be the ones the page offers (a wrong one lists the valid names).
  employeeFilter: { mode: 'all', value: '' } as Filter,             // all | name ('Amir') | id ('189') | list (['Amir', '11033'])
  companyFilter: { mode: 'all', value: '' } as Filter,              // all | one ('Ram Marketing') | list
  fiscalYearFilter: { mode: 'all', value: '' } as Filter,           // all (no fiscal year filter) | one ('83/84') | list
  monthFilter: { mode: 'one', value: 'Kartik 2083' } as Filter,     // all (every month offered, slow) | one | list. Not used with a fiscal year: the page then reports the whole year
};
// Used by the filter combination tests
const COMBINATIONS = { company: 'Highland Distillery Pvt.Ltd.', employee: 'Amir Maharjan', otherMonth: 'Kartik 2082' };
const SCREEN = { width: 1366, height: 768 };                          // normal laptop
const OTHER_SCREENS = [{ width: 1280, height: 720 }, { width: 1920, height: 1080 }];
const KEEP_DETAIL_FILES = 3;   // full PNG/PDF kept for the first employees (a PDF is about 23 MB); the others keep a small picture
const DETAIL_PARTS = 4;        // "all employees" is split into parts so the workers share it
// =================================================================

type Filter = { mode: 'all' | 'one' | 'name' | 'id' | 'list'; value: string | string[] };
type Scope = { company: string; fiscalYear: string; month: string };   // '' = no filter
type Status = 'PASS' | 'FAIL' | 'BLOCKED';
type Check = {
  employee: string; employeeId: number | string; company: string; fiscalYear: string; month: string;
  report: 'Summary' | 'Detail'; download: 'PDF' | 'Print' | 'Image'; check: string;
  missing: string; expected: string; actual: string; reason: string; evidence: string; status: Status;
};

const list = (f: Filter) => (f.mode === 'all' ? [] : [f.value].flat().map(v => v.trim()).filter(Boolean));
const parseMonth = (text: string) => { const [name, year] = text.split(' '); return { year: +year, month: DAP.months.indexOf(name) + 1 }; };

function configErrors(): string[] {
  const c = TEST_CONFIG, errors: string[] = [];
  const modes: [string, Filter, string[]][] = [
    ['employeeFilter', c.employeeFilter, ['all', 'name', 'id', 'list']], ['companyFilter', c.companyFilter, ['all', 'one', 'list']],
    ['fiscalYearFilter', c.fiscalYearFilter, ['all', 'one', 'list']], ['monthFilter', c.monthFilter, ['all', 'one', 'list']],
  ];
  for (const [name, f, allowed] of modes) {
    const values = [f.value].flat().filter(v => v.trim());
    if (!allowed.includes(f.mode)) errors.push(`${name}: mode '${f.mode}' is not one of ${allowed.join(', ')}`);
    else if (f.mode === 'all' && values.length) errors.push(`${name}: mode 'all' and value '${values.join(', ')}' contradict each other. Clear the value or change the mode`);
    else if (f.mode !== 'all' && !values.length) errors.push(`${name}: mode '${f.mode}' needs a value`);
    else if (['one', 'name', 'id'].includes(f.mode) && values.length > 1) errors.push(`${name}: mode '${f.mode}' takes one value; use mode 'list' for several`);
  }
  if (c.monthFilter.mode !== 'all') for (const m of list(c.monthFilter)) { const p = parseMonth(m); if (!p.month || !(p.year > 2000)) errors.push(`monthFilter: '${m}' should look like 'Kartik 2083'`); }
  if (c.monthFilter.mode !== 'one' && c.fiscalYearFilter.mode !== 'all') errors.push('monthFilter and fiscalYearFilter: with a fiscal year the page ignores the month, so several months would give the same report. Use one of the two');
  if (![c.employeeSummaryPDF, c.employeeSummaryPrint, c.employeeDetailImage, c.employeeDetailPDF, c.filterCombinationTests].some(Boolean)) errors.push('Every scenario is false: nothing to run');
  return errors;
}

// ---------- evidence and records ----------

const outDir = () => { const d = path.join(test.info().project.outputDir, 'attendance-downloads', test.info().project.name); fs.mkdirSync(d, { recursive: true }); return d; };
const slug = (t: string) => t.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
const scopeName = (s: Scope) => [s.company || 'All companies', s.fiscalYear ? `FY ${s.fiscalYear}` : '', s.month].filter(Boolean).join(', ');
const cut = (t: string, n = 300) => (t.length > n ? t.slice(0, n) + '...' : t);

function saveRecords(checks: Check[], meta: Record<string, unknown> = {}) {
  const dir = path.join(outDir(), 'records');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, slug(test.info().title) + '.json'), JSON.stringify({ test: test.info().title, meta, checks }));
}

// Fail the test with one line per kind of problem (every employee is in the report)
function expectClean(checks: Check[]) {
  const blocked = checks.filter(c => c.status === 'BLOCKED');
  if (blocked.length) test.info().annotations.push({ type: 'blocked', description: blocked.map(b => `${b.employee}: ${b.reason}`).join('; ') });
  expect(groupDefects(checks).map(g => `${g.employees} x ${g.report} ${g.download}, ${g.check}: ${g.what}. ${g.reason}`), 'Problems found (details per employee: REPORT.md and checks.xlsx)').toEqual([]);
  test.skip(blocked.length > 0, `BLOCKED, so not a pass: ${blocked.length} checks could not be done`);
}

function groupDefects(checks: Check[]) {
  const groups = new Map<string, Check & { employees: number; what: string }>();
  for (const c of checks.filter(x => x.status === 'FAIL')) {
    const what = c.missing.replace(/ \[[^\]]*\]/g, '') || cut(c.actual, 120);   // columns without the employee's own values
    const key = [c.report, c.download, c.check, what].join('|');
    const g = groups.get(key);
    if (g) g.employees++; else groups.set(key, { ...c, employees: 1, what });
  }
  return [...groups.values()].sort((a, b) => b.employees - a.employees);
}

// ---------- opening the report ----------

async function openScope(da: DAP, s: Scope, userId?: number) {
  const params: Record<string, string | number> = {};
  if (s.month) { const m = parseMonth(s.month); Object.assign(params, m, { total_days: await da.daysInMonth(m.year, m.month) }); }
  if (s.fiscalYear) {
    const years = await da.filterOptions('fiscal_year'), y = years.find(o => o.text === s.fiscalYear);
    if (!y) throw new Error(`Fiscal year '${s.fiscalYear}' is not offered. Available: ${years.map(o => o.text).join(', ')}`);
    params.fiscal_year = y.value;
  }
  if (s.company) {
    const companies = await da.filterOptions('company_name');
    if (!companies.some(o => o.text === s.company)) throw new Error(`Company '${s.company}' is not offered. Available: ${companies.map(o => o.text).join(', ')}`);
    params.company_name = s.company;
  }
  if (userId) params.user_id = userId;
  return da.openPage(params);
}

// The scopes the configuration asks for (needs the page: 'all' months are the ones it offers)
async function scopes(da: DAP): Promise<Scope[]> {
  await da.openPage();
  const c = TEST_CONFIG;
  let months = list(c.monthFilter);
  if (c.monthFilter.mode === 'all') {
    const now = await da.currentBsMonth();
    months = (await da.filterOptions('year')).flatMap(y => DAP.months.map((m, i) => ({ name: `${m} ${y.text}`, y: +y.text, m: i + 1 }))).filter(x => x.y < now.year || x.m <= now.month).map(x => x.name);
  }
  const or = (values: string[]) => (values.length ? values : ['']);
  const result: Scope[] = [];
  for (const company of or(list(c.companyFilter))) {
    if (c.fiscalYearFilter.mode !== 'all') for (const fiscalYear of list(c.fiscalYearFilter)) result.push({ company, fiscalYear, month: '' });
    else for (const month of months) result.push({ company, fiscalYear: '', month });
  }
  return result;
}

// Employees chosen by employeeFilter out of the ones in the report
function chosenEmployees(rows: SummaryRow[]): SummaryRow[] {
  const f = TEST_CONFIG.employeeFilter;
  if (f.mode === 'all') return rows;
  const picked = new Set<SummaryRow>();
  for (const v of list(f)) {
    const found = rows.filter(r => (f.mode !== 'name' && String(r.user_id) === v) || (f.mode !== 'id' && r.employee.toLowerCase().includes(v.toLowerCase())));
    if (!found.length) throw new Error(`Employee '${v}' is not in this report. ${rows.length} available, e.g. ${rows.slice(0, 5).map(r => `${r.employee} (${r.user_id})`).join(', ')}`);
    found.forEach(r => picked.add(r));
  }
  return [...picked];
}

const isHalfDay = (leave: number) => Math.abs(leave % 1) === 0.5;
const label = (s: Scope) => ({ company: s.company || 'All', fiscalYear: s.fiscalYear || 'All', month: s.month || 'whole fiscal year' });

function blockedCheck(s: Scope, report: Check['report'], download: Check['download'], status: number, employee = 'All', check = 'Report opens'): Check {
  return { employee, employeeId: '-', ...label(s), report, download, check, missing: 'whole report', expected: 'Report data', actual: `HTTP ${status}`,
    reason: `The server failed (HTTP ${status}), so there is no source data to compare`, evidence: '-', status: 'BLOCKED' };
}

// ---------- summary PDF and Print ----------

const plain = (t: string) => t.replace(/\s+/g, '').toLowerCase();

// Find every summary cell in the file. Cells of one column start at the same x and come in row order.
function readSummaryCells(pdf: PdfFile, rows: string[][]) {
  const count = new Map<string, number>();
  pdf.items.forEach(i => count.set(i.font, (count.get(i.font) ?? 0) + 1));
  const headerFont = pdf.items.find(i => plain(i.text) === 'employee')?.font;
  const headerItems = pdf.items.filter(i => i.font === headerFont);
  const firstCell = pdf.items.findIndex(i => i.font !== headerFont && plain(rows[0][0]).startsWith(plain(i.text)));
  const size = pdf.items[firstCell]?.size;
  const body = pdf.items.filter((i, n) => n >= firstCell && i.font !== headerFont && Math.abs(i.size - size) < 0.1);
  const starts: { x: number; n: number }[] = [];
  for (const i of [...body].sort((a, b) => a.x - b.x)) { const last = starts.at(-1); if (last && i.x - last.x < 1.5) last.n++; else starts.push({ x: i.x, n: 1 }); }
  const lefts = starts.filter(s => s.n >= rows.length * 0.5).map(s => s.x);
  const cells = rows.map(() => [] as { text: string; items: PdfText[] }[]);
  lefts.forEach((left, c) => {
    const column = body.filter(i => i.x >= left - 1.5 && i.x < (lefts[c + 1] ?? Infinity) - 1.5);
    let k = 0;
    rows.forEach((row, r) => {
      const items: PdfText[] = [];
      for (let have = 0; have < plain(row[c]).length && k < column.length; k++) { items.push(column[k]); have += plain(column[k].text).length; }
      cells[r][c] = { text: items.map(i => i.text).join(' '), items };
    });
    if (k < column.length && cells.length) cells[rows.length - 1][c].text += ' + extra text';
  });
  const title = pdf.items.slice(0, firstCell).filter(i => i.size > size * 1.2);
  return { cells, lefts, size, title, headerItems };
}

// Text really visible of a cell: letters past the page edge are gone
const visiblePart = (items: PdfText[], width: number) => items.map(i => (i.x + i.width <= width + 0.5 ? i.text : i.x >= width ? '' : i.text.slice(0, Math.floor(((width - i.x) / i.width) * i.text.length)))).join(' ').trim();

type PrintLayout = { tableWidth: number; columns: { text: string; left: number; right: number; hidden: boolean }[]; rows: number };

function checkSummaryFile(pdf: PdfFile, rows: string[][], source: SummaryRow[], s: Scope, download: 'PDF' | 'Print', evidence: string, print?: PrintLayout) {
  const { cells, lefts, size, title, headerItems } = readSummaryCells(pdf, rows);
  const byName = new Map(source.map(r => [r.employee.replace(/\s+/g, ' '), r]));
  const checks: Check[] = [];
  const W = pdf.width, pt = (n: number) => n.toFixed(0);
  // How many print-view pixels fit on the page (from the columns that are on it)
  const pageHolds = print && lefts.length > 1 ? W / ((lefts.at(-1)! - lefts[0]) / (print.columns[lefts.length - 1].left - print.columns[0].left)) : 0;
  const reasonFor = (c: number) => {
    if (print) {
      if (print.columns[c]?.hidden) return `${DAP.summaryColumns[c]} is hidden by the print CSS`;
      return `Outside the page boundary: the print view has the column and print CSS does not hide it, but its table is ${pt(print.tableWidth)} px wide and the A4 portrait page holds only ${pt(pageHolds)} px, even after the browser shrank the text to ${size.toFixed(1)} pt`;
    }
    if (lefts[c] === undefined) return 'Root cause not identified';
    return `Outside the page boundary: the page is ${W.toFixed(1)} pt wide and the table is wider (${DAP.summaryColumns.map((n, i) => ({ n, x: lefts[i] })).filter(x => x.x !== undefined && x.x > W - 30).map(x => `${x.n} starts at ${pt(x.x!)} pt`).join(', ')}). The values are written in the file, past the page edge`;
  };
  rows.forEach((row, r) => {
    const src = byName.get(row[0].replace(/\s+/g, ' '));
    const base = { employee: row[0], employeeId: src?.user_id ?? '-', ...label(s), company: row[1], report: 'Summary' as const, download, evidence };
    const bad: { c: number; missing: string; expected: string; actual: string; kind: 'edge' | 'value' | 'overlap' }[] = [];
    DAP.summaryColumns.forEach((name, c) => {
      const cell = cells[r][c], seen = cell ? visiblePart(cell.items, W) : '';
      if (cell && plain(cell.text) !== plain(row[c])) bad.push({ c, missing: `${name} [${row[c]}]`, expected: `${name} = ${row[c]}`, actual: `${name} = ${cell.text || 'blank'}`, kind: 'value' });
      else if (plain(seen) !== plain(row[c])) bad.push({ c, missing: `${name} [${row[c]}]`, expected: `${name} = ${row[c]}`, actual: seen ? `${name} cut to "${seen}"` : `${name} not on the page`, kind: 'edge' });
      else if (cell.items.some(i => i.x + i.width > (lefts[c + 1] ?? Infinity) + 0.5)) bad.push({ c, missing: `${name} [${row[c]}]`, expected: `${name} inside its column`, actual: `${name} runs into the next column`, kind: 'overlap' });
    });
    const reasons = [...new Set(bad.map(b => (b.kind === 'edge' ? reasonFor(b.c) : b.kind === 'overlap' ? 'Fixed column width is smaller than the text' : 'Root cause not identified')))];
    checks.push({ ...base, check: 'All 21 values readable', missing: bad.map(b => b.missing).join(', '), expected: bad.length ? bad.map(b => b.expected).join('; ') : '21 values as on screen',
      actual: bad.length ? bad.map(b => b.actual).join('; ') : '21 values as on screen', reason: reasons.join('. '), status: bad.length ? 'FAIL' : 'PASS' });
    const split = DAP.summaryColumns.filter((_, c) => new Set(cells[r][c]?.items.map(i => i.page)).size > 1);
    const pages = new Set(cells[r].flatMap(c => c?.items.map(i => i.page) ?? []));
    if (pages.size > 1) checks.push({ ...base, check: 'Row on one page', missing: '', expected: 'The whole row on one page', actual: `Row split over two pages${split.length ? ` (${split.join(', ')})` : ''}`,
      reason: `Pagination: the row wraps onto several lines and the page break falls inside it (pages ${[...pages].join(' and ')})`, status: 'FAIL' });
    if (src && isHalfDay(src.leave)) {
      const shown = cells[r][6] ? visiblePart(cells[r][6].items, W) : '';
      const ok = shown === row[6] && row[6] === String(src.leave);
      checks.push({ ...base, check: 'Half-day leave', missing: ok ? '' : 'Leave', expected: `Leave ${src.leave} (half day = 0.5)`, actual: `Leave ${shown || 'not shown'}`, reason: ok ? '' : 'Root cause not identified', status: ok ? 'PASS' : 'FAIL' });
    }
  });
  const all = { employee: 'All', employeeId: '-', ...label(s), report: 'Summary' as const, download, evidence };
  const cutTitle = title.filter(i => i.x + i.width > W + 0.5);
  checks.push({ ...all, check: 'Title complete', missing: cutTitle.length ? 'end of the title' : '', expected: 'Whole title on the page', actual: cutTitle.length ? `Title is cut at the page edge ("...${title.map(t => t.text).join('').slice(-25)}")` : 'Whole title on the page',
    reason: cutTitle.length ? 'Outside the page boundary: the title is one long word (underscores, no spaces), so it cannot wrap' : '', status: cutTitle.length ? 'FAIL' : 'PASS' });
  const withHeader = new Set(headerItems.filter(i => plain(i.text) === 'employee').map(i => i.page)).size;
  checks.push({ ...all, check: 'Headers on every page', missing: withHeader === pdf.pages ? '' : 'column headers', expected: `${pdf.pages} pages with headers`, actual: `${withHeader} pages with headers`, reason: withHeader === pdf.pages ? '' : 'Root cause not identified', status: withHeader === pdf.pages ? 'PASS' : 'FAIL' });
  return checks;
}

async function makeSummaryFile(da: DAP, download: 'PDF' | 'Print', name: string) {
  const file = path.join(outDir(), `${name}.pdf`);
  let print: PrintLayout | undefined;
  if (download === 'PDF') await DAP.save(await da.downloadTable('summary', 'PDF'), file);
  else {
    const view = await da.openPrintView();
    print = await view.evaluate(() => ({
      tableWidth: document.querySelector('table')!.getBoundingClientRect().width, rows: document.querySelectorAll('tbody tr').length,
      columns: [...document.querySelectorAll('thead th')].map(h => { const r = h.getBoundingClientRect(), css = getComputedStyle(h); return { text: h.textContent!.trim(), left: r.left, right: r.right, hidden: css.display === 'none' || css.visibility === 'hidden' }; }),
    }));
    // What the browser prints on A4 portrait. No margins = the most room a user can give it
    await view.pdf({ path: file, format: 'A4', printBackground: true });
    await view.close();
  }
  fs.writeFileSync(file.replace(/pdf$/, 'png'), await DAP.pdfPageImage(file));
  return { file, pdf: await DAP.readPdf(file), print };
}

// Source rows for one summary report: what the page shows, checked against the data the server sent
async function sourceRows(da: DAP, data: SummaryData) {
  const rows = await da.allSummaryRows();
  expect(rows.map(r => r[0].replace(/\s+/g, ' ')).sort(), 'Employees on screen = employees sent by the server').toEqual(data.data.map(r => r.employee.replace(/\s+/g, ' ')).sort());
  return rows;
}

// ---------- detail image and PDF ----------

// Is something drawn here? Counts pixels that differ clearly from the background of that spot
function hasInk(p: Picture, b: { left: number; top: number; right: number; bottom: number }, scale: number) {
  const x0 = Math.max(0, Math.floor(b.left * scale)), x1 = Math.min(p.width, Math.ceil(b.right * scale)), y0 = Math.max(0, Math.floor(b.top * scale)), y1 = Math.min(p.height, Math.ceil(b.bottom * scale));
  const at = (x: number, y: number) => (y * p.width + x) * p.channels;
  const o = at(x0, y0);
  let ink = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = at(x, y);
    if (Math.abs(p.data[i] - p.data[o]) + Math.abs(p.data[i + 1] - p.data[o + 1]) + Math.abs(p.data[i + 2] - p.data[o + 2]) > 90 && ++ink >= 4) return true;
  }
  return false;
}

function checkDetail(p: Picture, cap: Capture, log: string[][], src: SummaryRow, kpis: Record<string, string | number>, points: { hours: number; loginLogout: number; days: { date: string; dot: 'Login' | 'Logout'; hour: number }[] }, s: Scope, download: 'PDF' | 'Image', evidence: string, pages?: { from: number; to: number; insideWidth: boolean }[]) {
  const checks: Check[] = [], scale = p.width / cap.width, edge = Math.min(cap.width, cap.tableRight);
  const base = { employee: src.employee, employeeId: src.user_id, ...label(s), company: src.company, report: 'Detail' as const, download, evidence };
  const add = (check: string, missing: string, expected: string, actual: string, reason: string, status: Status) => checks.push({ ...base, check, missing, expected, actual, reason, status });
  const missing: string[] = [], actual: string[] = [], reasons = new Set<string>();
  DAP.detailColumns.forEach((name, c) => {
    const values = log.map((row, r) => ({ value: row[c], cell: cap.rows[r]?.[c], r })).filter(v => v.value !== '');
    const past = values.filter(v => v.cell && v.cell.right > edge + 0.5);
    const lost = values.filter(v => !v.cell || v.cell.text !== v.value || (v.cell.right <= edge + 0.5 && !hasInk(p, v.cell, scale)));
    const over = values.filter(v => v.cell?.overflow);
    const headerCut = cap.headers[c].right > edge + 0.5;
    if (past.length || headerCut) {
      const real = [...new Set(past.map(v => v.value))].filter(v => v !== '-');
      missing.push(`${name} [${past.length ? `${past.length} values, e.g. ${cut(real[0] ?? past[0].value, 40)}` : 'heading only: no values in this period'}]`);
      actual.push(cap.headers[c].left < edge ? `${name} partly cut` : `${name} not in the picture`);
      reasons.add(`Clipped when captured: the daily log is ${cap.tableWidth.toFixed(0)} px wide but the capture is ${cap.width.toFixed(0)} px, and the part hidden behind the table's sideways scroll is not drawn`);
    }
    if (lost.length) { missing.push(`${name} [${lost.length} values] wrong or not drawn`); actual.push(`${name}: ${lost.length} values wrong or not drawn`); reasons.add('Root cause not identified'); }
    if (over.length) { missing.push(`${name} [${over.length} values] overlapping`); actual.push(`${name}: ${over.length} values run out of their cell`); reasons.add('Text is wider than its cell'); }
  });
  add('All 16 log columns readable', missing.join(', '), `16 columns x ${log.length} days as on screen`, actual.join('; ') || 'As on screen', [...reasons].join('. '), missing.length ? 'FAIL' : 'PASS');
  if (cap.rows.length !== log.length) add('Every day in the log', `${log.length - cap.rows.length} days`, `${log.length} days`, `${cap.rows.length} days`, 'Root cause not identified', 'FAIL');

  for (const [key, title] of [['hours', 'Hours worked per day chart'], ['loginLogout', 'Login/Logout chart']] as const) {
    const chart = cap.charts[key], lostPoints = chart.points.filter(b => b.left > cap.width - 1).length, lostDays = chart.labels.filter(l => l.right > cap.width + 0.5).map(l => l.text);
    const clipped = chart.box.right > cap.width + 0.5, drawn = !points[key] || (key === 'loginLogout' ? chart.points.filter(b => b.left <= cap.width - 1).every(b => b.right - b.left > 5 && hasInk(p, b, scale)) : hasInk(p, chart.box, scale)), complete = chart.points.length === points[key];
    const ok = !clipped && drawn && complete;
    // The chart's axis runs from 6 AM to midnight
    const offAxis = key === 'loginLogout' ? points.days.filter(d => d.hour < 6 || d.hour > 24) : [];
    add(`${title} complete`, ok ? '' : clipped ? 'right side of the chart' : 'chart points', `${points[key]} points, whole chart in the picture`,
      ok ? 'As expected' : clipped ? `Right side cut: ${lostPoints} of ${points[key]} points and ${lostDays.length} dates missing${lostDays.length ? ` (from ${lostDays[0]})` : ''}` : drawn ? `${chart.points.length} of ${points[key]} points` : offAxis.length ? `${offAxis.length} times not drawn: ${offAxis.map(d => `${d.dot} of ${d.date} at ${d.hour}`).join(', ')}` : 'Not every point is drawn',
      ok ? '' : clipped ? `Rendering: the chart keeps the size it had on screen, while the capture lays the page out ${cap.width.toFixed(0)} px wide, so its right edge (${chart.box.right.toFixed(0)} px) falls outside` : offAxis.length ? 'The chart axis starts at 6 AM, so an earlier time (e.g. a logout after midnight) falls outside it. The page itself shows the same' : 'Root cause not identified', ok ? 'PASS' : 'FAIL');
  }

  // Each dot must stand above its own date (the dots come in the order: all logins, then all logouts)
  const { points: dots, ticks, labels } = cap.charts.loginLogout, middle = (b: { left: number; right: number }) => (b.left + b.right) / 2;
  if (dots.length && dots.length === points.days.length) {
    const wrong = points.days.filter((d, i) => { const tick = ticks[labels.findIndex(l => l.text === d.date)]; return !tick || Math.abs(middle(dots[i]) - middle(tick)) > 4; }).map(d => `${d.dot} of ${d.date}`);
    add('Login/Logout dots on the right date', cut(wrong.join(', '), 150), 'Each dot above its own date', wrong.length ? `${wrong.length} dots stand above another date: ${cut(wrong.join(', '), 150)}` : 'As expected',
      wrong.length ? 'The chart places dots by their order, not by their date: a day without a login or logout moves the later dots to the left. The page itself shows the same' : '', wrong.length ? 'FAIL' : 'PASS');
  }

  const kpiBad = Object.entries(cap.kpis).filter(([, k]) => !k.text || k.right > cap.width || !hasInk(p, k, scale)).map(([id]) => id);
  add('KPI cards readable', kpiBad.join(', '), `${Object.keys(cap.kpis).length} KPI values`, kpiBad.length ? `Not readable: ${kpiBad.join(', ')}` : 'All readable', kpiBad.length ? 'Root cause not identified' : '', kpiBad.length ? 'FAIL' : 'PASS');
  if (isHalfDay(src.leave)) {
    const k = cap.kpis.leave, ok = Number(k.text) === src.leave && Number(kpis.leave_days) === src.leave && hasInk(p, k, scale);
    add('Half-day leave', ok ? '' : 'Leave Days', `Leave Days ${src.leave} (half day = 0.5)`, `Leave Days ${k.text}`, ok ? '' : 'Root cause not identified', ok ? 'PASS' : 'FAIL');
  }
  if (pages) {
    const whole = (b: { top: number; bottom: number }) => pages.some(g => b.top / cap.height >= g.from - 0.0005 && b.bottom / cap.height <= g.to + 0.0005);
    const split = cap.rows.filter(r => r.length && !whole(r[0])).map(r => r[0].text);
    const ok = !split.length && pages.every(g => g.insideWidth) && pages[0].from === 0 && pages.at(-1)!.to > 0.999;
    add('Page breaks keep every row whole', split.join(', '), 'Every day whole on at least one page', ok ? `${pages.length} pages, every day whole` : `Not whole: ${split.join(', ') || 'picture edge'}`, ok ? '' : 'Pagination: the picture is cut at a fixed height, not between rows', ok ? 'PASS' : 'FAIL');
  }
  return checks;
}

async function smallPicture(p: Picture, file: string) {
  const { createCanvas, ImageData } = await import('@napi-rs/canvas');
  let rgba = p.data;
  if (p.channels === 3) { rgba = new Uint8ClampedArray(p.width * p.height * 4); for (let i = 0, j = 0; i < p.data.length; i += 3, j += 4) { rgba[j] = p.data[i]; rgba[j + 1] = p.data[i + 1]; rgba[j + 2] = p.data[i + 2]; rgba[j + 3] = 255; } }
  const full = createCanvas(p.width, p.height), small = createCanvas(p.width / 2, p.height / 2);
  full.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba), p.width, p.height), 0, 0);
  small.getContext('2d').drawImage(full, 0, 0, small.width, small.height);
  fs.writeFileSync(file, small.toBuffer('image/jpeg', 60));
}

// Download the enabled detail files of one employee and check them against the screen
async function checkEmployee(da: DAP, src: SummaryRow, s: Scope, keepFiles: boolean, nameExtra = ''): Promise<Check[]> {
  const { response, data } = await da.openEmployeeById(src.user_id, src.employee);
  const downloads = (['Image', 'PDF'] as const).filter(d => (d === 'Image' ? TEST_CONFIG.employeeDetailImage : TEST_CONFIG.employeeDetailPDF));
  if (!data) return downloads.map(d => blockedCheck(s, 'Detail', d, response.status(), src.employee));
  await da.waitForCharts();
  const log = await da.detailLog(), times = data.charts.login_logout_times, checks: Check[] = [];
  const fields = [[3, 'status'], [12, 'flag'], [13, 'remark'], [14, 'leave_type'], [15, 'leave_status']] as const;
  const differs = data.daily_log.flatMap((d, r) => fields.filter(([c, f]) => plain(String(d[f] ?? '')) !== plain(log[r]?.[c] ?? '')).map(([, f]) => `${d.date} ${f}`));
  expect(differs, `${src.employee}: log on screen = data from the server`).toEqual([]);
  const points = { hours: data.charts.hours_per_day.length, loginLogout: times.filter(t => t.login_hour !== null).length + times.filter(t => t.logout_hour !== null).length,
    days: (['Login', 'Logout'] as const).flatMap(dot => times.flatMap(t => ((dot === 'Login' ? t.login_hour : t.logout_hour) === null ? [] : [{ date: t.date, dot, hour: (dot === 'Login' ? t.login_hour : t.logout_hour)! }]))) };
  for (const d of downloads) {
    const name = slug(`detail ${src.employee} ${src.user_id} ${s.company} ${s.fiscalYear} ${s.month} ${nameExtra}`), file = path.join(outDir(), `${name}.${d === 'Image' ? 'png' : 'pdf'}`);
    const bytes = await DAP.save(await da.downloadDetail(d === 'Image' ? 'image' : 'pdf'), file);
    const pdf = d === 'PDF' ? DAP.readPicturePdf(bytes) : null, picture = pdf ? pdf.picture : await DAP.readPng(bytes);
    let evidence = path.basename(file);
    if (!keepFiles) { fs.rmSync(file); evidence = `${name}-${d.toLowerCase()}.jpg`; await smallPicture(picture, path.join(outDir(), evidence)); }
    checks.push(...checkDetail(picture, await da.lastCapture(), log, src, data.kpis, points, s, d, evidence, pdf?.pages));
  }
  return checks;
}

// ---------- tests ----------

test.use({ video: 'off', trace: 'off' });   // the downloads are the evidence; a trace would copy every 23 MB PDF

test.describe('Attendance downloads', () => {
  test.describe.configure({ mode: 'parallel', timeout: 2 * 60 * 60 * 1000 });   // hundreds of employees in one test
  test.use({ actionTimeout: 20000, viewport: SCREEN });
  const errors = configErrors();
  if (errors.length) {
    test('TEST_CONFIG is valid', () => { expect(errors, 'Fix TEST_CONFIG at the top of tests/attendance_downloads.spec.ts').toEqual([]); });
    return;
  }
  const C = TEST_CONFIG;
  test.afterAll(() => writeReport());

  for (const [download, on] of [['PDF', C.employeeSummaryPDF], ['Print', C.employeeSummaryPrint]] as const) {
    test(`Employee Summary ${download}: every value of every employee is readable`, async ({ page }) => {
      test.skip(!on, `Switched off in TEST_CONFIG (employeeSummary${download})`);
      const da = new DAP(page), checks: Check[] = [], meta = { available: 0, tested: 0, files: 0 };
      for (const s of await scopes(da)) {
        const { response, data } = await openScope(da, s);
        if (!data) { checks.push(blockedCheck(s, 'Summary', download, response.status())); continue; }
        const chosen = chosenEmployees(data.data);
        meta.available = Math.max(meta.available, data.data.length); meta.tested = Math.max(meta.tested, chosen.length);
        // All employees: one file. Chosen employees: one filtered report each.
        for (const e of C.employeeFilter.mode === 'all' ? [undefined] : chosen) {
          const own = e ? (await openScope(da, s, e.user_id)).data! : data;
          const rows = await sourceRows(da, own), { file, pdf, print } = await makeSummaryFile(da, download, slug(`summary ${download} ${s.company || 'all companies'} ${s.fiscalYear} ${s.month} ${e?.employee ?? ''}`));
          meta.files++;
          if (print) expect(print.rows, 'Rows in the print view').toBe(rows.length);
          checks.push(...checkSummaryFile(pdf, rows, own.data, s, download, path.basename(file), print));
        }
      }
      saveRecords(checks, meta);
      expectClean(checks);
    });
  }

  const parts = C.employeeFilter.mode === 'all' ? DETAIL_PARTS : 1;
  for (let part = 1; part <= parts; part++) {
    test(`Employee Detail Image and PDF: complete for each employee${parts > 1 ? ` (part ${part} of ${parts})` : ''}`, async ({ page }) => {
      test.skip(!C.employeeDetailImage && !C.employeeDetailPDF, 'Switched off in TEST_CONFIG (employeeDetailImage, employeeDetailPDF)');
      const da = new DAP(page), checks: Check[] = [], meta = { available: 0, tested: 0, files: 0 };
      await da.keepStaticFiles();
      try {
        for (const s of await scopes(da)) {
          const { response, data } = await openScope(da, s);
          if (!data) { if (part === 1) checks.push(blockedCheck(s, 'Detail', 'Image', response.status())); continue; }
          await da.watchCapture();
          const chosen = chosenEmployees(data.data), mine = chosen.map((e, i) => ({ e, i })).filter(x => x.i % parts === part - 1);
          meta.available = Math.max(meta.available, data.data.length); meta.tested += mine.length;
          for (const { e, i } of mine) {
            // One slow answer must not stop the others: reload and try once more, then report BLOCKED
            let result: Check[] = [];
            for (let attempt = 1; attempt <= 2; attempt++) {
              try {
                if (attempt === 2) { await openScope(da, s); await da.watchCapture(); }
                result = await checkEmployee(da, e, s, i < KEEP_DETAIL_FILES);
              } catch (error) {
                if (error instanceof TypeError || error instanceof ReferenceError) throw error;   // a mistake in this test, not in the app
                result = [{ ...blockedCheck(s, 'Detail', 'Image', 0, e.employee), actual: cut(String(error).split('\n')[0]), reason: 'Could not be checked, also not after a reload. Root cause not identified' }];
              }
              if (!result.some(c => c.status === 'BLOCKED')) break;
            }
            checks.push(...result);
            meta.files += Number(C.employeeDetailImage) + Number(C.employeeDetailPDF);
          }
        }
      } finally { saveRecords(checks, meta); }
      expectClean(checks);
    });
  }

  for (const size of OTHER_SCREENS) {
    test.describe(`Window ${size.width} x ${size.height}`, () => {
      test.use({ viewport: size });
      test(`Employee Detail Image and PDF: complete for one employee in a ${size.width} px window`, async ({ page }) => {
        test.skip(!C.otherScreenSizes || !(C.employeeDetailImage || C.employeeDetailPDF), 'Switched off in TEST_CONFIG (otherScreenSizes)');
        const da = new DAP(page), s = (await scopes(da))[0], { response, data } = await openScope(da, s);
        await da.watchCapture();
        const checks = data ? await checkEmployee(da, chosenEmployees(data.data)[0], s, true, `${size.width}px`) : [blockedCheck(s, 'Detail', 'Image', response.status())];
        checks.forEach(c => { c.check += ` (${size.width} px window)`; });
        saveRecords(checks, { files: data ? Number(C.employeeDetailImage) + Number(C.employeeDetailPDF) : 0 });
        expectClean(checks);
      });
    });
  }

  test('Summary PDF follows the selected filters', async ({ page }) => {
    test.skip(!C.filterCombinationTests, 'Switched off in TEST_CONFIG (filterCombinationTests)');
    const da = new DAP(page), checks: Check[] = [], X = COMBINATIONS, main = 'Kartik 2083';
    await da.openPage();
    const base = (await openScope(da, { company: '', fiscalYear: '', month: main })).data!;
    const person = base.data.find(r => r.employee === X.employee);
    expect(person, `COMBINATIONS.employee '${X.employee}' is in ${main}`).toBeTruthy();
    const years = (await da.filterOptions('fiscal_year')).map(o => o.text);
    const combos: { name: string; s: Scope; user?: SummaryRow }[] = [
      { name: 'one company', s: { company: X.company, fiscalYear: '', month: main } },
      { name: 'one employee', s: { company: '', fiscalYear: '', month: main }, user: person },
      { name: 'company + employee', s: { company: person!.company, fiscalYear: '', month: main }, user: person },
      { name: 'another month', s: { company: '', fiscalYear: '', month: X.otherMonth } },
      ...years.map(y => ({ name: `employee + fiscal year ${y}`, s: { company: '', fiscalYear: y, month: main }, user: person })),
    ];
    let files = 0;
    for (const { name, s, user } of combos) {
      const { response, data } = await openScope(da, s, user?.user_id);
      const check = `Filter: ${name}`;
      if (!data) { checks.push(blockedCheck(s, 'Summary', 'PDF', response.status(), user?.employee, check)); continue; }
      const rows = await sourceRows(da, data), { file, pdf } = await makeSummaryFile(da, 'PDF', slug(`filter ${name}`));
      files++;
      const { cells, title } = readSummaryCells(pdf, rows), heading = plain(title.map(t => t.text).join(''));
      const meta = data.period_meta, period = plain((s.fiscalYear ? meta.period_label : meta.nepali_period_label).replace(/[^a-zA-Z0-9]+/g, '_'));
      const problems: string[] = [];
      if (rows.some((r, i) => plain(cells[i][0].text) !== plain(r[0]) || plain(cells[i][3].text) !== plain(r[3]))) problems.push('rows in the PDF differ from the screen');
      if (s.company && data.data.some(r => r.company !== s.company)) problems.push(`rows of other companies than ${s.company}`);
      if (user && (data.data.length !== 1 || data.data[0].user_id !== user.user_id)) problems.push(`${data.data.length} employees instead of only ${user.employee}`);
      if (!s.fiscalYear && !heading.includes(period)) problems.push(`the title does not show ${s.month}`);
      if (s.company && !heading.includes(plain(s.company.replace(/[^a-zA-Z0-9]+/g, '_')))) problems.push(`the title does not show ${s.company}`);
      const row = { employee: user?.employee ?? 'All', employeeId: user?.user_id ?? '-', ...label(s), report: 'Summary' as const, download: 'PDF' as const, check, evidence: path.basename(file) };
      checks.push({ ...row, missing: '', expected: `Only the selected data (${rows.length} employees on screen)`, actual: problems.join('; ') || `${rows.length} employees, ${meta.nepali_period_label}`, reason: problems.length ? 'Root cause not identified' : '', status: problems.length ? 'FAIL' : 'PASS' });
      // Only for the fiscal year (Shrawan-Ashar) this month belongs to; in the others the month cannot apply
      const m = parseMonth(main), inYear = String((m.month >= 4 ? m.year : m.year - 1) % 100);
      if (s.fiscalYear.startsWith(inYear) && !meta.nepali_period_label.includes(main)) {
        checks.push({ ...row, check: 'Month is kept when a fiscal year is chosen', missing: '', expected: main, actual: meta.nepali_period_label, reason: 'The server replaces the selected month with the whole fiscal year. Confirm with the developers whether this is intended', status: 'FAIL' });
      }
    }
    saveRecords(checks, { files });
    expectClean(checks);
  });
});

// ---------- final report (rebuilt from all records whenever a worker finishes) ----------

async function writeReport() {
  const dir = outDir(), records = path.join(dir, 'records');
  if (!fs.existsSync(records)) return;
  const all: { test: string; meta: Record<string, number>; checks: Check[] }[] = fs.readdirSync(records).map(f => JSON.parse(fs.readFileSync(path.join(records, f), 'utf8')));
  const checks = all.flatMap(a => a.checks), n = (s: Status, list = checks) => list.filter(c => c.status === s).length;
  const of = (text: string) => all.filter(a => a.test.startsWith(text)), uniq = (v: string[]) => [...new Set(v)].join(', ') || '-';
  const half = checks.filter(c => c.check.startsWith('Half-day')), visual = checks.filter(c => c.check.includes('chart') || c.check.startsWith('KPI')), combos = checks.filter(c => c.check.startsWith('Filter:'));
  const cell = (t: unknown) => cut(String(t), 260).replace(/\|/g, '/').replace(/\n/g, ' ');
  const table = (head: string[], rows: unknown[][]) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---|').join('')}`, ...rows.map(r => `| ${r.map(cell).join(' | ')} |`)].join('\n');
  const detail = of('Employee Detail Image and PDF: complete for each');
  const off = Object.entries(TEST_CONFIG).filter(([, v]) => v === false).map(([k]) => k);
  const reports = uniq(checks.map(c => `${c.report} ${c.download}`)).split(', ');
  const text = `# Attendance downloads: ${test.info().project.name}

1. **Employees:** ${Math.max(0, ...all.map(a => a.meta.available ?? 0))} available. Summary: ${Math.max(0, ...of('Employee Summary').map(a => a.meta.tested))} checked. Detail: ${detail.reduce((t, a) => t + a.meta.tested, 0)} checked.
2. **Companies covered:** ${uniq(checks.filter(c => c.employee !== 'All').map(c => c.company))}. **Fiscal years:** ${uniq(checks.map(c => c.fiscalYear))}. **Months:** ${uniq(checks.map(c => c.month))}.
3. **Filter combinations:** ${combos.length} (table below).
4. **Downloads checked:** ${all.reduce((t, a) => t + (a.meta.files ?? 0), 0)}.
5. **Checks:** ${n('PASS')} PASS, ${n('FAIL')} FAIL, ${n('BLOCKED')} BLOCKED.

${table(['Report', 'PASS', 'FAIL', 'BLOCKED'], reports.map(r => { const l = checks.filter(c => `${c.report} ${c.download}` === r); return [r, n('PASS', l), n('FAIL', l), n('BLOCKED', l)]; }))}

## Defects, grouped (one line per employee: checks.xlsx, sheet "Defects")
${table(['Employees', 'Report', 'Check', 'Missing or wrong', 'Reason', 'Example', 'Evidence'], groupDefects(checks).map(g => [g.employee === 'All' ? 'whole report' : g.employees, `${g.report} ${g.download}`, g.check, g.what, g.reason, `${g.employee}: ${g.actual}`, g.evidence]))}

## Half-day leave (0.5 is correct, not a defect)
${half.length ? table(['Employee', 'Report', 'Expected', 'Actual', 'Status'], half.map(c => [c.employee, `${c.report} ${c.download}`, c.expected, c.actual, c.status])) : 'No employee has a half-day leave in this selection.'}

## Charts and KPI cards in the image and PDF
${table(['Check', 'Download', 'PASS', 'FAIL'], [...new Set(visual.map(c => `${c.check}|${c.download}`))].map(k => { const l = visual.filter(c => `${c.check}|${c.download}` === k); return [...k.split('|'), n('PASS', l), n('FAIL', l)]; }))}

## Filter combinations
${table(['Filter', 'Result', 'Detail', 'Evidence'], combos.map(c => [c.check.slice(8), c.status, c.status === 'PASS' ? c.actual : c.reason, c.evidence]))}

## Skipped
- Switched off in TEST_CONFIG: ${off.join(', ') || 'nothing'}.
- Filter combinations are checked with the Summary PDF only: every table download is built from the same rows on screen.

## How it was checked
- Summary PDF and Print: every value is read from the file with its position on the page and compared with the table on screen.
- Image and Detail PDF hold a picture, not text. The test takes each value's position in the capture and checks that something is drawn there. It does not read the letters (no OCR).
- Print is the browser's own A4 portrait output without margins, the most room a user can give it.
`;
  fs.writeFileSync(path.join(dir, 'REPORT.md'), text);
  const book = new ExcelJS.Workbook();
  for (const [name, rows] of [['Defects', checks.filter(c => c.status !== 'PASS')], ['All checks', checks]] as const) {
    const sheet = book.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
    const head: [string, keyof Check, number][] = [['Employee', 'employee', 26], ['Employee ID', 'employeeId', 12], ['Company', 'company', 28], ['Fiscal Year', 'fiscalYear', 12], ['Month', 'month', 14], ['Report', 'report', 10], ['Download', 'download', 10], ['Check', 'check', 32], ['Missing content', 'missing', 50], ['Expected', 'expected', 45], ['Actual', 'actual', 45], ['Reason', 'reason', 60], ['Evidence', 'evidence', 40], ['Status', 'status', 10]];
    sheet.columns = head.map(([header, key, width]) => ({ header, key, width }));
    sheet.addRows(rows as Check[]);
    sheet.getRow(1).font = { bold: true };
    sheet.autoFilter = { from: 'A1', to: { row: 1, column: head.length } };
  }
  await book.xlsx.writeFile(path.join(dir, 'checks.xlsx'));
}
