// Reusable checks shared by all module tests
import { Page } from '@playwright/test';
import ExcelJS from 'exceljs';
import { test, expect } from '../fixtures/testFixtures';
import { BasePage, SubPage, SetupList, ListTable } from '../PageObjects/BasePage';
import { Match } from '../PageObjects/KeywordSearchPage';

// Add / edit / delete tests for one setup list. Records are named "QA-AUTO ..." and removed at the end.
export function setupListCrudTests(list: SetupList, newPage: (page: Page) => BasePage) {
  const recordName = `QA-AUTO ${list.name} ${process.env.QA_RUN_ID}`;
  const editedValue = `${recordName} edited`;
  const finalName = list.editField === list.nameField ? editedValue : recordName;

  test.describe(`${list.name} add / edit / delete`, () => {
    // Negative test: runs on its own, saves nothing
    test('Empty form shows required field messages', async ({ page }) => {
      const setup = newPage(page);
      await setup.open(list.path);
      await setup.openAddForm();

      // Fields marked "required" are checked by the browser itself: the form is not sent
      // and the browser shows its own message next to the first empty field
      const browserChecked = setup.openModal.locator('input:invalid, select:invalid, textarea:invalid');
      if (await browserChecked.count()) {
        await setup.submitButton.click();
        await expect(setup.openModal, 'Popup should stay open').toBeVisible();
        const message = await browserChecked.first().evaluate(el => (el as HTMLInputElement).validationMessage);
        expect(message, 'Browser should say the field is required').not.toBe('');
        return;
      }

      const response = await setup.submitForm();
      expect(response.status(), 'Empty submit should not crash the server').toBeLessThan(500);
      if (!list.requiredMessages.length) {
        // No known message text: any visible error message is enough
        await expect(setup.validationMessage.first(), 'Some message should tell the user which fields are missing').toBeVisible();
      }
      for (const message of list.requiredMessages) {
        await expect(setup.messageAlert, `Should show "${message}"`).toContainText(message);
      }
    });

    // Create -> edit -> delete run in order on the same record (tests in a file run in order).
    // Not "serial" mode on purpose: a failed step is reported and the next steps still run.
    // Popup buttons that must not save anything (no record is created)
    test('Close (x) hides the popup and saves nothing', async ({ page }) => {
      const setup = newPage(page);
      const closedName = `QA-AUTO Closed ${list.name} ${process.env.QA_RUN_ID}`;
      await setup.open(list.path);
      await setup.openAddForm();
      await setup.fillForm({ [list.nameField]: closedName });
      await setup.closeModalButton.click();
      await expect(setup.openModal, 'Popup should close').toBeHidden();
      // Reload the list: the typed record must not exist
      await setup.showRecords(list, closedName);
      await expect(setup.row(closedName), 'Closing the popup should not save the record').toHaveCount(0);
    });

    test('Reset clears what was typed and keeps the popup open', async ({ page }) => {
      const setup = newPage(page);
      await setup.open(list.path);
      await setup.openAddForm();
      await setup.fillForm({ [list.nameField]: `QA-AUTO Reset ${list.name}` });
      await setup.resetButton.click();
      await expect(setup.field(list.nameField), 'Reset should empty the field').toHaveValue('');
      await expect(setup.openModal, 'Popup should stay open after Reset').toBeVisible();
    });

    test.describe('Record lifecycle', () => {
      test.beforeEach(() => {
        if (list.lifecycleBlocked) {
          test.info().annotations.push({ type: 'blocked', description: list.lifecycleBlocked });
          test.skip(true, list.lifecycleBlocked);
        }
      });

      test('Create a record and see it in the list', async ({ page }) => {
        const setup = newPage(page);
        await setup.open(list.path);
        await setup.openAddForm();
        await setup.fillForm({ [list.nameField]: recordName, ...list.fields });
        for (const value of Object.values(list.richText ?? {})) await setup.fillRichText(value);
        const response = await setup.submitForm();
        expect(response.status(), 'Save should not return a server error').toBeLessThan(500);

        // Message checks are soft: a missing message is reported, but the record is still checked
        await expect.soft(setup.messageAlert, 'A success message should be shown after saving').toContainText('Success!');
        if (list.createdMessage) await expect.soft(setup.messageAlert).toContainText(list.createdMessage);
        await setup.showRecords(list, recordName);
        await expect(setup.row(recordName), 'New record should appear in the table').toHaveCount(1);
      });

      test('Edit form opens with saved values and the change is kept after reload', async ({ page }) => {
        const setup = newPage(page);
        await setup.showRecords(list, recordName);
        await setup.rowAction(recordName, 'Edit');
        await expect(setup.field(list.nameField), 'Edit form should show the saved name').toHaveValue(recordName);

        await setup.fillForm({ [list.editField]: editedValue });
        const response = await setup.submitForm();
        expect(response.status(), 'Update should not return a server error').toBeLessThan(500);
        await expect.soft(setup.messageAlert, 'A success message should be shown after updating').toContainText('Success!');
        if (list.updatedMessage) await expect.soft(setup.messageAlert).toContainText(list.updatedMessage);

        // Reload and open the record again
        await setup.showRecords(list, recordName);
        await expect(setup.row(finalName), 'Edited record should be in the list').toHaveCount(1);
        // recordName is part of finalName, so more than one row means the edit added a copy
        await expect(setup.row(recordName), 'Edit should update the record, not add a new one').toHaveCount(1);
        await setup.rowAction(finalName, 'Edit');
        await expect(setup.field(list.editField)).toHaveValue(editedValue);
      });

      test('Delete asks for confirmation and removes the record', async ({ page }) => {
        const setup = newPage(page);
        await setup.showRecords(list, recordName);
        // Delete the edited record, or the original one if the edit step did not save
        const name = (await setup.row(finalName).count()) ? finalName : recordName;
        await setup.rowAction(name, 'Delete');
        await expect(setup.confirmPopup).toContainText('Are you sure?');

        await setup.confirmDelete();
        await expect(setup.confirmPopup).toContainText('Success');
        if (list.deletedMessage) await expect(setup.confirmPopup).toContainText(list.deletedMessage);

        await setup.showRecords(list, recordName);
        await expect(setup.row(recordName), 'Deleted record should be gone after reload').toHaveCount(0);
      });

      // Safety net, run as the last step: remove anything this run left behind (e.g. after a failed test).
      // A test, not afterAll: afterAll also runs when a worker restarts after a failure, which would
      // delete the record before the edit and delete steps get to it.
      test('Clean up QA-AUTO records left by this run', async ({ page }) => {
        const setup = newPage(page);
        for (let i = 0; i < 5; i++) {
          await setup.showRecords(list, recordName);
          if (!(await setup.row(recordName).count())) break;
          await setup.rowAction(recordName, 'Delete');
          await setup.confirmDelete();
          await expect(setup.confirmPopup).toContainText('Success');
        }
        await setup.showRecords(list, recordName);
        await expect(setup.row(recordName), 'No QA-AUTO record of this run should remain').toHaveCount(0);
      });
    });
  });
}

