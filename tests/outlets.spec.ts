// Merge Outlet and New Outlets (Field Sales > Setup).
// Real outlets are never changed: every request that would save data is stopped in the browser (BasePage.stopSaves).
// Only the last group saves, and only outlets named QA-AUTO that it created itself; they are deleted after each test.
import fs from 'fs';
import ExcelJS from 'exceljs';
import { Page } from '@playwright/test';
import { test, expect, loggedOut } from '../fixtures/testFixtures';
import { MergeOutletsPage } from '../PageObjects/MergeOutletsPage';
import { NewOutletsPage } from '../PageObjects/NewOutletsPage';

// POST requests that only read data
const lookups = /\/(custom\/user\/search|custom\/address\/search|get\/shop\/details|outlet\/similar)$/;

// No video: saving it took minutes on a busy computer and ran tests into their time limit.
// Screenshots and traces are kept.
test.use({ headless: true, video: 'off' });
test.describe.configure({ mode: 'parallel' }); // tests do not depend on each other

// Listed as BLOCKED in the Excel report, with the reason
function blocked(name: string, reason: string) {
  test(name, { annotation: { type: 'blocked', description: reason } }, () => { test.skip(true, reason); });
}

async function applyFilter(page: Page) {
  await Promise.all([
    page.waitForEvent('load', { timeout: 60000 }),
    page.getByRole('button', { name: 'Apply Filter' }).click(),
  ]);
}

test.describe('Merge Outlets', () => {
  let merge: MergeOutletsPage;
  let stopped: { url: string; body: string }[];

  test.beforeEach(async ({ page }) => {
    merge = new MergeOutletsPage(page);
    stopped = await merge.stopSaves(lookups);
  });

  test('Opens from the menu search with no console or network errors', async ({ page }) => {
    await merge.openFromMenuSearch(MergeOutletsPage.menuName);
    await expect(page).toHaveURL(new RegExp(`${MergeOutletsPage.path}$`));
    await expect(merge.pageTitle('Merge Duplicate Outlets')).toBeVisible();
    await expect(merge.mergeButton).toBeVisible();
    expect(merge.consoleErrors).toEqual([]);
    expect(merge.failedRequests).toEqual([]);
  });

  test('"Merge for" options each have their own value', async () => {
    await merge.openWith();
    const values = await merge.mergeFor.locator('option').evaluateAll(o => o.map(x => (x as HTMLOptionElement).value));
    expect(values.filter((v, i) => values.indexOf(v) !== i), 'Two options with one value give the same list').toEqual([]);
  });

  test('Phone number filter shows only that number', async () => {
    await merge.openWith({ merge_for: 'surveyor' });
    const phone = (await merge.groupList())[0].key;
    await merge.openWith({ phone_number: phone });
    expect((await merge.groupList()).map(g => g.key)).toEqual([phone]);
  });

  test('Outlet IDs filter shows those outlets side by side', async ({ page }) => {
    await page.goto(NewOutletsPage.path, { waitUntil: 'load' });
    const records = (await new NewOutletsPage(page).records()).slice(0, 2);
    await merge.openWith({ ids: records.map(r => r.id).join(',') });
    await expect(merge.groups).toHaveCount(1);
    for (const record of records) await expect(merge.groups).toContainText(record.contactnumber ?? record.address);
  });

  test('Outlet IDs filter: letters do not break the page', async ({ page }) => {
    const response = await merge.openWith({ ids: 'abc' });
    expect.soft(await page.locator('body').innerText(), 'No database error shown to the user').not.toContain('SQLSTATE');
    expect(response?.status()).toBeLessThan(500);
  });

  test('Outlet IDs filter: an unknown ID gives no group to merge', async () => {
    await merge.openWith({ ids: '999999999' });
    await expect(merge.groups).toHaveCount(0);
  });

  test('Duration "Today" sends today\'s date', async ({ page }) => {
    await merge.openWith();
    await merge.duration.selectOption({ label: 'Today' }, { force: true });
    await expect(merge.dateFrom).toHaveValue(/^\d{4}-\d\d-\d\d$/);
    const today = await merge.dateFrom.inputValue();
    await page.getByText('Click to expand / collapse').first().click();
    await applyFilter(page);
    expect(new URL(page.url()).searchParams.get('date_from')).toBe(today);
    await expect(merge.serverError).toHaveCount(0);
  });

  test('Pradesh filter changes the list', async () => {
    const lists: string[] = [];
    for (const state of ['PRADESH 1', 'PRADESH 2']) {
      await merge.openWith({ merge_for: 'surveyor', state_id: state });
      lists.push((await merge.groupList()).map(g => g.key).join(', '));
    }
    expect(lists[0], 'PRADESH 1 and PRADESH 2 should not give the same outlets').not.toBe(lists[1]);
  });

  test('Every group is a real duplicate and Count matches the outlets listed', async () => {
    await merge.openWith({ merge_for: 'surveyor' });
    const groups = await merge.groupList();
    expect(groups.length).toBeGreaterThan(0);
    expect.soft(groups.filter(g => g.outlets < 2).map(g => g.key), 'Groups with a single outlet have nothing to merge').toEqual([]);
    expect.soft(groups.filter(g => g.count !== g.outlets), 'Count should equal the outlets listed').toEqual([]);
  });

  test('Outlet Name mode has the merge button its instructions mention', async ({ page }) => {
    await merge.openWith({ merge_for: 'all_outlet_with_outlet_name' });
    await expect(page.getByText('then click Merge Selected Duplicates')).toBeVisible();
    await expect(merge.mergeButton).toBeVisible();
  });

  test('Each field has one value chosen, and another can be picked', async () => {
    await merge.openWith({ merge_for: 'surveyor' });
    const group = merge.groups.first();
    const names = await group.locator('input[type=radio]').evaluateAll(r => [...new Set(r.map(x => (x as HTMLInputElement).name))]);
    expect(names.length).toBe(5); // name, owner, category, address, PAN (the phone is the group itself)
    for (const name of names) {
      const options = group.locator(`input[name="${name}"]`);
      await expect(group.locator(`input[name="${name}"]:checked`)).toHaveCount(1);
      await options.last().check();
      await expect(options.first()).not.toBeChecked();
    }
  });

  test('Select All ticks and unticks every group', async () => {
    await merge.openWith({ merge_for: 'surveyor' });
    const all = await merge.groupCheckboxes.count();
    await merge.selectAll.click();
    await expect(merge.page.locator('.merge-checkbox:checked')).toHaveCount(all);
    await merge.selectAll.click();
    await expect(merge.page.locator('.merge-checkbox:checked')).toHaveCount(0);
  });

  test('Merging with nothing selected is refused', async ({ page }) => {
    await merge.openWith({ merge_for: 'surveyor' });
    await merge.mergeButton.click();
    await page.waitForTimeout(1500);
    expect(stopped.map(s => s.url), 'No merge request should be sent').toEqual([]);
  });

  test('Merging asks for confirmation first', async ({ page }) => {
    await merge.openWith({ merge_for: 'surveyor' });
    await merge.groupCheckboxes.first().check();
    await merge.mergeButton.click();
    await page.waitForTimeout(1500);
    expect(stopped.map(s => s.url), 'The merge request should wait for a Yes').toEqual([]);
  });
});

