// Application-wide audit (read-only): every page of the menu, every filter alone and combined, search boxes, page sizes and pages.
// Requests that would save data are stopped in the browser. Results: test-results/app-audit/<browser>/records/*.json;
// `node utils/auditReport.mjs <output folder>` turns them into REPORT.md and coverage.xlsx.
// Pages with their own deeper tests (Detailed Attendance, Merge Outlet, New Outlets) are opened here; their filters are tested there.
import fs from 'fs';
import path from 'path';
import { test, expect } from '../fixtures/testFixtures';
import { AppAuditPage, Field, Table } from '../PageObjects/AppAuditPage';
import { appPages, menuWithoutPage } from '../utils/appPages';

type Status = 'PASS' | 'FAIL' | 'BLOCKED';
type Result = { page: string; menu: string; feature: string; filter: string; scenario: string; expected: string; actual: string; status: Status; evidence: string };

const deepTested: Record<string, string> = {
  '/attendance/detailed-reports': 'tests/detailed_attendance.spec.ts and tests/attendance_downloads.spec.ts',
  '/all/outlet/merge': 'tests/outlets.spec.ts',
  '/new/outlet/lists': 'tests/outlets.spec.ts',
};
// Ticks that load every record at once (e.g. 40,000 approvals): UAT stopped answering for everyone while this was tried on 2026-12-22
const tooHeavy = /^(load_all|all_shop|all_users)$/;
// A page that needs this long to open is a big report: only short periods are tried on it. UAT went down twice on 2026-12-22
// while bigger ones were asked for (Availability Report > This Month, Approval List)
const HEAVY = 3000;
const longPeriod = 'Not run: a longer period on this slow report can take the shared UAT server down (bug 15)';
const SLOW = 25000;   // a page slower than this gets no "every option" loop, to spare the shared UAT server (bug 15)

// Which table column shows what a filter filters
const person = /^(se\/?so|sales person|sales rep|user|user ?name|name|full name|created by|employee( name)?|order by|order person|supervisor|asm( name)?|surveyor|assigned to)$/i;
const columnOf: [RegExp, RegExp][] = [
  [/^(selUser|user_id|selNewUser|tadaSelUser|se_so_id|surveyor_id)$/, person],
  // These also list the people under them, so only a column with the ASM / supervisor can be compared
  [/^(supervisor_id|asm_id|cm_dcm_id)$/, /^(asm( name)?|supervisor|created for)$/i],
  [/^company_name/, /^company$/i], [/^branch_name/, /^branch$/i], [/^approval_status$/, /^verification$/i], [/^settlement_status$/, /settlement status/i],
  [/^status$/, /^(status|contract)$/i], [/^approval_category$/, /^type$/i], [/^sub_type$/, /^(type|title)$/i], [/^(state_id|pradesh|province_id)/, /^(pradesh|provinces?)$/i],
  [/^district_id/, /^districts?$/i], [/^mnuvdc_id/, /^municipality$/i], [/^(outlet_category|ticket_category|category)/, /^category$/i], [/^priority$/, /^priority$/i], [/^designation$/, /^designation$/i],
  [/distributor_id$/, /^distributor/i], [/^order_id$/, /^order (no|id)$/i], [/^payment_to$/, /^payment to$/i], [/^issuing_bank$/, /^issuing bank$/i], [/^deposited_in$/, /^deposited in$/i],
  [/^outlet_id$/, /^outlet$/i], [/^liquors/, /^liquor$/i], [/^(month|duration_id)$/, /^(date|order date|created( date)?|applied date|dated|pi date|sync date|eng date)$/i],
];
const plain = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9ऀ-ॿ.]+/g, ' ').trim();
const sameValue = (cell: string, option: string) => {
  const c = ` ${plain(cell)} `, o = plain(option);
  return !!o && (c.includes(` ${o} `) || (o.length > 5 && c.trim().length > 4 && o.startsWith(c.trim())) || (o.split(' ').length > 2 && c.includes(` ${o.split(' ').slice(0, 2).join(' ')} `)));
};
const isPlaceholder = (o: { value: string; text: string }) => !o.value || /^(all|click to select|select\b.*|--.*)$/i.test(o.text) || /^(all|click to select|n\/a)$/i.test(o.value);
const key = (r: string[]) => r.slice(1).join('|');
const short = (s: string, n = 140) => (s.length > n ? s.slice(0, n) + '...' : s);
const day = (d: Date) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
// A date cell as yyyymmdd, English (2026-..) or Nepali (2083-..)
function dateOf(cell: string) {
  const iso = cell.match(/(20\d\d)[-/](\d{1,2})[-/](\d{1,2})/);
  if (iso) return Number(iso[1]) * 10000 + Number(iso[2]) * 100 + Number(iso[3]);
  const parsed = new Date(cell.replace(/^\w+day,?\s*/i, '').replace(/(\d)(st|nd|rd|th)\b/g, '$1'));
  return /[a-z]{3}/i.test(cell) && !isNaN(+parsed) && parsed.getFullYear() > 2000 ? day(parsed) : 0;
}

