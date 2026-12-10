// Reusable checks shared by all module tests
import { expect } from '@playwright/test';
import ExcelJS from 'exceljs';
import { BasePage, SubPage } from '../PageObjects/BasePage';
import { Match } from '../PageObjects/KeywordSearchPage';

// One page visited by the keyword search
export type VisitedPage = {
  type: 'Menu' | 'Pagination' | 'Detail';
  module: string;
  pageName: string;
  url: string;
  httpStatus: number;
  result: 'Match found' | 'No match' | 'Not accessible';
  note: string;
};

// Save the keyword search results to one Excel file
export async function saveKeywordReport(
  filePath: string,
  summary: [string, string | number][],
  matches: Match[],
  pages: VisitedPage[],
  notChecked: [string, string][],
) {
  const workbook = new ExcelJS.Workbook();

  // Add a sheet with a bold header row
  const addSheet = (name: string, headers: string[], rows: (string | number)[][]) => {
    const sheet = workbook.addWorksheet(name);
    sheet.addRow(headers).font = { bold: true };
    rows.forEach(row => sheet.addRow(row));
    sheet.columns.forEach(column => (column.width = 25));
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
  };

  const matchHeaders = ['S.N.', 'Search Type', 'Keyword', 'Module', 'Submodule', 'Page', 'Actual Text Found', 'Location', 'Location Detail', 'Row / Record', 'Hidden On Page', 'Why Matched', 'URL', 'Screenshot'];
  const matchRows = (type: Match['searchType']) =>
    matches
      .filter(match => match.searchType === type)
      .map((m, i) => [i + 1, m.searchType, m.keyword, m.module, m.submodule, m.pageName, m.text, m.location, m.detail, m.row, m.hidden, m.reason, m.url, m.screenshot]);

  addSheet('Summary', ['Item', 'Value'], summary);
  addSheet('Part 1 - Exact Matches', matchHeaders, matchRows('Exact'));
  addSheet('Part 2 - Similar Matches', matchHeaders, matchRows('Similar'));
  addSheet('Pages Visited', ['S.N.', 'Type', 'Module', 'Page', 'URL', 'HTTP Status', 'Result', 'Note'],
    pages.map((p, i) => [i + 1, p.type, p.module, p.pageName, p.url, p.httpStatus, p.result, p.note]));
  addSheet('Not Checked', ['Area', 'Reason'], notChecked);

  await workbook.xlsx.writeFile(filePath);
}

// Open a page by URL and verify it loaded correctly
export async function verifyPageOpens(modulePage: BasePage, subPage: SubPage) {
  const response = await modulePage.open(subPage.path);

  expect(response?.status(), `"${subPage.menu.join(' > ')}" should not return an error status`).toBeLessThan(400);
  await expect(modulePage.page, 'Should stay on the page and not redirect to login').toHaveURL(new RegExp(`${subPage.path}$`));
  await expect(modulePage.pageTitle(subPage.title), `Page title "${subPage.title}" should be visible`).toBeVisible();
  await expect(modulePage.serverError, 'Page should not show a server error').toHaveCount(0);
}

// Click through the sidebar menu and verify the right page opens
export async function verifyMenuNavigation(modulePage: BasePage, moduleName: string, subPage: SubPage) {
  await modulePage.page.goto('/home');
  await modulePage.openFromMenu([moduleName, ...subPage.menu]);

  await expect(modulePage.page).toHaveURL(new RegExp(`${subPage.path}$`));
  await expect(modulePage.pageTitle(subPage.title)).toBeVisible();
}

// Menu items without a URL do nothing when clicked
export async function verifyMenuLinkHasUrl(modulePage: BasePage, moduleName: string, menu: string[]) {
  await modulePage.page.goto('/home');
  const link = modulePage.menuItem([moduleName, ...menu]);

  await expect(link, `"${[moduleName, ...menu].join(' > ')}" menu item should exist`).toHaveCount(1);
  await expect(link, `"${[moduleName, ...menu].join(' > ')}" menu item should link to a page`).toHaveAttribute('href', /\S+/);
}
