# End-to-End Testing: Scope, Rules and Progress

This file records what the end-to-end suite tests, the safety rules agreed for the UAT environment, the bugs found, and what is still untested. Update it whenever tests are added.

## HLD-8384-012 – PHP 8.5 / Laravel 12 regression run (2026-12-22)

The upgrade is treated as complete; this work checks for broken existing
functionality only. The required read-only regression spec is
`tests/php_broken_test_check.ts` and reuses the existing Page Objects. It covers
authenticated dashboard access, representative page loading, browser console
and HTTP response collection, attendance summary API/table behavior, and safe
empty-form validation.

### Actual execution

| Run | Result | Notes |
|---|---|---|
| `npx playwright test tests/php_broken_test_check.ts --project=edge` | **5 passed** | Setup authentication plus all four regression checks passed. No console errors, failed responses, broken images, or attendance API assertion failures were observed by the spec. |
| `npx playwright test tests/php_broken_test_check.ts --project=chromium` | **Blocked** | Bundled Chromium cannot start in this managed Windows environment: `browserType.launch: spawn EPERM`. |
| Existing read-only batch: usability, report filters, exports on Edge | **1 passed, 38 harness-reported failures** | The application checks reached the site, but Playwright marked tests failed during `browserContext.close` because the configured video/trace child process returned `spawn EPERM`. One application assertion also reproduced the known Distributor Names mobile overflow of 531px. |

The reliable upgrade regression result is therefore **PASS on the supported Edge
path** and **BLOCKED for bundled Chromium**. No backend code or production data
was changed. Existing CRUD/permissions suites were not run because they create,
edit, delete, or change test accounts.

### Environment workaround

The setup project uses installed Edge (`channel: 'msedge'`) so authentication can
run where bundled Chromium is blocked. The normal Chromium project remains
available for machines that permit the bundled browser. The regression spec
disables video and trace only for its own run because those artifact processes
also trigger the managed-environment `spawn EPERM`; screenshots and HTML/Excel
results remain available from the configured suite runs.

## Safety rules (agreed 2026-12-10)

| Area | Decision |
|---|---|
| Writing data | **Setup / master lists only.** No orders, stock, cheques, excise, TADA or approvals. |
| Test records | Named `QA-AUTO <list> <timestamp>`. Each run deletes its own records, and a clean-up step removes anything a failed test left behind. |
| Approve / reject | Only on records the tests create. Approvals only exist for orders, TADA and stock, which are out of scope, so approvals are **NOT TESTED**. |
| Permissions | Tests create a QA-AUTO role and user with limited access, use them, then delete them (`tests/permissions.spec.ts`). |
| Password change | Only on that QA-AUTO user, never on superadmin. |
| Server load | `workers: 2` in `playwright.config.ts`, and the keyword search reads one page at a time. The UAT server returned **502 Bad Gateway** when several jobs ran in parallel. |
| Virtual Library | **Skipped on request.** See bug 1. |

## Add / edit / delete tests (setup lists)

Defined once in `utils/commonFunctions.ts` (`setupListCrudTests`). Each list's settings are in its module Page Object (`HrAdminPage.setupLists`, `FieldSalesPage.setupLists`). The expected messages are the ones actually seen in the app.

For each list:

1. **Empty form shows required field messages.** Submits the Add New form empty. The server must not return an error (500), and every required-field message must appear. Nothing is saved. Where a field is marked `required` in the page (e.g. Book Category), the browser itself stops the form and shows its own message; the test then checks that the popup stays open and the browser message is there.
1. **Close (x) hides the popup and saves nothing.** Types a QA-AUTO name, closes the popup, reloads the list and checks no such record exists. (Added 2026-12-11.)
1. **Reset clears what was typed and keeps the popup open.** Types a name, presses Reset, checks the field is empty and the popup is still open. Nothing is sent. (Added 2026-12-11.)
2. **Create a record and see it in the list.** Fills the form and saves. Checks for "Success!" (plus the exact message where known) and that the record appears in the table.
3. **Edit form opens with saved values and the change is kept after reload.** The edit form must show the saved name. Changes a field, saves, reloads, and checks that exactly one record has the new value.
4. **Delete asks for confirmation and removes the record.** Checks for "Are you sure?", confirms, checks for "Success", reloads, and checks the record is gone. If the edit step did not save, it deletes the original record instead.
5. **Clean up QA-AUTO records left by this run.** Deletes any record with this run's name that is still there, then checks none remain.

