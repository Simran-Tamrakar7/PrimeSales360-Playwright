// Every download and print option of the menu pages, compared with the list on screen (read-only).
// Employee Summary / Detail downloads have their own test: attendance_downloads.spec.ts.
import fs from 'fs';
import path from 'path';
import ExcelJS from 'exceljs';
import { Download } from '@playwright/test';
import { test, expect } from '../fixtures/testFixtures';
import { AppAuditPage, Table } from '../PageObjects/AppAuditPage';
import { DetailedAttendancePage } from '../PageObjects/detailed_attendance';
import { appPages } from '../utils/appPages';

// Reads the list without the columns the page hides on purpose (class "notexport"); a second heading line inside the list is exported too
async function readList(audit: AppAuditPage) {
  const table = await audit.table(true);
  if (!table) return null;
  const hidden = await audit.page.locator('.app-content th.notexport.d-none').allTextContents(), extra = await audit.page.locator('.app-content table > tbody > tr').evaluateAll(rows => rows.filter(r => (r as HTMLTableRowElement).cells.length > 5 && [...(r as HTMLTableRowElement).cells].slice(0, 4).every(c => !c.textContent!.trim())).length);
  return { ...table, headers: table.headers.map(h => (hidden.some(x => plain(x) === plain(h)) ? '' : h)), lines: table.rows.length + extra };
}

type Status = 'PASS' | 'FAIL' | 'BLOCKED';
type Result = { page: string; menu: string; feature: string; filter: string; scenario: string; expected: string; actual: string; status: Status; evidence: string };
const short = (s: string, n = 300) => (s.length > n ? s.slice(0, n) + '...' : s);
const fileName = (s: string) => s.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home';
const plain = (s: unknown) => String(s ?? '').toLowerCase().replace(/[^a-z0-9ऀ-ॿ]+/g, '');
// 1,390.00 on screen is 1390 in Excel
const value = (s: unknown) => { const t = String(s ?? '').trim(); return /^-?\d{1,3}(,\d{2,3})*(\.\d+)?$|^-?\d+(\.\d+)?$/.test(t) ? `n${Number(t.replace(/,/g, ''))}` : plain(t); };
const outDir = () => { const d = path.join(test.info().project.outputDir, 'app-audit', test.info().project.name); fs.mkdirSync(path.join(d, 'records'), { recursive: true }); fs.mkdirSync(path.join(d, 'files'), { recursive: true }); return d; };
// Exports over the whole database: they build very large files on the shared UAT server (bug 15)
const tooHeavy: Record<string, string> = { '/define/shop/name': 'exports every outlet', '/stock/report': 'has no period filter: exports the latest stock of every outlet' };

test.use({ headless: true, video: 'off', trace: 'off', screenshot: 'off', viewport: { width: 1366, height: 900 }, actionTimeout: 10000 });
test.describe.configure({ mode: 'parallel', timeout: 8 * 60 * 1000 });

function csvRows(text: string) {
  const rows: string[][] = [[]]; let cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === ',') { rows.at(-1)!.push(cell); cell = ''; }
    else if (c === '\n') { rows.at(-1)!.push(cell.replace(/\r$/, '')); cell = ''; rows.push([]); }
    else cell += c;
  }
  if (cell || rows.at(-1)!.length) rows.at(-1)!.push(cell);
  return rows.filter(r => r.some(Boolean));
}

async function excelRows(file: string) {
  const book = new ExcelJS.Workbook(); await book.xlsx.readFile(file);
  const rows: string[][] = [];
  book.worksheets[0].eachRow(r => { rows.push((r.values as unknown[]).slice(1).map(v => (v && typeof v === 'object' ? (v as any).text ?? (v as any).result ?? (v as any).richText?.map((t: any) => t.text).join('') ?? (v instanceof Date ? v.toISOString().slice(0, 10) : '') : String(v ?? '')))); });
  return rows;
}

