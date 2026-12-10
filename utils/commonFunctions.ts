// Reusable checks shared by all module tests
import { Page } from '@playwright/test';
import ExcelJS from 'exceljs';
import { test, expect } from '../fixtures/testFixtures';
import { BasePage, SubPage, SetupList } from '../PageObjects/BasePage';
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
      const response = await setup.submitForm();

      expect(response.status(), 'Empty submit should not crash the server').toBeLessThan(500);
      for (const message of list.requiredMessages) {
        await expect(setup.messageAlert, `Should show "${message}"`).toContainText(message);
      }
    });

    // Create -> edit -> delete run in order on the same record (tests in a file run in order).
    // Not "serial" mode on purpose: a failed step is reported and the next steps still run.
    test.describe('Record lifecycle', () => {
      test('Create a record and see it in the list', async ({ page }) => {
        const setup = newPage(page);
        await setup.open(list.path);
        await setup.openAddForm();
        await setup.fillForm({ [list.nameField]: recordName, ...list.fields });
        const response = await setup.submitForm();
        expect(response.status(), 'Save should not return a server error').toBeLessThan(500);

        // Message checks are soft: a missing message is reported, but the record is still checked
        await expect.soft(setup.messageAlert, 'A success message should be shown after saving').toContainText('Success!');
        if (list.createdMessage) await expect.soft(setup.messageAlert).toContainText(list.createdMessage);
        await setup.showAllRows();
        await expect(setup.row(recordName), 'New record should appear in the table').toHaveCount(1);
      });

      test('Edit form opens with saved values and the change is kept after reload', async ({ page }) => {
        const setup = newPage(page);
        await setup.open(list.path);
        await setup.showAllRows();
        await setup.rowAction(recordName, 'Edit');
        await expect(setup.field(list.nameField), 'Edit form should show the saved name').toHaveValue(recordName);

        await setup.fillForm({ [list.editField]: editedValue });
        const response = await setup.submitForm();
        expect(response.status(), 'Update should not return a server error').toBeLessThan(500);
        await expect.soft(setup.messageAlert, 'A success message should be shown after updating').toContainText('Success!');
        if (list.updatedMessage) await expect.soft(setup.messageAlert).toContainText(list.updatedMessage);

        // Reload and open the record again
        await setup.open(list.path);
        await setup.showAllRows();
        await expect(setup.row(finalName), 'Edit should update the record, not add a new one').toHaveCount(1);
        await setup.rowAction(finalName, 'Edit');
        await expect(setup.field(list.editField)).toHaveValue(editedValue);
      });

      test('Delete asks for confirmation and removes the record', async ({ page }) => {
        const setup = newPage(page);
        await setup.open(list.path);
        await setup.showAllRows();
        // Delete the edited record, or the original one if the edit step did not save
        const name = (await setup.row(finalName).count()) ? finalName : recordName;
        await setup.rowAction(name, 'Delete');
        await expect(setup.confirmPopup).toContainText('Are you sure?');

        await setup.confirmDelete();
        await expect(setup.confirmPopup).toContainText('Success');
        if (list.deletedMessage) await expect(setup.confirmPopup).toContainText(list.deletedMessage);

        await setup.open(list.path);
        await setup.showAllRows();
        await expect(setup.row(recordName), 'Deleted record should be gone after reload').toHaveCount(0);
      });

      // Safety net, run as the last step: remove anything this run left behind (e.g. after a failed test).
      // A test, not afterAll: afterAll also runs when a worker restarts after a failure, which would
      // delete the record before the edit and delete steps get to it.
      test('Clean up QA-AUTO records left by this run', async ({ page }) => {
        const setup = newPage(page);
        for (let i = 0; i < 5; i++) {
          await setup.open(list.path);
          await setup.showAllRows();
          if (!(await setup.row(recordName).count())) break;
          await setup.rowAction(recordName, 'Delete');
          await setup.confirmDelete();
          await expect(setup.confirmPopup).toContainText('Success');
        }
        await setup.open(list.path);
        await setup.showAllRows();
        await expect(setup.row(recordName), 'No QA-AUTO record of this run should remain').toHaveCount(0);
      });
    });
  });
}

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