test.use({ headless: true, video: 'off', trace: 'off', screenshot: 'off', viewport: { width: 1366, height: 768 } });
test.describe.configure({ mode: 'parallel', timeout: 30 * 60 * 1000 });

const outDir = () => { const d = path.join(test.info().project.outputDir, 'app-audit', test.info().project.name); fs.mkdirSync(path.join(d, 'records'), { recursive: true }); return d; };
const fileName = (s: string) => s.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home';

test('The live menu has the same pages as the audit list', async ({ page }) => {
  const audit = new AppAuditPage(page);
  await audit.visit('/home');
  const live = await audit.sidebar.locator('a').evaluateAll(links => links.map(a => ({ href: (a as HTMLAnchorElement).getAttribute('href') ?? '', text: a.textContent!.trim(), group: !!a.parentElement!.querySelector(':scope > ul') })));
  const paths = [...new Set(live.map(l => l.href.replace(/^https?:\/\/[^/]+/, '')).filter(h => h.startsWith('/') && !/logout/.test(h)))].sort();
  expect(paths).toEqual(Object.keys(appPages).sort());
  expect(live.filter(l => !l.group && !l.href).length, 'Menu items without a link').toBe(menuWithoutPage.length);
});

for (const [url, menus] of Object.entries(appPages)) {
  test(`${url} (${menus[0]})`, async ({ page }) => {
    test.skip(fs.existsSync(path.join(outDir(), 'UAT_DOWN')), 'BLOCKED: UAT stopped answering earlier in this run');
    const audit = new AppAuditPage(page), results: Result[] = [], started = Date.now();
    await audit.stopSaves(AppAuditPage.lookups);
    let shots = 0;
    const add = async (feature: string, filter: string, scenario: string, expected: string, actual: string, status: Status) => {
      let evidence = '';
      if (status === 'FAIL' && shots < 12) { evidence = `${fileName(url)}-${++shots}.jpg`; await page.screenshot({ path: path.join(outDir(), evidence), type: 'jpeg', quality: 50, timeout: 20000 }).catch(() => { evidence = ''; }); }
      results.push({ page: url, menu: menus.join('; '), feature, filter, scenario, expected, actual: short(actual, 400), status, evidence });
    };
    try {
      const opened = await audit.visit(url), error = await audit.errorText();
      await add('Page', '', 'Opens from its menu address', 'HTTP 200, no error page', error || `HTTP ${opened.status} in ${(opened.ms / 1000).toFixed(1)} s`, opened.status === 200 && !error ? 'PASS' : 'FAIL');
      const problems = [...new Set(audit.problems)];
      await add('Page', '', 'No script errors or failed requests', 'None', problems.slice(0, 4).join('; ') || 'None', problems.length ? 'FAIL' : 'PASS');
      if (opened.status === 200 && !error) {
        if (deepTested[url]) await add('Filters', 'All', 'Filters and lists', 'Tested in the page\'s own tests', `See ${deepTested[url]}`, 'BLOCKED');
        else { await listChecks(audit, url, add); await filterChecks(audit, url, add, opened.ms > HEAVY); }
      }
    } catch (e) {
      const down = /UAT_DOWN/.test(String(e)) || (/timeout|no answer/i.test(String(e)) && !(await audit.waitForServer(3).then(() => true, () => false)));
      if (down) fs.writeFileSync(path.join(outDir(), 'UAT_DOWN'), url);
      await add('Page', '', 'Audit finished', 'All checks done', `Stopped: ${String(e).split('\n')[0]}`, 'BLOCKED');
    } finally {
      fs.writeFileSync(path.join(outDir(), 'records', `${fileName(url)}.json`), JSON.stringify({ url, menus, seconds: Math.round((Date.now() - started) / 1000), results }, null, 1));
    }
    const failed = results.filter(r => r.status === 'FAIL').map(r => `${r.feature} ${r.filter}: ${r.scenario}. ${r.actual}`), blocked = results.filter(r => r.status === 'BLOCKED');
    if (blocked.length) test.info().annotations.push({ type: 'blocked', description: `${blocked.length} checks: ${short(blocked.map(b => `${b.filter} ${b.actual}`).join('; '), 600)}` });
    expect(failed, 'Problems found on this page').toEqual([]);
  });
}

type Add = (feature: string, filter: string, scenario: string, expected: string, actual: string, status: Status) => Promise<void>;