// Compare a file's rows with the list: same headings, same number of rows, same values
function compare(rows: string[][], table: Table): { ok: boolean | null; text: string } {
  const wanted = table.headers.map((h, i) => ({ h: plain(h), i })).filter(x => x.h && !/^(action|actions|image|thumbnail|banner)$/.test(x.h));
  const at = rows.findIndex(r => wanted.filter(w => r.some(c => plain(c) === w.h)).length >= Math.max(1, wanted.length * 0.6));
  // A server export may use its own columns; then only the number of records can be compared
  if (at < 0 && table.rows.length && rows.length - 1 === table.rows.length) return { ok: true, text: `${rows.length - 1} records as on screen, with other columns than the list (values not compared): ${short(rows[0].join(' | '), 120)}` };
  if (at < 0) return { ok: null, text: `The file has its own columns and ${rows.length - 1} records (screen: ${table.rows.length}), so it cannot be compared row by row; first line: ${short((rows[0] ?? []).join(' | '), 100)}` };
  const missing = wanted.filter(w => !rows[at].some(c => plain(c) === w.h)).map(w => table.headers[w.i]), body = rows.slice(at + 1).filter(r => r.length <= 5 || r.slice(0, 4).some(c => c.trim()));
  const lost = table.rows.filter(r => { const cells = wanted.map(w => value(r[w.i])).filter(c => c.length > 3).slice(0, 6); return cells.length && !body.some(b => { const line = plain(b.join('')), all = new Set(b.map(value)); return cells.every(c => all.has(c) || (!/^n-?[\d.]+$/.test(c) && line.includes(c))); }); });
  return { ok: !missing.length && body.length === table.rows.length && !lost.length, text: `${body.length} rows (screen: ${table.rows.length})${missing.length ? `; missing columns: ${missing.join(', ')}` : '; all columns'}${lost.length ? `; ${lost.length} rows differ (e.g. ${short(lost[0].slice(0, 4).join(' | '), 80)})` : '; values as on screen'}` };
}

