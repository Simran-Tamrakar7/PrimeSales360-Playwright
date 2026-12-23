// Combines the results of app-audit, app-forms and app-downloads into REPORT.md and coverage.xlsx, and checks them against the menu.
// node utils/auditReport.mjs <report folder> <run folder> [<run folder> ...]   (a later run replaces an earlier result of the same page)
import fs from 'fs';
import path from 'path';
import ExcelJS from 'exceljs';

const [out, ...runs] = process.argv.slice(2);
const pages = Object.fromEntries([...fs.readFileSync('utils/appPages.ts', 'utf8').matchAll(/^ {2}'([^']+)': \[(.*)\],$/gm)].map(m => [m[1], m[2].replace(/'/g, '').replace(/, (?=[A-Z][^>]* >)/g, '; ')]));
const files = {};
for (const run of runs) for (const browser of fs.existsSync(path.join(run, 'app-audit')) ? fs.readdirSync(path.join(run, 'app-audit')) : []) {
  const dir = path.join(run, 'app-audit', browser, 'records');
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) files[f] = { ...JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), folder: path.dirname(dir) };
}
fs.mkdirSync(path.join(out, 'evidence'), { recursive: true });
const rows = Object.values(files).flatMap(f => f.results.map(r => {
  if (r.evidence) for (const from of [r.evidence, path.join('files', r.evidence)]) if (fs.existsSync(path.join(f.folder, from))) fs.copyFileSync(path.join(f.folder, from), path.join(out, 'evidence', r.evidence));
  return r;
}));
const count = (list, s) => list.filter(r => r.status === s).length;
const cell = s => String(s ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ');

const book = new ExcelJS.Workbook(), style = sheet => { sheet.getRow(1).font = { bold: true }; sheet.views = [{ state: 'frozen', ySplit: 1 }]; sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: sheet.columnCount } }; };
const all = book.addWorksheet('Coverage');
all.columns = [['Page', 'page', 34], ['Menu', 'menu', 44], ['Form/Feature', 'feature', 22], ['Filter', 'filter', 24], ['Test Scenario', 'scenario', 44], ['Expected Result', 'expected', 40], ['Actual Result', 'actual', 70], ['Status', 'status', 10], ['Evidence', 'evidence', 34]].map(([header, key, width]) => ({ header, key, width }));
rows.sort((a, b) => a.page.localeCompare(b.page)).forEach(r => { const line = all.addRow(r); line.getCell('status').font = { bold: true, color: { argb: { PASS: 'FF1B7F3B', FAIL: 'FFC00000', BLOCKED: 'FF9C6500' }[r.status] } }; if (r.evidence) line.getCell('evidence').value = { text: r.evidence, hyperlink: `evidence/${encodeURIComponent(r.evidence)}` }; });
style(all);
const per = book.addWorksheet('Pages');
per.columns = [['Page', 34], ['Menu', 50], ['Filters and lists', 18], ['Forms', 12], ['Downloads', 12], ['PASS', 8], ['FAIL', 8], ['BLOCKED', 10]].map(([header, width]) => ({ header, width }));
const slug = u => u.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home', state = f => (files[f] ? 'done' : 'NOT RUN');
const missing = [];
for (const [url, menu] of Object.entries(pages)) {
  const mine = rows.filter(r => r.page === url), s = [state(`${slug(url)}.json`), state(`form-${slug(url)}.json`), url === '/attendance/detailed-reports' ? 'own test' : state(`download-${slug(url)}.json`)];
  if (s.includes('NOT RUN')) missing.push(`${url}: ${['filters', 'forms', 'downloads'].filter((_, i) => s[i] === 'NOT RUN').join(', ')}`);
  per.addRow([url, menu, ...s, count(mine, 'PASS'), count(mine, 'FAIL'), count(mine, 'BLOCKED')]);
}
style(per);
await book.xlsx.writeFile(path.join(out, 'coverage.xlsx'));

const table = list => ['| Page | Form/Feature | Filter | Test Scenario | Expected Result | Actual Result | Status |', '|---|---|---|---|---|---|---|', ...list.map(r => `| ${[r.page, r.feature, r.filter, r.scenario, r.expected, r.actual, r.status].map(cell).join(' | ')} |`)].join('\n');
fs.writeFileSync(path.join(out, 'REPORT.md'), `# Application audit: raw results\n\n${rows.length} checks on ${new Set(rows.map(r => r.page)).size} of ${Object.keys(pages).length} menu pages: ${count(rows, 'PASS')} PASS, ${count(rows, 'FAIL')} FAIL, ${count(rows, 'BLOCKED')} BLOCKED.\nEvery check is in coverage.xlsx; this file lists the FAIL and BLOCKED ones.\n\n## Pages without any result\n\n${missing.join('\n') || 'None: every menu page is listed. Parts that were not run are listed as BLOCKED with the reason.'}\n\n## FAIL\n\n${table(rows.filter(r => r.status === 'FAIL'))}\n\n## BLOCKED\n\n${table(rows.filter(r => r.status === 'BLOCKED'))}\n`);
console.log(`${rows.length} checks, ${count(rows, 'PASS')} PASS, ${count(rows, 'FAIL')} FAIL, ${count(rows, 'BLOCKED')} BLOCKED; pages not complete: ${missing.length}`);