// Read-only search / page size / pagination / sorting tests for one list page
export function listTableTests(list: ListTable, newPage: (page: Page) => BasePage) {
  if (list.type === 'client') clientTableTests(list, newPage);
  else serverTableTests(list, newPage);
}

const noMatchText = 'zz-qa-no-such-record-123';

// Lists that use DataTables in the browser (search box, Show entries, Next / Previous)
function clientTableTests(list: ListTable, newPage: (page: Page) => BasePage) {
  test.describe(`${list.name} list table`, () => {
    test('Search shows only matching rows and clearing it shows all rows again', async ({ page }) => {
      const table = newPage(page);
      await table.open(list.path);
      await table.waitForTable();
      const allInfo = (await table.tableInfo.innerText()).trim();

      // Search for a value taken from the first row
      const term = await table.cellText(table.tableRows.first(), list.searchColumn);
      expect(term, 'First row should have a value to search for').not.toBe('');
      await table.tableSearch.fill(term);

      await expect(table.tableInfo).toContainText('filtered from');
      const rowCount = await table.tableRows.count();
      expect(rowCount).toBeGreaterThan(0);
      for (let i = 0; i < rowCount; i++) {
        // DataTables matches each word of the search on its own, in any column
        for (const word of term.toLowerCase().split(/\s+/)) {
          expect((await table.tableRows.nth(i).innerText()).toLowerCase(), `Row ${i + 1} should contain "${word}"`).toContain(word);
        }
      }

      await table.tableSearch.fill('');
      await expect(table.tableInfo).toHaveText(allInfo);
    });

    test('Search with no match shows "No matching records found"', async ({ page }) => {
      const table = newPage(page);
      await table.open(list.path);
      await table.waitForTable();
      await table.tableSearch.fill(noMatchText);

      await expect(table.noMatchingRecords).toHaveText('No matching records found');
      await expect(table.tableInfo).toContainText('Showing 0 to 0 of 0 entries');
    });

    test('Show entries changes the number of rows', async ({ page }) => {
      const table = newPage(page);
      await table.open(list.path);
      await table.waitForTable();
      const total = await totalEntries(table);

      await expect(table.tableRows).toHaveCount(Math.min(10, total));
      await table.pageSizeSelect.selectOption('25');
      await expect(table.tableRows).toHaveCount(Math.min(25, total));
      await expect(table.tableInfo).toContainText(`Showing 1 to ${Math.min(25, total)} of ${total}`);
    });

    test('Next and Previous move between pages', async ({ page }) => {
      const table = newPage(page);
      await table.open(list.path);
      await table.waitForTable();
      const total = await totalEntries(table);
      test.skip(total <= 10, `Only ${total} records, so there is no second page`);

      // Compare one cell, not the whole row (rows contain hidden action menus)
      const firstCell = table.cell(table.tableRows.first(), list.searchColumn);
      const valuePage1 = (await firstCell.innerText()).trim();
      await table.nextPageButton.click();
      await expect(table.tableInfo).toContainText(`Showing 11 to ${Math.min(20, total)} of ${total}`);

      await table.previousPageButton.click();
      await expect(table.tableInfo).toContainText(`Showing 1 to 10 of ${total}`);
      await expect(firstCell).toHaveText(valuePage1);
    });

    test('Column headers sort the table', async ({ page }) => {
      const table = newPage(page);
      await table.open(list.path);
      await table.waitForTable();
      // Sorting is switched off on every list seen so far; report it as NOT TESTED rather than guess
      test.skip((await table.sortableHeaders.count()) === 0, 'Sorting is turned off on this list (all headers are "sorting_disabled")');

      const header = table.sortableHeaders.first();
      await header.click();
      await expect(header).toHaveAttribute('aria-sort', /ascending|descending/);
    });
  });
}