test.describe('New Outlets', () => {
  let outlets: NewOutletsPage;
  let stopped: { url: string; body: string }[];

  test.beforeEach(async ({ page }) => {
    outlets = new NewOutletsPage(page);
    stopped = await outlets.stopSaves(lookups);
  });

  test('Opens from the menu search with no console or network errors', async ({ page }) => {
    await outlets.openFromMenuSearch(NewOutletsPage.menuName);
    await expect(page).toHaveURL(new RegExp(`${NewOutletsPage.path}$`));
    await expect(outlets.pageTitle('New Outlet Verification')).toBeVisible();
    await expect(outlets.rows).toHaveCount(10);
    expect(outlets.consoleErrors).toEqual([]);
    expect(outlets.failedRequests).toEqual([]);
  });

  test('Browser tab has a title', async ({ page }) => {
    await outlets.openWith();
    await expect(page).toHaveTitle(/\S/);
  });

  test('Page source holds no private staff data', async () => {
    await outlets.openWith();
    const user = (await outlets.records()).find(r => r.user_name)?.user_name ?? {};
    const exposed = ['EmailAddress', 'ContactNumber', 'pan_number', 'imei_info', 'fcm_token', 'reset_code', 'leaves_taken'].filter(k => k in user);
    expect(exposed, 'Fields of the sales person sent with every outlet').toEqual([]);
  });

  test('Search by name, in any letter case', async () => {
    await outlets.openWith();
    await outlets.search.fill('lAxMi');
    await Promise.all([outlets.page.waitForEvent('load'), outlets.search.press('Enter')]);
    const names = (await outlets.records()).map(r => r.outletname);
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(name).toMatch(/laxmi/i);
  });

  test('Search with no match, and with special characters, shows the empty message', async ({ page }) => {
    for (const text of ['zzqqxx', `'%"<b>`]) {
      const response = await outlets.openWith({ search: text });
      expect(response?.status()).toBe(200);
      await expect(page.getByText('No outlets found matching the current filters.')).toBeVisible();
    }
  });

  test('Pages follow on, and the last page ends at the total', async ({ page }) => {
    await outlets.openWith();
    const total = await outlets.total();
    const first = (await outlets.records()).map(r => r.id);
    await Promise.all([page.waitForEvent('load'), outlets.serverPageLink(2).click()]);
    await expect(outlets.summary).toContainText('Showing 11–20');
    expect((await outlets.records()).filter(r => first.includes(r.id))).toEqual([]);
    await outlets.openWith({ page: String(Math.ceil(total / 10)) });
    await expect(outlets.summary).toContainText(`–${total} of ${total}`);
  });

  test('Date filter shows only outlets created in that period', async () => {
    await outlets.openWith({ date_from: '2026-01-01', date_to: '2026-01-31' });
    const dates = await outlets.rows.locator('td:nth-child(7) > div:first-child').allInnerTexts();
    expect(dates.length).toBeGreaterThan(0);
    for (const date of dates) expect(date).toMatch(/^2026-01-/);
  });

  test('Duration "Today" sends today\'s date', async ({ page }) => {
    await outlets.openWith();
    await outlets.duration.selectOption({ label: 'Today' }, { force: true });
    await expect(outlets.dateFrom).toHaveValue(/^\d{4}-\d\d-\d\d$/);
    const today = await outlets.dateFrom.inputValue();
    await page.getByText('Click to expand / collapse').first().click();
    await applyFilter(page);
    expect(new URL(page.url()).searchParams.get('date_from')).toBe(today);
  });

  test('Pradesh filter shows only that Pradesh', async () => {
    await outlets.openWith({ state_id: 'PRADESH 1' });
    const wrong = (await outlets.records()).filter(r => r.pradesh !== 'PRADESH 1').map(r => `#${r.id} ${r.pradesh}`);
    expect(wrong, 'Outlets of another Pradesh').toEqual([]);
  });

  test('Province filter shows only that province', async () => {
    await outlets.openWith({ 'province_id[]': '3' });
    const provinces = (await outlets.records()).map(r => String(r.province_id));
    expect(provinces.length).toBeGreaterThan(0);
    expect([...new Set(provinces)]).toEqual(['3']);
  });

  test('Verified filters show only outlets with that status', async () => {
    for (const [filter, label] of [['outlet_not_verified', 'Not Verified'], ['outlet_verified', 'Verified']]) {
      await outlets.openWith({ [filter]: '1' });
      for (const text of await outlets.page.locator('.verify-label').allInnerTexts()) expect(text).toBe(label);
    }
  });

  test('User filter shows only outlets of that sales person', async ({ page }) => {
    await outlets.openWith();
    const name = (await outlets.records()).find(r => r.user_name)!.user_name.SalesRepName;
    await page.getByText('Click to expand / collapse').first().click();
    await outlets.userFilter.click();
    await page.locator('.select2-search__field').last().fill(name);
    await page.locator('.select2-results__option').filter({ hasText: name }).first().click({ timeout: 15000 });
    await applyFilter(page);
    const names = (await outlets.records()).map(r => r.user_name?.SalesRepName);
    expect(names.length).toBeGreaterThan(0);
    expect([...new Set(names)]).toEqual([name]);
  });

  test('Export Excel downloads a real Excel file', async ({ page }) => {
    await outlets.openWith({ search: 'laxmi' }); // small list: gentle on the shared server
    const download = page.waitForEvent('download', { timeout: 45000 });
    await page.getByRole('link', { name: 'Export Excel' }).click();
    const file = await (await download).path();
    expect(fs.readFileSync(file).subarray(0, 2).toString()).toBe('PK');
  });

  test('Outlet details open with no script error', async () => {
    await outlets.openWith();
    await outlets.rows.first().locator('.outlet-name-cell').click();
    const name = (await outlets.records())[0].outletname.replace(/\s+/g, ' ');
    await expect(outlets.detailsPopup).toContainText(name, { timeout: 45000 });
    await outlets.page.waitForTimeout(1000);
    expect(outlets.consoleErrors).toEqual([]);
  });

  test('Add form shows all its fields', async () => {
    await outlets.openWith();
    await outlets.openAdd();
    for (const field of ['outletname', 'billing_name', 'ward_number', 'city', 'tole', 'address', 'contactnumber', 'secondary_phone', 'pan_number', 'landline_number', 'ownername']) {
      await expect.soft(outlets.input(field), field).toBeVisible();
    }
    for (const field of ['address_id', 'province_id', 'district_id', 'municipality_id', 'category', 'sub_category', 'sub_sub_category', 'outlet_group', 'asm_id', 'outlet_verified']) {
      await expect.soft(outlets.input(field), field).toHaveCount(1); // styled dropdowns hide the real one
    }
  });

  test('Province fills districts, district fills municipalities', async () => {
    await outlets.openWith();
    await outlets.openAdd();
    await outlets.input('province_id').selectOption('3', { force: true });
    await expect(outlets.input('district_id').locator('option', { hasText: 'Chitwan' })).toHaveCount(1);
    await outlets.input('district_id').selectOption({ label: (await outlets.input('district_id').locator('option', { hasText: 'Chitwan' }).innerText()).trim() }, { force: true });
    await expect(outlets.input('municipality_id').locator('option', { hasText: 'Bharatpur' })).toHaveCount(1);
  });

  test('Reset clears the form; closing it saves nothing', async () => {
    await outlets.openWith();
    await outlets.openAdd();
    await outlets.input('outletname').fill('QA-AUTO not saved');
    await outlets.form.getByRole('button', { name: 'Reset' }).click();
    await expect(outlets.input('outletname')).toHaveValue('');
    await outlets.formPopup.locator('.close').first().click();
    await expect(outlets.input('outletname')).toBeHidden();
    expect(stopped).toEqual([]);
  });

  test('Excel upload without a file is not sent; the sample file exists', async ({ page }) => {
    await outlets.openWith();
    await outlets.openAdd();
    await outlets.formPopup.getByRole('button', { name: 'Upload' }).click();
    await page.waitForTimeout(500);
    expect(stopped).toEqual([]);
    const sample = await page.getByRole('link', { name: 'Sample File' }).getAttribute('href');
    expect((await page.request.get(sample!)).status()).toBe(200);
  });

  test('Edit form shows the saved address', async ({ page }) => {
    await outlets.openWith({ 'province_id[]': '3' });
    const record = (await outlets.records())[0];
    await page.locator('.edit-shop').first().click();
    await expect(outlets.input('outletname')).toHaveValue(record.outletname);
    await page.waitForTimeout(3000); // the district and municipality lists load one after the other
    for (const field of ['province_id', 'district_id', 'municipality_id']) {
      await expect.soft(outlets.input(field), `${field} of outlet #${record.id}`).toHaveValue(String(record[field]));
    }
  });

  test('Analyze & Merge compares similar outlets and closes', async ({ page }) => {
    await outlets.openWith();
    await outlets.openPanel();
    await expect(outlets.panel).toContainText(/similar outlet\(s\) found|No similar outlets found/);
    await outlets.candidates.first().click();
    await expect(outlets.panel.locator('.field-row')).toHaveCount(6);
    await page.keyboard.press('Escape');
    await expect(outlets.panel).not.toHaveClass(/open/);
    expect(stopped).toEqual([]);
  });

  for (const action of ['Merge into Existing Outlet', 'Verify as New Outlet']) {
    test(`${action}: the confirmation can be read and clicked`, async () => {
      await outlets.openWith();
      await outlets.openPanel();
      if (action.startsWith('Merge')) await outlets.candidates.first().click();
      await (action.startsWith('Merge') ? outlets.mergeButton : outlets.verifyAsNewButton).click();
      await expect(outlets.confirmPopup).toBeVisible();
      await outlets.page.waitForTimeout(500); // popup slides in
      expect.soft(await outlets.isOnTop(outlets.confirmPopup.locator('.swal2-cancel')), 'Cancel is not covered').toBe(true);
      expect.soft(await outlets.isOnTop(outlets.confirmPopup.locator('.swal2-confirm')), 'Yes is not covered').toBe(true);
    });
  }

  test('Verify and Delete ask first, and Cancel sends nothing', async ({ page }) => {
    await outlets.openWith();
    for (const button of ['.verify-shop', '.delete-shop']) {
      await page.locator(button).first().click();
      await expect(outlets.confirmPopup).toContainText('Are you sure?');
      await outlets.confirmPopup.getByRole('button', { name: 'Cancel' }).click();
      await expect(outlets.confirmPopup).toHaveCount(0);
    }
    expect(stopped).toEqual([]);
  });
});