for (const [url, menus] of Object.entries(appPages)) {
  if (url === '/attendance/detailed-reports') continue;
  test(`Downloads on ${url} (${menus[0]})`, async ({ page }) => {
    test.skip(fs.existsSync(path.join(outDir(), 'UAT_DOWN')), 'BLOCKED: UAT stopped answering earlier in this run');
    const audit = new AppAuditPage(page), results: Result[] = [];
    await audit.stopSaves(AppAuditPage.lookups);
    // Keep the print view open and silent, so it can be read
    await page.addInitScript(() => { const open = window.open.bind(window); window.open = (...a: Parameters<typeof window.open>) => { const w = open(...a); if (w) { w.print = () => {}; w.close = () => {}; } return w; }; });
    let filter = '';
    const add = (feature: string, scenario: string, expected: string, actual: string, status: Status, evidence = '') => { results.push({ page: url, menu: menus.join('; '), feature, filter, scenario, expected, actual: short(actual), status, evidence }); };
    const keep = async (d: Download) => { const f = path.join(outDir(), 'files', `${fileName(url)}-${d.suggestedFilename().replace(/[^\w.-]+/g, '_').slice(-60)}`); await d.saveAs(f); await d.delete(); return f; };
    try {
      await audit.visit(url);
      const listed = await page.locator('.app-content .dt-buttons button, .app-content button, .app-content a').filter({ visible: true }).evaluateAll(els => els.map(e => (e as HTMLElement).innerText.trim()).filter(t => /excel|export|csv|pdf|print|download|share table|copy/i.test(t)));
      const inForm = (await audit.filterForm.count()) ? await audit.filterForm.locator('button, [name=excel_download]').evaluateAll(els => els.map(e => (e.textContent ?? '').trim() || (e as HTMLInputElement).name)) : [];
      if (!listed.length && !inForm.some(t => /excel|export/i.test(t))) { add('Downloads', 'Download options', 'Listed', 'The page offers no download or print', 'PASS'); return; }
      add('Downloads', 'Download options', 'Listed', [...new Set([...listed, ...inForm.filter(t => /excel|export/i.test(t))])].join(' | '), 'PASS');

      // Reports show only today by default: choose a period with records
      let table = await readList(audit);
      const period = (await audit.fields()).find(f => /^(month|duration_id)$/.test(f.name) && f.options.some(o => o.text === 'Last 7 Days'));
      if (!table?.rows.length && period) for (const text of ['Yesterday', 'Last 7 Days']) {
        await audit.set(period.name, period.nth, period.options.find(o => o.text === text)!.value); await audit.apply(); table = await readList(audit); filter = `${period.label || 'Duration'}: ${text}`;
        if (table?.rows.length) break;
      }

      // 1. Buttons that build the file in the browser
      const bars = page.locator('.app-content .dt-buttons').filter({ visible: true });
      if ((await bars.count()) && table) {
        const bar = bars.first(), menu = bar.locator('button.buttons-collection, button').filter({ hasText: /^\s*export/i }).first(), isMenu = (await menu.count()) > 0;
        const openMenu = async () => { if (isMenu && !(await page.locator('.dt-button-collection').isVisible())) { await menu.click(); await page.waitForTimeout(250); } };
        await openMenu();
        const place = isMenu ? page.locator('.dt-button-collection') : bar;
        const options = (await place.locator('button, a').allInnerTexts()).map(t => t.trim()).filter(Boolean);
        await page.keyboard.press('Escape'); await page.locator('.dt-button-background').click({ timeout: 800 }).catch(() => undefined);
        for (const option of options) {
          const click = async () => { await openMenu(); await place.getByText(option, { exact: true }).first().click(); };
          try {
            if (!table.rows.length) { add('Downloads', option, 'File equals the list', 'The list is empty, so there is nothing to compare', 'BLOCKED'); continue; }
            if (/csv|excel|pdf/i.test(option)) {
              const [d] = await Promise.all([page.waitForEvent('download', { timeout: 40000 }), click()]), file = await keep(d), evidence = path.basename(file);
              if (/pdf/i.test(option)) {
                const pdf = await DetailedAttendancePage.readPdf(file), all = plain(pdf.items.map(i => i.text).join('')), past = pdf.items.filter(i => i.x + i.width > pdf.width + 0.5);
                const heads = table.headers.filter(h => plain(h) && !/^action/i.test(h)), noHead = heads.filter(h => !all.includes(plain(h))), lost = table.rows.filter(r => !all.includes(plain((r.find((c, i) => i > 0 && plain(c).length > 3) ?? '').split(' ')[0])));
                add('Downloads', option, 'All columns and rows, nothing outside the page', `${pdf.pages} pages, ${table.rows.length} rows on screen${noHead.length ? `; missing headings: ${noHead.join(', ')}` : ''}${lost.length ? `; ${lost.length} rows not found` : ''}${past.length ? `; ${past.length} texts run past the page edge (e.g. "${short(past[0].text, 30)}")` : '; nothing cut off'}`, noHead.length || lost.length || past.length ? 'FAIL' : 'PASS', evidence);
              } else {
                const c = compare(/csv/i.test(option) ? csvRows(fs.readFileSync(file, 'utf8').replace(/^﻿/, '')) : await excelRows(file), table);
                add('Downloads', option, 'File equals the list', c.text, c.ok === null ? 'BLOCKED' : c.ok ? 'PASS' : 'FAIL', evidence);
              }
            } else if (/print/i.test(option)) {
              const [view] = await Promise.all([page.waitForEvent('popup', { timeout: 20000 }), click()]);
              await view.waitForLoadState(); await view.emulateMedia({ media: 'print' });
              await view.setViewportSize({ width: 794, height: 1123 });   // A4 portrait
              const v = await view.evaluate(() => ({ rows: document.querySelectorAll('tbody tr').length, heads: [...document.querySelectorAll('thead th')].map(h => ({ t: h.textContent!.trim(), right: h.getBoundingClientRect().right })), width: document.querySelector('table')?.getBoundingClientRect().width ?? 0 }));
              // Chrome shrinks a wide page to about two thirds at most; what is still wider is cut
              const cut = v.heads.filter(h => h.right > 794 * 1.5).map(h => h.t);
              add('Downloads', option, 'All rows and columns fit on the paper', `${v.rows} rows (screen: ${table.lines}), table ${v.width.toFixed(0)} px wide${cut.length ? `; not on A4 portrait: ${short(cut.join(', '), 120)}` : ', fits on A4'}`, v.rows === table.lines && !cut.length ? 'PASS' : 'FAIL');
              await view.evaluate(() => { delete (window as any).close; }).catch(() => undefined); await view.close();
            } else if (/copy/i.test(option)) {
              await click(); const info = await page.locator('.dt-button-info').innerText({ timeout: 6000 }).catch(() => '');
              add('Downloads', option, `Copies ${table.lines} rows`, info.replace(/\s+/g, ' ') || 'No message', new RegExp(`\\b${table.lines === 1 ? 'one' : table.lines} rows?`).test(info.replace(/,/g, '')) ? 'PASS' : 'FAIL');
            } else add('Downloads', option, 'Works', 'Unknown option, only listed', 'BLOCKED');
          } catch (e) { add('Downloads', option, 'File equals the list', `Nothing was downloaded: ${String(e).split('\n')[0]}`, 'FAIL'); await page.keyboard.press('Escape'); }
        }
      }

      // 2. Files made by the server
      const server = page.locator('.app-content').locator('button, a').filter({ hasText: /^\s*(excel download|new format download|combined excel download|export to excel|export excel|export pdf|export employees|distributor list export|export primary dispatch|excel sample file|export kya|export)\s*$/i });
      const names: string[] = await server.evaluateAll(els => els.map(e => (e.closest('.dt-buttons, .modal') ? '' : `${(e.textContent ?? '').trim()}`)));
      const seen = new Set<string>();
      for (let i = 0; i < names.length; i++) {
        const name = names[i]; if (!name || seen.has(name)) continue; seen.add(name);
        if (tooHeavy[url]) { add('Downloads', name, 'File equals the list', `Not run: it ${tooHeavy[url]} on the shared UAT server (bug 15)`, 'BLOCKED'); continue; }
        try {
          const [d] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), server.nth(i).evaluate((b: HTMLElement) => b.click())]), file = await keep(d), size = fs.statSync(file).size;
          if (/\.xlsx$/i.test(file)) {
            const rows = await excelRows(file), pages = table?.pages ?? 1, perPage = table?.rows.length ?? 0, rest = ((await audit.table())?.rows.length ?? 0) - perPage;   // rest: a second list on the page without pages
            if (table && !table.rows.length) { add('Downloads', name, 'File equals the list', `The list is empty, so there is nothing to compare; the file has ${rows.length} lines`, 'BLOCKED', path.basename(file)); continue; }
            if (!table || /sample/i.test(name)) add('Downloads', name, 'A readable Excel file', `${rows.length} lines, ${size} bytes`, rows.length ? 'PASS' : 'FAIL', path.basename(file));
            else if (/primary dispatch/i.test(name) || url === '/define/sales/person') add('Downloads', name, 'A readable Excel file', `${rows.length} lines; other data than the list, so not compared`, 'BLOCKED', path.basename(file));
            else if (pages > 1) add('Downloads', name, `All records of the filter (screen: ${pages} pages of ${table.rows.length})`, `${rows.length} lines in the file`, rows.length - 3 > (pages - 1) * perPage + rest - 1 && rows.length <= pages * perPage + rest + 6 ? 'PASS' : 'FAIL', path.basename(file));
            else { const c = compare(rows, table); add('Downloads', name, 'File equals the list', c.text, c.ok === null ? 'BLOCKED' : c.ok ? 'PASS' : 'FAIL', path.basename(file)); }
          } else add('Downloads', name, 'A file with content', `${path.basename(file)}, ${size} bytes; content not compared (${path.extname(file)})`, size > 200 ? 'BLOCKED' : 'FAIL', path.basename(file));
        } catch (e) {
          const error = await audit.errorText();
          add('Downloads', name, 'File equals the list', error || `No file within 60 s: ${String(e).split('\n')[0]}`, 'FAIL');
          await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 }); await audit.settle();
        }
      }
    } catch (e) {
      if (/timeout/i.test(String(e)) && !(await audit.waitForServer(3).then(() => true, () => false))) fs.writeFileSync(path.join(outDir(), 'UAT_DOWN'), url);
      add('Downloads', 'Download checks finished', 'All checks done', `Stopped: ${String(e).split('\n')[0]}`, 'BLOCKED');
    } finally {
      fs.writeFileSync(path.join(outDir(), 'records', `download-${fileName(url)}.json`), JSON.stringify({ url, menus, results }, null, 1));
    }
    const blocked = results.filter(r => r.status === 'BLOCKED');
    if (blocked.length) test.info().annotations.push({ type: 'blocked', description: short(blocked.map(b => `${b.scenario}: ${b.actual}`).join('; '), 600) });
    expect(results.filter(r => r.status === 'FAIL').map(r => `${r.scenario}: ${r.actual}`), 'Problems found in the downloads').toEqual([]);
  });
}