// Search box, page size, next page and sorting of the list itself
async function listChecks(audit: AppAuditPage, url: string, add: Add) {
  const { page } = audit, table = await audit.table(true);
  if (!table) return;
  const box = audit.tableSearch.filter({ visible: true }).first();
  const pick = table.rows.length > 1 ? table.rows[1].slice(1).find(c => /[A-Za-z]{4}/.test(c) && !/edit|delete|action/i.test(c)) : undefined;
  const term = pick?.match(/[A-Za-z]{4,}/)?.[0];
  if (await box.count()) {
    const read = async () => (await audit.table(true))!;
    if (term) {
      await box.fill(term); await page.waitForTimeout(400);
      const found = await read(), wrong = found.rows.filter(r => !r.join(' ').toLowerCase().includes(term.toLowerCase()));
      const should = table.rows.filter(r => r.join(' ').toLowerCase().includes(term.toLowerCase())).length;
      await add('List', 'Search box', `Search "${term}"`, `Only rows with "${term}" (${should} rows)`, `${found.total} rows, ${wrong.length} without the word`, found.total && !wrong.length && found.total >= should ? 'PASS' : 'FAIL');
    } else await add('List', 'Search box', 'Search for a listed value', 'Only matching rows', 'The list is empty, nothing to search for', 'BLOCKED');
    await box.fill('zzqqxx'); await page.waitForTimeout(400);
    const none = await read();
    await add('List', 'Search box', 'Search with no match', 'No rows and a message', none.total ? `${none.total} rows` : none.emptyText || 'No rows, no message', none.total ? 'FAIL' : none.emptyText ? 'PASS' : 'FAIL');
    await box.fill(''); await page.waitForTimeout(400);
    const back = await read();
    await add('List', 'Search box', 'Clear the search', `${table.total} rows again`, `${back.total} rows`, back.total === table.total ? 'PASS' : 'FAIL');
  }
  const size = audit.pageSizeSelect.filter({ visible: true }).first();
  if (await size.count()) {
    await size.selectOption('25'); await page.waitForTimeout(400);
    const info = await audit.tableInfo.filter({ visible: true }).first().innerText().catch(() => '');
    const n = info.match(/([\d,]+) to ([\d,]+) of ([\d,]+)/)?.slice(1).map(x => Number(x.replace(/,/g, ''))) ?? [];
    await add('List', 'Show entries', 'Show 25 entries', '25 rows, or all if fewer', info, n.length && n[1] === Math.min(25, n[2]) ? 'PASS' : 'FAIL');
    if (n[2] > 25) {
      await audit.nextPageButton.filter({ visible: true }).first().click(); await page.waitForTimeout(400);
      const next = await audit.tableInfo.filter({ visible: true }).first().innerText();
      await add('List', 'Next page', 'Go to page 2', 'Showing 26 to ...', next, /\b26 to /.test(next) ? 'PASS' : 'FAIL');
    }
  }
  const sortable = await audit.page.locator('.app-content thead th.sorting, .app-content thead th.sorting_asc').count();
  if (!sortable) await add('List', 'Sorting', 'Sort by a column', 'Rows in order', 'The page offers no sorting', 'BLOCKED');

  // Search that loads the page again (?search=)
  const server = audit.serverSearch.filter({ visible: true }).first();
  if (await server.count()) {
    for (const [scenario, word] of [['Search for a listed value', term ?? ''], ['Search with no match', 'zzqqxx']] as const) {
      if (!word) { await add('List', 'Search field', scenario, 'Only matching rows', 'The list is empty, nothing to search for', 'BLOCKED'); continue; }
      await page.goto(`${url}?search=${encodeURIComponent(word)}`, { waitUntil: 'domcontentloaded', timeout: 90000 }); await audit.settle();
      const found = await audit.table(), kept = await audit.serverSearch.first().inputValue().catch(() => ''), error = await audit.errorText();
      const rows = found?.rows ?? [], wrong = rows.filter(r => !r.join(' ').toLowerCase().includes(word.toLowerCase())).length;
      const ok = !error && kept === word && (word === 'zzqqxx' ? !rows.length : rows.length > 0 && !wrong);
      await add('List', 'Search field', `${scenario} ("${word}")`, word === 'zzqqxx' ? 'No rows, no error, word kept' : 'Only matching rows, word kept', error || `${rows.length} rows on the page, ${wrong} without the word in a visible column, box shows "${kept}"`, ok ? 'PASS' : 'FAIL');
    }
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 }); await audit.settle();
  }
}