test.describe('Outlets: real saves with QA-AUTO outlets', () => {
  // Own login: the app shows "Success!" / "Error!" on the next page of the session,
  // so a test sharing the session could take another test's message
  test.use(loggedOut);
  test.describe.configure({ timeout: 180000 });

  let outlets: NewOutletsPage;
  let tag: string;            // start of every outlet name in this test
  let mine: Set<string>;      // ids of the outlets this test created
  let uploading: boolean;

  // Remember the ids of this test's outlets, so they (and no others) may be changed
  async function own(list: 'all' | 'new' = 'all', name = tag) {
    const found = await outlets.find(name, list);
    found.forEach(r => mine.add(String(r.id)));
    return found;
  }

  function allow(path: string, body: string) {
    const form = new URLSearchParams(body);
    const part = (name: string) => [...body.matchAll(new RegExp(`name="${name}"\\r?\\n\\r?\\n([^\\r\\n]*)`, 'g'))].map(m => m[1]);
    if (path === '/shop/verify') return mine.has(form.get('id')!);
    if (path === '/shop/excel/import') return uploading;
    if (path === '/outlet/merge-into-existing') return mine.has(form.get('new_outlet_id')!) && mine.has(form.get('target_outlet_id')!);
    if (path === '/merge/outlets') {
      const ids = part('all_ids').flatMap(v => JSON.parse(v));
      return ids.length > 1 && ids.every(id => mine.has(String(id))) && !body.includes('contactnumbers[]');
    }
    if (path === '/define/shop/name') {
      if (form.get('type') === 'delete') return mine.has(form.get('id')!);
      const [type] = part('type');
      return !!part('outletname')[0]?.startsWith('QA-AUTO ') && (type === 'add' || (type === 'modify' && mine.has(part('id')[0])));
    }
    return false;
  }

  test.beforeEach(async ({ page, loginPage }, testInfo) => {
    outlets = new NewOutletsPage(page);
    tag = `QA-AUTO ${Date.now()}${testInfo.workerIndex}`;
    mine = new Set();
    uploading = false;
    await outlets.stopSaves(lookups, allow);
  });

  test.afterEach(async () => {
    for (const outlet of await own()) {
      await outlets.find(tag);
      await outlets.confirmRow('.delete-shop', outlet.id);
    }
    expect(await outlets.find(tag), 'Test outlets should all be deleted').toEqual([]);
  });

  test('Create an outlet: success message and shown in the list', async () => {
    expect(await outlets.create(tag, { ownername: 'QA-AUTO Ram' })).toContain('Success!');
    const [saved] = await own('new');
    expect(saved).toMatchObject({ outletname: tag, ownername: 'QA-AUTO Ram', address: 'QA-AUTO Address', province_id: '3', district_id: '35' });
  });

  test('Duplicate outlet name is refused', async () => {
    await outlets.create(tag);
    expect(await outlets.create(tag)).toContain('already been taken');
    expect(await own()).toHaveLength(1);
  });

  test('Outlet without an address is refused', async () => {
    expect(await outlets.create(tag, { address: '' })).toContain('address field is required');
    expect(await own()).toHaveLength(0);
  });

  test('Letters as contact, a negative ward and a 1-digit PAN are refused', async () => {
    const message = await outlets.create(tag, { contactnumber: `abc${String(Date.now()).slice(-5)}`, ward_number: '-5', pan_number: '1' });
    expect.soft(message).toContain('Error!');
    expect(await own()).toHaveLength(0);
  });

  test('Editing the owner keeps the address', async ({ page }) => {
    await outlets.create(tag);
    const [before] = await own('new');
    await page.locator('.edit-shop').first().click();
    await expect(outlets.input('outletname')).toHaveValue(tag);
    await page.waitForTimeout(2000); // the address lists load
    await outlets.input('ownername').fill('QA-AUTO Changed');
    expect(await outlets.save()).toContain('Success!');
    const [after] = await own();
    expect.soft(after.ownername).toBe('QA-AUTO Changed');
    for (const field of ['province_id', 'district_id', 'municipality_id']) expect.soft(after[field], field).toBe(before[field]);
  });

  test('Verified outlet leaves the New Outlets list; deleted outlet is gone', async () => {
    await outlets.create(tag);
    const [outlet] = await own('new');
    expect(await outlets.confirmRow('.verify-shop', outlet.id)).toMatchObject({ success: true, outlet_verified: true });
    expect(await own('new')).toHaveLength(0);
    expect(await own()).toHaveLength(1);
    expect(await outlets.confirmRow('.delete-shop', outlet.id)).toMatchObject({ type: 'success' });
    expect(await own()).toHaveLength(0);
  });

  test('Merge Outlets page: chosen values are kept and the duplicate is gone', async ({ page }) => {
    await outlets.create(`${tag} A`, { ownername: 'QA-AUTO First' });
    await outlets.create(`${tag} B`, { ownername: 'QA-AUTO Second' });
    const ids = (await own()).map(r => r.id);
    expect(ids).toHaveLength(2);
    const merge = new MergeOutletsPage(page);
    await merge.openWith({ ids: ids.join(',') });
    await merge.groups.getByRole('radio').and(page.locator('[value="QA-AUTO Second"]')).check();
    await merge.groupCheckboxes.check();
    const loaded = page.waitForEvent('load', { timeout: 60000 });
    await merge.mergeButton.click();
    await loaded;
    await expect(merge.messageAlert.first()).toContainText('Outlet Merged');
    const left = await own();
    expect(left).toHaveLength(1);
    expect(left[0].ownername).toBe('QA-AUTO Second');
  });

  test('Analyze & Merge: outlet is merged into the existing one', async ({ page }) => {
    await outlets.create(`${tag} A`, { ownername: 'QA-AUTO Keep' });
    await outlets.create(`${tag} B`);
    const [keep, extra] = (await own('new')).sort((a, b) => a.id - b.id);
    await page.locator(`.btn-analyze[data-id="${extra.id}"]`).click();
    await page.locator(`.candidate-card[data-id="${keep.id}"]`).click({ timeout: 30000 });
    await outlets.mergeButton.click();
    const answer = page.waitForResponse(r => r.url().endsWith('/outlet/merge-into-existing'), { timeout: 60000 });
    await outlets.confirmPopup.locator('.swal2-confirm').press('Enter'); // by keyboard: the side panel covers the button
    expect(await (await answer).json()).toMatchObject({ success: true });
    const left = await own();
    expect(left.map(r => [r.id, r.ownername])).toEqual([[keep.id, 'QA-AUTO Keep']]);
  });

  test('Upload outlets from Excel', async ({ page }, testInfo) => {
    await outlets.openWith();
    const sample = await page.request.get((await page.getByRole('link', { name: 'Sample File', includeHidden: true }).getAttribute('href'))!);
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await sample.body() as any);
    const row = book.worksheets[0].getRow(2); // the sample's only outlet becomes a QA-AUTO one
    const set = (header: string, value: string) => {
      const column = (book.worksheets[0].getRow(1).values as string[]).indexOf(header);
      expect(column, `Sample file should have the column "${header}"`).toBeGreaterThan(0);
      row.getCell(column).value = value;
    };
    set('Outlet Name', tag);
    set('Address', 'QA-AUTO Address');
    set('Contact Number', '0099' + String(Date.now()).slice(-6));
    set('Owner Name', 'QA-AUTO Owner');
    expect(book.worksheets[0].actualRowCount, 'Only one outlet in the file').toBe(2);
    const file = testInfo.outputPath('qa-auto-outlet.xlsx');
    await book.xlsx.writeFile(file);

    await outlets.openAdd();
    await outlets.formPopup.locator('input[name="bulk_file"]').setInputFiles(file);
    uploading = true;
    const answer = page.waitForResponse(r => r.url().endsWith('/shop/excel/import'), { timeout: 60000 });
    await outlets.formPopup.getByRole('button', { name: 'Upload' }).click();
    expect.soft((await answer).status()).toBeLessThan(400);
    await page.waitForLoadState('load');
    const [saved] = await own();
    expect(saved).toMatchObject({ outletname: tag, ownername: 'QA-AUTO Owner' });
  });

  blocked('Completely empty form is refused', 'If the server accepted it, the outlet would have no QA-AUTO name to find and delete it by.');
});