// Number of records from "Showing 1 to 10 of N entries"
async function totalEntries(table: BasePage) {
  const info = await table.tableInfo.innerText();
  return Number(info.match(/of ([\d,]+) entries/)?.[1].replace(/,/g, '') ?? 0);
}

// Lists searched and paged by the server (search form, ?page=N links)
function serverTableTests(list: ListTable, newPage: (page: Page) => BasePage) {
  test.describe(`${list.name} list table`, () => {
    test('Search finds a record and keeps the search text', async ({ page }) => {
      const table = newPage(page);
      await table.open(list.path);
      const term = await table.cellText(table.serverRows.first(), list.searchColumn);
      expect(term, 'First row should have a value to search for').not.toBe('');

      await table.serverSearch.fill(term);
      await Promise.all([table.page.waitForURL(/[?&]search=/), table.serverSearch.press('Enter')]);

      await expect(table.serverSearch).toHaveValue(term);
      await expect(table.serverRows.first()).toContainText(term);
      await expect(table.serverError).toHaveCount(0);
    });

    test('Search with no match shows no rows', async ({ page }) => {
      const table = newPage(page);
      await table.open(list.path);
      await table.serverSearch.fill(noMatchText);
      await Promise.all([table.page.waitForURL(/[?&]search=/), table.serverSearch.press('Enter')]);

      await expect(table.serverRows).toHaveCount(0);
      await expect(table.serverError).toHaveCount(0);
    });

    test('Page 2 link opens the next set of records', async ({ page }) => {
      const table = newPage(page);
      await table.open(list.path);
      // Compare the record name cell (whole rows contain hidden action menus)
      const firstCell = table.cell(table.serverRows.first(), list.searchColumn);
      const valuePage1 = (await firstCell.innerText()).trim();

      await table.serverPageLink(2).click();
      await expect(table.page).toHaveURL(/[?&]page=2/);
      await expect(table.serverRows.first()).toBeVisible();
      await expect(firstCell).not.toHaveText(valuePage1);
      await expect(table.serverError).toHaveCount(0);
    });
  });
}

// One page visited by the keyword search
export type VisitedPage = {
  type: 'Menu' | 'Search box' | 'Pagination' | 'Detail';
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