Why it is built this way:
- Steps 2-5 run in file order but **not** in Playwright "serial" mode, so one failure does not skip the rest. For example, Give Away shows no success message, but its edit and delete are still tested.
- Clean-up is a **test, not an `afterAll` hook**. Playwright restarts the worker after a failed test and runs `afterAll` at that moment, which deleted the record before the edit step could use it.
- Success-message checks are **soft**: a missing message is reported, but the test still checks that the record was saved.
- Every run uses one id (`QA_RUN_ID`, set in `playwright.config.ts`) so all workers name the record the same way.
- `submitForm()` waits for the reloaded page, and `showAllRows()` retries until the table really shows 100 rows. Without this, the test sometimes read the old page or the first 10 rows only.
- `submitForm()` also accepts a page load sent as GET. The FAQ edit form has `method="put"`, which browsers do not support, so it is sent as a GET; waiting only for a POST made the test hang.
- Lists paged by the server (`serverSearch: true`) are searched with their own search box (`?search=`), because the new record may not be on page 1.
- Rich-text fields (the FAQ answer) are filled through the editor (`richText` setting), and select boxes drawn by select2 are set with `force`, because the real `<select>` is hidden.
- A list whose delete is broken gets `lifecycleBlocked`: its create/edit/delete steps are reported as **BLOCKED** instead of creating records the test could not remove (Organization Grades, bug 13).
- The empty-form check accepts any visible message that contains words, so a stray "×" close button is not mistaken for a message.

| Module | List | Empty form | Create | Edit | Delete |
|---|---|---|---|---|---|
| HR & Admin | Bank Names | PASS | PASS | PASS | PASS |
| HR & Admin | Travel Expense Category | PASS | PASS | PASS | PASS |
| HR & Admin | Travel Category | PASS | PASS | PASS | PASS |
| HR & Admin | Department Names | PASS | PASS | **FAIL** (bug 3) | PASS |
| Field Sales | Give Away | **FAIL** (bug 2) | **FAIL** (bug 5: saved, but no message) | **FAIL** (bug 5: saved, but no message) | PASS |
| HR & Admin | Book Category | PASS | PASS | PASS | PASS |
| HR & Admin | Organization Grades | PASS | BLOCKED (bug 13) | BLOCKED (bug 13) | BLOCKED (bug 13) |
| HR & Admin | Company Names | PASS | PASS | PASS | PASS |
| HR & Admin | Company Branches | PASS | PASS | PASS | PASS |
| HR & Admin | FAQs | PASS | PASS | PASS | PASS |
| Field Sales | Dynamic Messages | **FAIL** (bug 11) | **FAIL** (bug 11: saved, but no message) | **FAIL** (bug 11: saved, but no message) | PASS |
| Field Sales | Outlet Category Groups | PASS | PASS | **FAIL** (bug 12) | **FAIL** (bug 12: the original copy was left) |

