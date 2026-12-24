// Small Playwright reporter: writes every test result to test-results-report.xlsx
import fs from 'fs';
import ExcelJS from 'exceljs';
import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';

type Row = {
  project: string;
  module: string;
  page: string;
  scenario: string;
  expected: string;
  actual: string;
  status: string;
  error: string;
  screenshot: string;
  trace: string;
};

// PASS / FAIL / BLOCKED / NOT TESTED
function toStatus(test: TestCase, result: TestResult) {
  if (result.status === 'passed') return 'PASS';
  if (result.status === 'skipped') {
    return test.annotations.some(a => a.type === 'blocked') ? 'BLOCKED' : 'NOT TESTED';
  }
  return 'FAIL';
}

class ExcelReporter implements Reporter {
  private rows: Row[] = [];

  onTestEnd(test: TestCase, result: TestResult) {
    // Title path: [project, file, describe..., test]
    const [, , ...titles] = test.titlePath().filter(Boolean);
    const scenario = titles.pop() ?? test.title;
    const note = (type: string) => test.annotations.find(a => a.type === type)?.description ?? '';
    const status = toStatus(test, result);
    const error = result.error?.message?.replace(/\u001b\[[0-9;]*m/g, '').split('\n').slice(0, 6).join(' ') ?? '';

    this.rows.push({
      project: test.parent.project()?.name ?? '',
      module: titles[0] ?? '',
      page: note('page') || titles.slice(1).join(' > '),
      scenario,
      expected: note('expected') || scenario,
      actual: status === 'PASS' ? 'As expected' : status === 'FAIL' ? error : note('blocked') || note('skip') || 'Not run',
      status,
      error,
      screenshot: result.attachments.find(a => a.name === 'screenshot')?.path ?? '',
      trace: result.attachments.find(a => a.name === 'trace')?.path ?? '',
    });
  }

  async onEnd() {
    // Nothing ran (e.g. --list): keep the report of the last real run
    if (!this.rows.length) return;

    const workbook = new ExcelJS.Workbook();

    // Summary counts
    const count = (status: string) => this.rows.filter(r => r.status === status).length;
    const summary = workbook.addWorksheet('Summary');
    summary.addRow(['Status', 'Count']).font = { bold: true };
    ['PASS', 'FAIL', 'BLOCKED', 'NOT TESTED'].forEach(s => summary.addRow([s, count(s)]));
    summary.addRow(['Total', this.rows.length]);

    // All results
    const sheet = workbook.addWorksheet('Test Results');
    sheet.addRow(['S.N.', 'Browser', 'Module', 'Page', 'Test Scenario', 'Expected Result', 'Actual Result', 'Status', 'Screenshot', 'Trace']).font = { bold: true };
    this.rows.forEach((r, i) => sheet.addRow([i + 1, r.project, r.module, r.page, r.scenario, r.expected, r.actual, r.status, r.screenshot, r.trace]));
    sheet.columns.forEach(column => (column.width = 28));
    sheet.views = [{ state: 'frozen', ySplit: 1 }];

    // Failures only, as a bug list
    const bugs = workbook.addWorksheet('Bug List');
    bugs.addRow(['S.N.', 'Bug Title', 'Browser', 'Module', 'Page', 'Expected Result', 'Actual Result', 'Error Details', 'Screenshot']).font = { bold: true };
    this.rows
      .filter(r => r.status === 'FAIL')
      .forEach((r, i) => bugs.addRow([i + 1, `${r.module}: ${r.scenario}`, r.project, r.module, r.page, r.expected, r.actual, r.error, r.screenshot]));
    bugs.columns.forEach(column => (column.width = 28));

    // Saved with the other results in test-results/
    fs.mkdirSync('test-results', { recursive: true });
    await workbook.xlsx.writeFile('test-results/test-results-report.xlsx');
    console.log(`Excel report saved: test-results/test-results-report.xlsx (${count('PASS')} pass, ${count('FAIL')} fail)`);
  }

  printsToStdio() {
    return false;
  }
}

export default ExcelReporter;