async function filterChecks(audit: AppAuditPage, url: string, add: Add, heavy: boolean) {
  const { page } = audit;
  const defaults = await audit.fields(), fields = defaults.filter(f => !AppAuditPage.downloadTicks.test(f.name) && !/^nep_from|^nep_to|-nep-|^date_/.test(f.name) && f.name !== 'search');
  if (!fields.length) { await add('Filters', '-', 'Filters on the page', 'Listed', 'The page has no filter form', 'PASS'); return; }
  await add('Filters', 'All', 'Default values', 'Read and listed', defaults.map(f => `${f.label || f.name}=${f.value || '(empty)'}`).join(', '), 'PASS');

  // Start from a period that has data; most reports show only today by default
  const period = fields.find(f => /^(month|duration_id)$/.test(f.name) && f.options.some(o => o.text === 'Last 30 Days'));
  let base = await audit.table(), baseMs = 0, baseNote = 'page default';
  // (and lists of thousands of pages are cut down to a period first, to keep the requests light)
  if (period && (!base?.rows.length || base.pages > 300)) {
    for (const text of heavy ? ['Last 7 Days'] : ['Last 7 Days', 'Last 30 Days']) {
      await audit.set(period.name, period.nth, period.options.find(o => o.text === text)!.value);
      const done = await audit.apply(); baseMs = done.ms; baseNote = text;
      const error = await audit.errorText();
      if (error || done.status >= 400) { await add('Filters', period.label || period.name, text, 'Records of that period', error || `HTTP ${done.status}`, 'FAIL'); await page.goto(url, { waitUntil: 'domcontentloaded' }); await audit.settle(); break; }
      base = await audit.table();
      if ((base?.rows.length ?? 0) > 2 || baseMs > SLOW) break;
    }
  }
  const startUrl = page.url();
  const unchanged: Record<string, number> = {};   // choices per filter that gave exactly the unfiltered list
  const matched: { field: Field; option: { value: string; text: string }; columns: number[] }[] = [];
  let emptySeen = false, clearFrom = '', noAnswers = 0;

  // Requested Books: "Book Requested" means a request for a book the library does not have, and the STATUS column does not show the difference
  const columnsFor = (f: Field, t: Table | null) => { if (url === '/virtual-library/request/list' && f.name === 'status') return []; const re = columnOf.find(([n]) => n.test(f.name))?.[1]; return re && t ? t.headers.flatMap((h, i) => (re.test(h) ? [i] : [])) : []; };

  // One try: set the field, press Filter, compare the rows
  const tryValue = async (f: Field, option: { value: string; text: string }, scenario: string) => {
    const label = f.label || f.name;
    audit.problems.length = 0;
    await audit.set(f.name, f.nth, option.value);
    const done = await audit.apply().catch(e => ({ status: 0, navigated: true, ms: 90000, error: String(e).split('\n')[0].replace(/^Error: /, '') }));
    if ('error' in done) {
      await add('Filters', label, `${scenario}: applied`, 'Page answers, value is sent and stays selected', done.error, 'FAIL');
      await page.goto('about:blank'); await audit.waitForServer();
      if (++noAnswers > 1) throw new Error('Two filters got no answer; the rest of this page is left out to spare the server');
      await page.goto(startUrl, { waitUntil: 'domcontentloaded', timeout: 90000 }); await audit.settle();
      return { t: null, ms: done.ms, error: done.error };
    }
    const error = await audit.errorText(), t = await audit.table();
    clearFrom = page.url();
    const now = (await audit.fields()).find(x => x.name === f.name && x.nth === f.nth);
    const sent = !done.navigated || audit.param(f.name).includes(option.value) || (['checkbox'].includes(f.type) && audit.param(f.name).length > 0);
    const kept = now?.value === option.value;
    const bad = error || (done.status >= 400 ? `HTTP ${done.status}` : '');
    await add('Filters', label, `${scenario}: applied`, 'Page answers, value is sent and stays selected', bad || `${done.navigated ? 'Page loaded' : 'Updated in place'} in ${(done.ms / 1000).toFixed(1)} s; sent: ${sent ? 'yes' : 'no'}; still selected: ${kept ? 'yes' : `no (shows "${short(now?.options.find(o => o.value === now.value)?.text ?? now?.value ?? 'nothing', 40)}")`}${audit.problems.length ? `; ${[...new Set(audit.problems)].slice(0, 2).join('; ')}` : ''}`,
      !bad && sent && kept ? 'PASS' : 'FAIL');
    if (bad) { await page.goto(startUrl, { waitUntil: 'domcontentloaded', timeout: 90000 }); await audit.settle(); return { t: null, ms: done.ms, error: bad }; }
    if (t && !t.rows.length && !emptySeen) { emptySeen = true; await add('Filters', label, `${scenario}: nothing found`, 'Empty list with a message', t.emptyText || 'Empty list without a message', t.emptyText ? 'PASS' : 'FAIL'); }
    return { t, ms: done.ms, error: '' };
  };

  const checkRows = async (f: Field, option: { value: string; text: string }, scenario: string, t: Table | null) => {
    const label = f.label || f.name, columns = columnsFor(f, base ?? t);
    if (!t) { await add('Filters', label, `${scenario}: only matching records`, 'Matching rows only', 'The page shows no table to compare with', 'BLOCKED'); return; }
    // Fiscal year "83/84" runs from about 17 July 2026 to 16 July 2027 (a few days either way are accepted)
    const fiscal = option.text.match(/^(\d\d)\/\d\d$/), dateColumn = columnsFor({ ...f, name: 'month' }, t)[0];
    if (f.name === 'fiscal_year' && fiscal && !t.headers.some(h => /^from$/i.test(h)) && dateColumn !== undefined && t.rows.length) {
      const y = 1943 + Number(fiscal[1]), dates = t.rows.map(r => dateOf(r[dateColumn] ?? '')).filter(d => d && d < 20700000), outside = dates.filter(d => d < y * 10000 + 712 || d > (y + 1) * 10000 + 721);
      if (dates.length) { await add('Filters', label, `${scenario}: only records of the period`, `${t.headers[dateColumn]} between July ${y} and July ${y + 1}`, `${dates.length} dates, ${outside.length} outside${outside.length ? ` (e.g. ${outside[0]})` : ''}`, outside.length ? 'FAIL' : 'PASS'); return; }
    }
    if (/^(month|duration_id)$/.test(f.name) && f === period) {
      const range = [audit.param('date_from')[0], audit.param('date_to')[0]].map(d => dateOf(d ?? '')), nepali = [audit.param('nep_from_date')[0], audit.param('nep_to_date')[0]].map(d => dateOf(d ?? ''));
      // Leave and travel lists are filtered by the days asked for (FROM - TO), not by the day of asking
      const fromTo = ['from', 'to'].map(n => t.headers.findIndex(h => h.toLowerCase() === n));
      if (fromTo.every(i => i >= 0) && t.rows.length && range[0]) {
        const days = t.rows.map(r => fromTo.map(i => dateOf(r[i] ?? ''))).filter(d => d[0] && d[1]), out = days.filter(([a, b]) => { const [x, y] = a > 20700000 ? nepali : range; return b < x || a > y; });
        await add('Filters', label, `${scenario}: only records of the period`, `FROM - TO touches ${range.join(' to ')}`, days.length ? `${days.length} rows, ${out.length} outside${out.length ? ` (e.g. ${out[0].join(' to ')})` : ''}` : 'Dates could not be read', !days.length ? 'BLOCKED' : out.length ? 'FAIL' : 'PASS');
        return;
      }
      const dates = t.rows.flatMap(r => columns.slice(0, 1).map(c => dateOf(r[c] ?? ''))).filter(Boolean);
      if (!dates.length || !range[0]) { await add('Filters', label, `${scenario}: only records of the period`, `${range.join(' to ')}`, t.rows.length ? 'The table shows no date to compare with' : 'No records in this period', 'BLOCKED'); return; }
      const outside = dates.filter(d => { const [a, b] = d > 20700000 ? nepali : range; return d < a || d > b; });
      await add('Filters', label, `${scenario}: only records of the period`, `Dates ${range.join(' to ')}`, `${dates.length} rows, ${outside.length} outside${outside.length ? ` (e.g. ${outside[0]})` : ''}`, outside.length ? 'FAIL' : 'PASS');
      return;
    }
    // A Pradesh has no column of its own in most reports, but the page fills the ASM list with that Pradesh's ASMs
    const asmColumn = t.headers.findIndex(h => /^asm( name)?$/i.test(h));
    if (f.name === 'state_id' && !columns.length && asmColumn >= 0 && t.rows.length) {
      await page.waitForTimeout(800);
      const asms = ((await audit.fields()).find(x => x.name === 'asm_id')?.options ?? []).filter(o => !isPlaceholder(o)).map(o => o.text), other = t.rows.filter(r => r[asmColumn] && !asms.some(a => sameValue(r[asmColumn], a) || sameValue(a, r[asmColumn])));
      await add('Filters', label, `${scenario}: only matching records`, `ASMs of ${option.text}: ${short(asms.join(', '), 100)}`, `${t.total} rows, ${other.length} with another ASM${other.length ? ` (e.g. ${other[0][asmColumn]})` : ''}`, !asms.length ? 'BLOCKED' : other.length ? 'FAIL' : 'PASS');
      return;
    }
    if (f.type === 'number' || !columns.length || ['checkbox', 'text'].includes(f.type) && !columns.length) {
      const known = new Set((base?.rows ?? []).map(key)), extra = t.rows.filter(r => !known.has(key(r))).length;
      const same = base && t.total === base.total && t.pages === base.pages && !extra;
      if (same && t.rows.length) unchanged[f.name] = (unchanged[f.name] ?? 0) + 1;
      await add('Filters', label, `${scenario}: only matching records`, 'Matching rows only', `${t.total} rows${t.pages > 1 ? ` x ${t.pages} pages` : ''} (before: ${base?.total ?? 0}${(base?.pages ?? 1) > 1 ? ` x ${base!.pages} pages` : ''})${same ? ', same list as before' : ''}. No column shows this value, so it cannot be compared`, 'BLOCKED');
      return;
    }
    const fits = (r: string[]) => columns.some(c => sameValue(r[c] ?? '', option.text) || sameValue(r[c] ?? '', option.value));
    if (t.rows.length && t.rows.every(r => columns.every(c => !r[c]))) { await add('Filters', label, `${scenario}: only matching records`, `Only "${option.text}"`, `${t.total} rows, but ${columns.map(c => t.headers[c]).join(' / ')} is empty for them, so they cannot be compared`, 'BLOCKED'); return; }
    const wrong = t.rows.filter(r => !fits(r)), before = (base?.rows ?? []).filter(fits).length, complete = base && base.pages === 1 && t.pages === 1;
    if (!t.rows.length && !before) { await add('Filters', label, `${scenario}: only matching records`, `Only "${option.text}"`, 'No rows, and none in the unfiltered list', 'PASS'); return; }
    await add('Filters', label, `${scenario}: only matching records`, `Only "${option.text}" in ${columns.map(c => base!.headers[c]).join(' / ')}`, `${t.total} rows${t.pages > 1 ? ` x ${t.pages} pages` : ''}, ${wrong.length} do not match${wrong.length ? ` (e.g. ${short(columns.map(c => wrong[0][c]).join(' / '), 80)})` : ''}`, wrong.length || (!t.rows.length && before) ? 'FAIL' : 'PASS');
    if (complete && t.rows.length) await add('Filters', label, `${scenario}: no matching record missing`, `${before} rows, as counted in the unfiltered list`, `${t.total} rows`, t.total === before ? 'PASS' : 'FAIL');
    if (!wrong.length && t.rows.length && t.total < (base?.total ?? 0) * (base?.pages ?? 1)) matched.push({ field: f, option, columns });
  };

  for (const f of fields) {
    const label = f.label || f.name;
    if (tooHeavy.test(f.name)) { await add('Filters', label, 'Tick it', 'All records on one page', 'Not run: it loads every record at once and can take the shared UAT server down (bug 15)', 'BLOCKED'); continue; }
    let current = (await audit.fields()).find(x => x.name === f.name && x.nth === f.nth) ?? f, tries: { value: string; text: string }[] = [], parent = '';
    if (/select|multi/.test(f.type)) {
      let real = current.options.filter(o => !isPlaceholder(o));
      // Lists that depend on another one (ASM on Pradesh, SE/SO on ASM, District on Province) are empty until it is chosen
      if (!real.length) {
        const needs = [['asm_id', 'state_id'], ['cm_dcm_id', 'state_id'], ['se_so_id', 'asm_id'], ['se_so_id', 'state_id'], ['surveyor_id', 'state_id'], ['district_id[]', 'province_id[]'], ['mnuvdc_id[]', 'province_id[]']].filter(([c]) => c === f.name).map(([, p]) => fields.find(x => x.name === p)).filter(Boolean) as Field[];
        for (const p of needs) {
          for (const o of p.options.filter(x => !isPlaceholder(x)).slice(0, 3)) {
            await audit.set(p.name, p.nth, o.value); await page.waitForTimeout(900);
            if (f.name === 'se_so_id' && p.name === 'state_id') { const a = (await audit.fields()).find(x => x.name === 'asm_id'), first = a?.options.find(x => !isPlaceholder(x)); if (first && a!.options.length < 25) { await audit.set('asm_id', 0, first.value); await page.waitForTimeout(900); } }
            if (f.name === 'mnuvdc_id[]') { const d = (await audit.fields()).find(x => x.name === 'district_id[]'); const first = d?.options.find(x => !isPlaceholder(x)); if (first) { await audit.set('district_id[]', 0, first.value); await page.waitForTimeout(900); } }
            current = (await audit.fields()).find(x => x.name === f.name && x.nth === f.nth)!; real = current.options.filter(x => !isPlaceholder(x));
            if (real.length) { parent = `${p.label || p.name} = ${o.text}`; break; }
          }
          if (real.length) break;
        }
        await add('Filters', label, 'List of choices', needs.length ? `Filled after choosing ${needs.map(n => n.label || n.name).join(' or ')}` : 'At least one choice', real.length ? `${real.length} choices after ${parent}` : 'The list stays empty', real.length ? 'PASS' : 'FAIL');
        if (!real.length) { await page.goto(startUrl, { waitUntil: 'domcontentloaded', timeout: 90000 }); await audit.settle(); continue; }
      }
      if (heavy && f.name === 'fiscal_year') { await add('Filters', label, 'Choose a year', 'Records of that year', longPeriod, 'BLOCKED'); continue; }
      if (f === period && heavy) await add('Filters', label, 'This Month / Last Month', 'Records of that period', longPeriod, 'BLOCKED');
      if (f === period) tries = (heavy ? ['Today', 'Last 7 Days'] : ['Today', 'Last 7 Days', 'This Month', 'Last Month']).map(t => real.find(o => o.text === t)!).filter(o => o && baseMs < SLOW);
      else {
        const columns = columnsFor(f, base), listed = real.filter(o => base?.rows.some(r => columns.some(c => sameValue(r[c] ?? '', o.text))));
        const partly = listed.find(o => base!.rows.some(r => !columns.some(c => sameValue(r[c] ?? '', o.text)))) ?? listed[0];
        tries = real.length <= 8 && baseMs < 8000 && !parent ? real : [partly ?? real.find(o => o.value !== current.value) ?? real[0]];
      }
    } else if (f.type === 'checkbox') tries = [{ value: String(f.value !== 'true'), text: f.value !== 'true' ? 'ticked' : 'not ticked' }];
    else if (['text', 'number'].includes(f.type)) {
      const columns = columnsFor(f, base), sample = base?.rows.map(r => columns.map(c => r[c]).find(Boolean)).find(Boolean);
      tries = f.type === 'number' ? [{ value: sample?.match(/\d{2,}/)?.[0] ?? '5', text: sample?.match(/\d{2,}/)?.[0] ?? '5' }] : [{ value: sample ?? 'zzqqxx', text: sample ?? 'zzqqxx' }];
      if (sample && f.type === 'text') tries.push({ value: 'zzqqxx', text: 'zzqqxx' });
    } else if (f.type === 'date') {
      // Nothing can be dated 2099, and everything is after 2000
      const from = /from|start/i.test(f.name);
      for (const [value, all] of [['2099-01-01', !from], ['2000-01-01', from]] as const) {
        const r = await tryValue(f, { value, text: value }, value);
        if (!r.error) await add('Filters', label, `${value}: only matching records`, all ? `All ${base?.total ?? 0} rows` : 'No rows', `${r.t?.total ?? 0} rows`, (r.t?.total ?? 0) === (all ? base?.total ?? 0 : 0) ? 'PASS' : 'FAIL');
      }
      await page.goto(startUrl, { waitUntil: 'domcontentloaded', timeout: 90000 }); await audit.settle();
      continue;
    } else { await add('Filters', label, 'Try a value', 'Matching rows only', `Field type ${f.type} is not tried automatically`, 'BLOCKED'); continue; }

    for (const option of tries) {
      const scenario = `${option.text}${parent ? ` (${parent})` : ''}`, r = await tryValue(f, option, scenario);
      if (!r.error) await checkRows(f, option, scenario, r.t);
      if (r.ms > SLOW) { await add('Filters', label, `${scenario}: speed`, 'Within 30 s', `${(r.ms / 1000).toFixed(0)} s`, r.ms > 30000 ? 'FAIL' : 'PASS'); break; }
    }
    // Six Pradesh or three statuses cannot all give the same full list
    if (!(/per.?page/i.test(`${f.name} ${label}`) && (base?.total ?? 0) <= 10) && tries.length > 2 && unchanged[f.name] === tries.length) await add('Filters', label, 'Different choices give different lists', 'The list changes', `All ${tries.length} choices show the same ${base?.total ?? 0} rows${(base?.pages ?? 1) > 1 ? ` x ${base!.pages} pages` : ''} as without the filter: the filter does nothing`, 'FAIL');
    if (f.type === 'multi' && tries.length && current.options.filter(o => !isPlaceholder(o)).length > 1 && !parent && baseMs < SLOW) {
      const two = current.options.filter(o => !isPlaceholder(o)).slice(0, 2), option = { value: two.map(o => o.value).join('|'), text: two.map(o => o.text).join(' + ') };
      await audit.set(f.name, f.nth, option.value);
      const done = await audit.apply().catch(() => ({ status: 504 })), error = await audit.errorText() || (done.status >= 400 ? `HTTP ${done.status}` : ''), t = await audit.table(), columns = columnsFor(f, base), now = (await audit.fields()).find(x => x.name === f.name && x.nth === f.nth);
      const wrong = columns.length && t ? t.rows.filter(r => !columns.some(c => two.some(o => sameValue(r[c] ?? '', o.text)))).length : 0;
      await add('Filters', label, `Two values: ${short(option.text, 60)}`, 'Both stay selected; rows of either value', error || `${t?.total ?? 0} rows, ${columns.length ? `${wrong} do not match` : 'no column to compare'}; selected after filtering: ${now?.value.split('|').length ?? 0}`, !error && done.status < 400 && now?.value === option.value && !wrong ? 'PASS' : 'FAIL');
    }
    // Back to the starting filter for the next field
    await page.goto(startUrl, { waitUntil: 'domcontentloaded', timeout: 90000 }); await audit.settle();
  }

  // Own dates (duration "Of duration"): 1 to 7 Mangsir 2083 = 17 to 23 November 2026, then the same dates turned around
  const own = period?.options.find(o => /^of duration$/i.test(o.text)), from = audit.filterForm.locator('[name=nep_from_date]'), to = audit.filterForm.locator('[name=nep_to_date]');
  if (period && own && (await from.count()) && baseMs < SLOW) {
    for (const [a, b] of [['2083-08-01', '2083-08-07'], ['2083-08-07', '2083-08-01']]) {
      if (heavy && a > b) { await add('Filters', 'Date From + Date To', 'Date From is after Date To', 'A message or an empty list', 'Not run: other pages answer this with the full list, which can take the shared UAT server down on this slow report (bug 15)', 'BLOCKED'); break; }
      await audit.set(period.name, period.nth, own.value);
      await audit.setDate(from.first(), a); await audit.setDate(to.first(), b);
      const done = await audit.apply(), error = await audit.errorText() || (done.status >= 400 ? `HTTP ${done.status}` : ''), t = await audit.table(), right = a < b;
      const sent = `${audit.param('date_from')[0]?.slice(0, 10)} to ${audit.param('date_to')[0]?.slice(0, 10)}`, columns = columnsFor(period, t ?? base);
      const dates = (t?.rows ?? []).map(r => dateOf(r[columns[0]] ?? '')).filter(Boolean), outside = dates.filter(d => (d > 20700000 ? d < 20830801 || d > 20830807 : d < 20261117 || d > 20261123));
      if (right) await add('Filters', 'Date From + Date To', 'Own dates: 2083-08-01 to 2083-08-07', '2026-11-17 to 2026-11-23, only records of these days', error || `Sent ${sent}; ${t?.total ?? 0} rows, ${dates.length ? `${outside.length} outside the period` : 'no date column to compare'}`, error || outside.length || !sent.startsWith('2026-11-17 to 2026-11-23') ? 'FAIL' : 'PASS');
      else await add('Filters', 'Date From + Date To', 'Date From is after Date To', 'A message or an empty list', error || `${t?.total ?? 0} rows`, error || t?.total ? 'FAIL' : 'PASS');
      await page.goto(startUrl, { waitUntil: 'domcontentloaded', timeout: 90000 }); await audit.settle();
    }
  }

  // Two filters together: values taken from one listed row, so at least that row must be found
  let combo: { a: typeof matched[number]; b: typeof matched[number]; count: number } | undefined;
  for (const a of matched) for (const b of matched) if (!combo && a.field.name !== b.field.name) {
    const count = (base?.rows ?? []).filter(r => a.columns.some(c => sameValue(r[c] ?? '', a.option.text)) && b.columns.some(c => sameValue(r[c] ?? '', b.option.text))).length;
    combo = { a, b, count };
  }
  if (combo) {
    const { a, b, count } = combo, name = `${a.field.label || a.field.name} + ${b.field.label || b.field.name}`;
    await audit.set(a.field.name, a.field.nth, a.option.value); await page.waitForTimeout(500); await audit.set(b.field.name, b.field.nth, b.option.value);
    await audit.apply();
    const t = await audit.table(), error = await audit.errorText(), wrong = (t?.rows ?? []).filter(r => !(a.columns.some(c => sameValue(r[c] ?? '', a.option.text)) && b.columns.some(c => sameValue(r[c] ?? '', b.option.text)))).length;
    const complete = base?.pages === 1 && t?.pages === 1;
    await add('Filters combined', name, `${a.option.text} + ${b.option.text}`, complete ? `${count} rows that match both` : 'Only rows that match both', error || `${t?.total ?? 0} rows, ${wrong} do not match both`, !error && !wrong && (!complete || t!.total === count) ? 'PASS' : 'FAIL');
    clearFrom = page.url();
    if (t && t.pages > 1) {
      const link = page.locator('.app-content .pagination a[href*="page=2"]').first();
      const href = await link.getAttribute('href');
      const keeps = new URL(href!, page.url()).searchParams.has(a.field.name);
      await add('Filters combined', name, 'Page 2 keeps the filter', 'The page link carries the filter', keeps ? 'Yes' : 'The link drops the filter', keeps ? 'PASS' : 'FAIL');
    }
  } else await add('Filters combined', 'Two filters', 'Two filters together', 'Rows that match both', matched.length ? `Only one filter (${matched[0].field.label || matched[0].field.name}) could be compared with a column` : 'No filter result could be compared with a column', 'BLOCKED');

  // Refresh, leave and come back, Clear
  if (clearFrom) {
    await page.goto(clearFrom, { waitUntil: 'domcontentloaded', timeout: 90000 }); await audit.settle();
    const one = await audit.table(), v1 = JSON.stringify((await audit.fields()).map(f => f.value));
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 90000 }); await audit.settle();
    const two = await audit.table(), v2 = JSON.stringify((await audit.fields()).map(f => f.value));
    await add('Filters', 'All', 'Refresh the page', 'Same filter and same rows', `${one?.total ?? 0} then ${two?.total ?? 0} rows; filter ${v1 === v2 ? 'unchanged' : 'changed'}`, (one?.total ?? 0) === (two?.total ?? 0) && v1 === v2 ? 'PASS' : 'FAIL');
    const clear = audit.clearButton;
    if (await clear.count()) {
      const go = page.waitForRequest(r => r.isNavigationRequest(), { timeout: 4000 }).catch(() => null);
      const shown = page.waitForEvent('domcontentloaded', { timeout: 90000 }).catch(() => null);
      await clear.evaluate((b: HTMLElement) => b.click());
      if (await go) await shown;
      await audit.settle();
      const after = await audit.fields(), left = after.filter(f => { const d = defaults.find(x => x.name === f.name && x.nth === f.nth); return d && d.value !== f.value; }).map(f => `${f.label || f.name}=${f.value}`);
      await add('Filters', 'All', 'Clear', 'All filters back to their default', left.length ? `Not cleared: ${short(left.join(', '), 160)}` : 'All back to default', left.length ? 'FAIL' : 'PASS');
      await page.goto('/profile', { waitUntil: 'domcontentloaded' }).catch(() => undefined);
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 }); await audit.settle();
      const again = await audit.fields(), changed = again.filter(f => defaults.find(x => x.name === f.name && x.nth === f.nth)?.value !== f.value).map(f => f.label || f.name);
      await add('Filters', 'All', 'Leave the page and come back', 'Default filter, no hidden old filter', changed.length ? `Changed: ${changed.join(', ')}` : 'Default filter', changed.length ? 'FAIL' : 'PASS');
    } else await add('Filters', 'All', 'Clear', 'All filters back to their default', 'The page has no Clear button', 'BLOCKED');
  }
  await add('Filters', 'All', 'Starting list used for comparing', 'A list with records', `${baseNote}: ${base?.total ?? 0} rows${(base?.pages ?? 1) > 1 ? ` x ${base!.pages} pages` : ''}${baseMs ? ` in ${(baseMs / 1000).toFixed(1)} s` : ''}`, base?.rows.length ? 'PASS' : 'BLOCKED');
}