The last six lists were added on 2026-12-10. Result in Chrome and in Edge (same in both): 22 PASS, 5 FAIL, 4 BLOCKED. After every run the lists were checked: no QA-AUTO record was left (the one copy left by bug 12 was removed by the clean-up step, and one Organization Grade left by the first run was removed by hand through the app's own delete request).

## Search, page size, pagination and sorting (read-only)

Defined once in `utils/commonFunctions.ts` (`listTableTests`). The pages to test are listed in each module Page Object (`listTables`). These tests only read data: they type in search boxes and click page links, and never save anything.

There are two kinds of list in this app:

| Kind | How it works | Pages tested |
|---|---|---|
| `client` | DataTables in the browser: "Search:" box, "Show entries", Previous / Next | Set Holidays, Bank Names, Department Allowances, Certificate Request, FAQs, Liquor Products, Excise Rate |
| `server` | A search box that reloads the page with `?search=`, and Laravel page links (`?page=2`) | Web Users, Organization Grades, Distributor Names |

`client` lists get 5 tests:
1. **Search shows only matching rows and clearing it shows all rows again.** Searches for a value from the first row (column set by `searchColumn`). Checks that "filtered from" appears, that every row contains each word of the search, and that clearing the box brings back the original "Showing ..." text.
2. **Search with no match** shows "No matching records found" and "Showing 0 to 0 of 0 entries".
3. **Show entries** set to 25 shows 25 rows, or all rows if there are fewer.
4. **Next and Previous move between pages.** "Showing 11 to 20" after Next, and back to the same first row after Previous. Skipped when the list has 10 records or fewer.
5. **Column headers sort the table.** Sorting is turned off on every list in this app (each header has the `sorting_disabled` class), so this is reported as **NOT TESTED** with that reason, not as a failure.

`server` lists get 3 tests:
1. **Search finds a record and keeps the search text** in the box after the page reloads.
2. **Search with no match shows no rows**, and no server error.
3. **Page 2 link** opens `?page=2` with different records.

Pages not included, and why:
- Sales Person: its table has rows nested inside rows, so "first row" is not well defined.
- Route Name: 5,201 rows loaded in the browser. It works the same way as the other client lists, and loading it in every run adds load on UAT.
- User Roles: two tables on one page.
- Post Dated Cheque: it has no "Show entries" box or "Showing ..." text, and its rows expand on small screens.
- Give Away and other lists that have no search box.

Results (Chrome and Edge, same in both): **35 PASS, 1 FAIL, 9 NOT TESTED** per browser.
- FAIL: Web Users search for the full name shown in the list ("super admin") finds nothing. See bug 6.
- NOT TESTED: column sorting on all 7 client lists (turned off in the app), and Next / Previous on FAQs and Excise Rate (10 records or fewer).

Notes on how the checks work:
- Rows are compared by one cell (`searchColumn`), not by the whole row text. Rows contain hidden action menus, which made whole-row comparisons unreliable.
- Some lists put the "#" number in a `<th>` cell, so `cell()` counts both `td` and `th`.
- Some server lists show a "No data available in table" row when empty; it is not counted as a record.

## Permissions (temporary QA-AUTO user)

`tests/permissions.spec.ts` with `PageObjects/UserAccessPage.ts` (User Roles, Web Users, Profile > Change Password). Steps run in order, one browser only (Chrome): access rules are checked by the server, and running in two browsers at once would create two users.

1. Super admin creates role `QA-AUTO Role <run id>` with only these permissions: `dashboard`, `hr and admin`, `hr-admin-setup`, `bank-list`.
2. Super admin creates user `qa-auto-<run id>` with that role. The password is made from the run id; the user is deleted at the end, so it is never a real account.
3. The QA user logs in and sees "Welcome QA-AUTO User ...".
4. The sidebar should not show modules the role has no permission for (LMS, Reports, Approval, Cheque, Factory, ...).
5. Every link in the QA user's sidebar should open (no 403).
6. The allowed page (Bank Names) opens.
7. Pages outside the role (Cheques, Web Users, User Roles, General Settings, Distributor, Factory Order Report, Travel Category, Give Away) should show the 403 page or send the user away.
8. The QA user changes their password on the Profile page. The new password logs in; the old one is refused.
9. Clean-up (always runs): delete the user, then the role, and check both are gone.

Result (Chrome, 2 runs, same result): **7 PASS, 3 FAIL**. The 3 failures are bugs 7 and 8. Login, the allowed page, the 403 page for 5 of 8 pages, password change and clean-up all work. Checked after the run: no QA-AUTO user or role left.

Not tested: **Forgot password**. The "Forgot Password?" link on the login page goes to `/` (bug 9), so there is no flow to test. Session timeout is not tested either: it needs a long idle wait on UAT.

Book Category was added on 2026-12-11, after bug 1 was fixed. Its test record has **no parent** (a top-level category, level 0), because adding a sub-category is what crashed the pages before. Result: all 7 tests pass in Chrome and Edge.

Close (x) and Reset were added on 2026-12-11 for every list above: **all PASS** in Chrome and Edge (24 tests per browser).

Other pop-up forms were looked at and left out on purpose, because they change data that real users see or that other records depend on: Set Holidays (attendance), Route Name (sales routes), LMS videos, Books, Requested Books, Sales Person / Staffs / Web Users (people and logins), Expense Type (has no delete, only Mark Inactive, so a test record could not be removed), Liquor Products, Excise Rate, Cheques and the stock / order forms.

## Report filters (read-only)

`tests/report-filters.spec.ts` with `PageObjects/ReportFilterPage.ts`. On each report it opens the "Filter Option" card, picks a **Duration** in the select2 box the way a user does, presses **Filter**, and checks:
- the chosen Duration is sent (`month=` in the address) and is still selected after the page reloads,
- "Today" sends today's date (Nepal time) as both start and end; "This Fiscal Year" sends a range that includes today,
- no server error is shown, and the filtered page loads within 30 seconds (soft check).

Only light reports are used: User Leaves, Approval List (Today and This Fiscal Year) and EOD Report (Today). "This Fiscal Year" on EOD Report and Competitor Report took more than 45 seconds, and while heavier reports were being probed UAT returned **502 Bad Gateway** once and logged everyone out (bug 15). Heavy reports are left out on purpose.

Result: **10 PASS** (5 in Chrome, 5 in Edge).

## Export / download (read-only)

`tests/exports.spec.ts` with `PageObjects/ExportPage.ts`. On Bank Names, User Leaves and EOD Report it opens the **Export** menu and downloads **Csv, Excel and Pdf**. Each file is saved in the test's own output folder, checked, and **deleted straight away**:
- the file name has the right extension and the file is not empty,
- Excel starts with `PK` (an .xlsx is a zip file) and PDF starts with `%PDF`,
- the CSV's first line holds the table's column names.

These exports are built in the browser from the table, so they add no load on the server. Server-side exports (e.g. "Excel Download" on stock reports) were not run, because they build large files on the shared UAT server.

Result: **18 PASS** (9 in Chrome, 9 in Edge).

## Usability (read-only)

`tests/usability.spec.ts` with `PageObjects/UsabilityPage.ts`, on 12 light pages from every area (Dashboard, Bank Names, FAQs, Company Branches, User Leaves, Approval List, EOD Report, Give Away, Outlet Groups, Distributor Names, Excise Rate, Profile):
- no browser console errors or script errors,
- no request answered with HTTP 400 or higher,
- no broken images,
- the page loads within 10 seconds (load time is added to the report),
- at phone size (375 px wide) the page does not scroll sideways and the mobile menu button shows.

Result in Chrome and in Edge (same in both): **22 PASS, 2 FAIL**. No console errors, failed requests or broken images were found; every page loaded in under 9 seconds. The 2 failures are bug 14 (Distributor Names and Approval List are wider than a phone screen).

## Bugs found

| # | Module / page | Bug | Steps | Expected | Actual | Severity |
|---|---|---|---|---|---|---|
| 1 | HR & Admin > Virtual Library > Book Category, Books | Both pages crash once any category has a parent | Add a category with Parent Category = Self Help, then open Book Category or Books | Pages list the categories | HTTP 500: `Call to undefined relationship [files] on model [App\Models\VirtualLibraryCategory]` (`VirtualLibraryCategoryController.php:28`). Test category **"QA-AUTO Probe Books"** (sent as `category_name` + `parent_id=1` Self Help; the app saved it as **level 1** instead of 0) still exists. **Fixed by the developer on 2026-12-11**: both pages open again (checked in Chrome and Edge) and the probe category is gone. | High |
| 2 | Field Sales > Setup > Give Away | Empty submit crashes | Add New, then Submit with no title | "The title field is required." | HTTP 500 page showing `"The title field is required." // app/Http/Controllers/GiveAwayController.php:59`. Debug output is visible, so debug mode is on. | High |
| 3 | HR & Admin > Setup > Department Names | Edit form is empty and has the wrong title | Click Edit on any department | Form shows the department name and parent | Title says "Edit Company Name" and the fields are empty. The edit script was copied from Company Names. In a probe run, saving the edit added a new record instead of updating the original. | High |
| 4 | Collection Management, Store Management, Factory | 8 menu items have no link | Click e.g. Collection Management > Cash | Page opens | Nothing happens (`href=""`) | Medium |
| 6 | HR & Admin > Setup > Web Users | Search by full name finds nothing | Type the Full Name shown in the list ("super admin") in Search and press Enter | That user is listed | No rows. Searching one word ("admin") works, so the search probably checks first and last name separately. | Low |
| 7 | General Settings, Distributor, Travel Category | Pages open for a user without permission | Log in as a user whose role only has dashboard + Bank Names; open `/admin/general-setting`, `/distributor`, `/travel-category` | 403 page, like `/cheques` or `/define/users` | All three open (HTTP 200) and show their data. General Settings is the most serious: it holds system settings. | High |
| 8 | Sidebar (all users with limited roles) | Sidebar shows pages the user cannot open | Same user: look at the sidebar and click its links | Only permitted modules and pages are shown | "Approval" is shown without any approval permission. These links return 403: `/seo/visit/summary`, `/define/shop/name`, `/set/all/area/routes`, `/define/roles`, `/define/users` | Medium |
| 9 | Login page | "Forgot Password?" does nothing | Click "Forgot Password?" | Password reset page | The link points to `/`, which goes back to the login page | Low |
| 10 | Profile | Password change success shown as a warning; unused template sections | Change the password on Profile | A "Success!" message | Message says "Warning! password updated successfully". The page also shows a "Your email is not confirmed" banner and template sections (Bio, Twitter, Facebook, ...) whose forms go nowhere (`action="#"`) | Low |
| 11 | Field Sales > Setup > Dynamic Messages | No messages at all | Submit Add New empty; then add or edit a message | "required" message for the empty form; "Success!" after saving | Empty form: the page reloads with no message (nothing is saved). Add / edit: the record is saved, but no message is shown | Low |
| 12 | Field Sales > Setup > Outlet Groups | Edit adds a new record instead of changing the old one | Click Edit on a group, change the name, Submit | The group is renamed | A second group with the new name is added and the old one stays. Same problem as the Department edit (bug 3) | High |
| 13 | HR & Admin > Setup > Organization Grades | Delete does not work | Click Delete on a grade, then "Yes, delete it!" | Grade is deleted | "Oops... Something went wrong!". The page posts to `/grade/modify`, which returns HTTP 405; the working address is `/organization/grade/modify`. Its success text also says "Department deleted successfully." (copied from Departments) | Medium |
| 14 | Distributor Names, Approval List (phone size) | Page is wider than a phone screen | Open the page 375 px wide | Page fits; only the table scrolls | The whole page scrolls sideways (531 px too wide on Distributor Names, 78 px on Approval List); buttons are squeezed | Low |
| 15 | Reports (EOD, Competitor, stock reports) | Large reports are very slow and can bring UAT down | Filter EOD Report or Competitor Report by "This Fiscal Year"; open Latest Stock Report page by page | Answer within a few seconds | More than 45 seconds per request. On 2026-12-10 UAT answered 502 Bad Gateway twice: once while reports were being probed (all users were logged out) and once during an ordinary Travel Category save, which passed when repeated a minute later | Medium |
| 16 | HR & Admin > Virtual Library > Book Category | Wrong texts in the Add popup | Open Book Category, click Add New | Popup titled for Book Category | Title says "Add LMS" and Parent Category shows "Select video category"; Parent Category is marked * but can be left empty | Low |
| 5 | Field Sales > Setup > Give Away | No message after saving | Add or edit a Give Away item and submit | "Success!" message, as on other setup lists | The record is saved, but no message is shown | Low |

## Not tested yet

- The other ~50 pop-up forms found by the page inventory, mostly forms that touch real business data or have many linked fields: Sales Person, Staffs, Outlet Names, Web Users, Expense Type (no delete, only Mark Inactive), and more.
- Search and page tests on the remaining list pages. Column sorting is turned off app-wide, so it cannot be tested.
- Filters other than Duration (company, province, ASM / SE-SO) and filters on heavy reports (bug 15).
- Server-side exports on large reports (they build big files on the shared UAT server).
- Tabs, pop-up close and cancel behaviour.
- Forgot password (link is broken, bug 9) and session timeout.
- Workflows: approvals and order verification (out of the agreed scope).

## Results report

Every run writes **`test-results/test-results-report.xlsx`** with the other results. It has these sheets:

| Sheet | Contents |
|---|---|
| Summary | PASS / FAIL / BLOCKED / NOT TESTED counts |
| Test Results | One row per test: browser, module, page, scenario, expected, actual, status, screenshot, trace |
| Bug List | Failed tests, with error details |

Tests skipped with a `blocked` annotation (for example Organization Grades create/edit/delete, bug 13) are reported as **BLOCKED**.
