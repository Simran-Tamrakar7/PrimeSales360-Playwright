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

## Application audit (22 to 24 December 2026)

Every page of the menu (111; 8 more menu items have no link) is listed in `utils/appPages.ts`, and a test compares that list with the live menu. Three read-only specs go through the list:

| Spec | What it checks on each page |
|---|---|
| `app-audit.spec.ts` | Opens, script errors, search, page size, paging, every filter alone and two together, dates, refresh, Clear, return |
| `app-forms.spec.ts` | Every form: fields, empty submit, valid submit (the request is stopped and compared with what was typed), Reset, Close, Edit, the question before Delete |
| `app-downloads.spec.ts` | Print, CSV, Excel, PDF, Copy and server exports compared with the list; columns, rows, cut-off text |

**Result: 4,027 checks: 2,657 PASS, 222 FAIL, 1,148 BLOCKED** (one FAIL line may stand for many employees in the attendance report). The figures include the outlet and attendance tests. BLOCKED means: no column to compare with, an empty list, a save on a real record, or a page left out to protect UAT.

Filters were tested on 109 of 111 pages (not on Combined Report and Sales Visit Analytics; only by hand on Distributor Order Report), forms and downloads on all 111. SESO Areas: the submit check could not finish.

**Why the runs are so careful:** UAT stopped answering four times (bug 29). So use one worker. On pages that need more than 2 seconds to open the test tries only Today and Yesterday (even Last 7 Days was too much for Sales Visit Analytics), skips "load all" ticks and exports without a period, and when UAT stops answering it writes a file `UAT_DOWN` and skips the rest. With these rules the remaining report pages were tested on 23 and 24 December. UAT held until the last two pages; then it went down once more, while a report run and a second test run were working at the same time. So one-day periods are safer but not safe: never start a second run beside a report run. An expired session now stops a page with an error: the login form has no filters or downloads, so it used to look like a pass.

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
| 15 | Reports (EOD, Competitor, stock reports) | Large reports are very slow and can bring UAT down | Filter EOD Report or Competitor Report by "This Fiscal Year"; open Latest Stock Report page by page; Combined Report for one day; Graph & Map > Attendance by PRADESH 1; Stock Report by SE / SO | Answer within a few seconds | More than 45 seconds per request; no answer within 90 seconds for the last three. On 2026-12-10 UAT answered 502 Bad Gateway twice: once while reports were being probed (all users were logged out) and once during an ordinary Travel Category save, which passed when repeated a minute later | Medium |
| 16 | HR & Admin > Virtual Library > Book Category | Wrong texts in the Add popup | Open Book Category, click Add New | Popup titled for Book Category | Title says "Add LMS" and Parent Category shows "Select video category"; Parent Category is marked * but can be left empty | Low |
| 5 | Field Sales > Setup > Give Away | No message after saving | Add or edit a Give Away item and submit | "Success!" message, as on other setup lists | The record is saved, but no message is shown | Low |
| 17 | Field Sales > Setup > New Outlets | Edit form shows the wrong district and municipality | Filter by Bagmati, click Edit on the first outlet, compare District with the saved record | The saved district and municipality | The first ones in the list. The page script sets only the province. Confirmed with a QA-AUTO outlet: changing only the owner also saved another district and municipality | High |
| 18 | Merge Outlet | Merge starts with no confirmation, even with nothing selected | Click "Merge Selected Duplicates" | A warning, or "Are you sure?" | The merge request is sent at once (the test stops it) | High |
| 19 | New Outlets | Merge and Verify confirmations are hidden behind the side panel | Analyze & Merge, pick an outlet, "Merge into Existing Outlet" | The question can be read and clicked | The panel (z-index 9999) covers the popup (1060) | High |
| 20 | New Outlets | Private staff data in the page source | View source, look at `data-values` on Edit | Outlet data only | Also the sales person's email, phone, PAN, device ID and leave balance | High |
| 21 | Merge Outlet | Letters in Outlet IDs give a database error | Enter `abc`, Apply Filter | A message or no result | HTTP 500 showing the SQL Server error text and host | High |
| 22 | Merge Outlet, New Outlets | Pradesh filter does nothing | Choose PRADESH 1, Apply Filter | Only that Pradesh | The same list as without the filter | Medium |
| 23 | Merge Outlet | Count is wrong, and some groups hold one outlet | Merge for: Surveyor | Count equals the outlets listed, at least 2 | Count says 2 while 1 or 4 are listed | Medium |
| 24 | Merge Outlet | Smaller problems | Open the page and its modes | - | Two "Merge for" options share one value; Outlet Name mode has no merge button although the text mentions it; an unknown ID shows an empty group | Low |
| 25 | New Outlets | Smaller problems | Open the page; click an outlet name | - | The browser tab has no title; the details popup raises a script error (`_DT_CellIndex`) when a table is empty | Low |
| 26 | New Outlets | Invalid values are saved | Add an outlet with contact `abc12`, ward `-5`, PAN `1` | An error for each value | "Success! Shop name added" and the values are stored (QA-AUTO outlet, deleted afterwards) | Medium |
| 27 | New Outlets | Misleading error for an empty contact | Add an outlet without a contact number (not marked *) | Saved, or "contact is required" | "The contactnumber has already been taken." | Low |
| 28 | New Outlets | Excel upload fails with the app's own sample file | Download Sample File, change the outlet's name, address, contact and owner, upload it | The outlet is added | HTTP 500 `Undefined array key "outlet_category"`: the sample file has no such column. Nothing is saved | High |
| 29 | Reports (Sales Visit Analytics, Availability Report, Approval List) | One report filter seems able to stop UAT for everyone (makes bug 15 more serious) | Sales Visit Analytics, Duration = Last 7 Days, Filter | The report | No answer within 90 s, then the login page stopped answering for about 30 minutes (23 Dec 09:22, no other test running). Same after Availability Report > This Month (22 Dec 16:34) and Approval List (22 Dec 15:35), while other tests ran. A fourth time on 24 Dec about 10:44: HTTP 502 on every page for about 3 minutes, after one-day downloads of the competitor and availability reports and while Combined Report was opening, with attendance tests running beside it. Cause on the server not known | Critical |
| 30 | Leave Balance, Approval List, Finance, Settled and Modify | Two companies or two branches at once give an error | Choose two values in Company Name or Branch Name, Filter | Rows of both | Leave Balance: `Nested arrays may not be passed to whereIn method.`; the approval pages: Internal Server Error | High |
| 31 | TADA Summary, CM DCM Tada Report, Visit Report, Graph & Map > Attendance | Years 2080 and 2081 crash | Choose the year, Filter | The report or an empty list | HTTP 500; TADA Summary shows debug output with the file name and line of the code | High |
| 32 | Department Names | Edit does not show the saved name | Edit the first department | The name is filled in | The name box is empty, so saving needs the name typed again | Medium |
| 33 | Department Names | Search does nothing | Search `zzqqxx` | An empty list | All 52 departments | Medium |
| 34 | Distributor, Depot, Factory and Outlet Names, LC Report, All Tickets, CM DCM Tada Report, No Daily Sales | State filter does nothing (also ASM on No Daily Sales, Surveyor on All Tickets, Select User on Visit Report) | Choose each PRADESH, Filter | A different list for each | The same list for all 6 choices | Medium |
| 35 | Approval List, Finance, Settled and Modify, Leave Balance | Settlement Status goes back to "All"; on Approval Modify it also does nothing | Choose any status, Filter | Only that status, still selected | The same 6 rows for all 8 choices | Medium |
| 36 | Approval Modify | Sub Type does not filter | Sub Type = Sick Leave, Filter | Only Sick Leave | 6 rows, 5 of another type | Medium |
| 37 | Many lists (approvals, cheques, outlets, tickets, factory, leave) | Date From after Date To is accepted | Enter 2083-08-07 to 2083-08-01, Filter | A message or an empty list | Records are shown, without a message | Low |
| 38 | All Tickets, Staffs, TADA, Factory Excise, Requested Books and others | Chosen filter value is not shown after filtering | Choose a value, Filter | The value stays selected | The box shows the default again, although the value was sent | Low |
| 39 | Fiscal Year on 20 report pages (field sales, distributor, stock, TADA); TADA Monthly Report, User Overtime, Staffs, All Shop Map | Empty dropdowns | Open Fiscal Year, Surveyor, Company Name, Position, Service Type or Sub Sub Category | Choices | No choices | Low |
| 40 | Staffs, Store, Add Stock, User Overtime, SE SO Visit/Area, Visit Report Summary, the five order verification pages | Script errors | Open the page with the browser console | None | `$ is not defined`, `jQuery is not defined`, `_DT_CellIndex`, `Cannot read properties of null (reading 'append')` | Low |
| 41 | General Settings | Excel export destroys ID lists | Export > Excel, look at `user-exclude` | The list of IDs | One rounded number, because Excel reads `11069,165,...` as a number | Medium |
| 42 | User Leaves, Leave Balance, Certificate Request, Factory Excise, Cheques, Books, Staff KYA Report | PDF export is cut off on the right (Print too on Leave Balance, Certificate Request, Factory Excise) | Export > Pdf | Every column | The last columns are outside the page | Medium |
| 43 | Detailed Attendance > Employee Detail | Login / Logout chart puts dots on the wrong date | Kartik 2083, an employee with a day without logout | Each dot above its date | Dots are placed by their order, so later ones move left (99 of 359 employees); the page shows the same | High |
| 44 | Detailed Attendance > Employee Summary > Print | Columns are cut off | Print in Chrome, A4 | 21 columns | Total Hours, Overtime, Early-Outs, In / Out Area, Data Flags, Profile and part of the title are missing for all 359 employees | High |
| 45 | Detailed Attendance > Employee Summary > PDF | Three rows are split over two pages | Kartik 2083, all companies | Whole rows | Three employees (pages 4/5, 5/6 and 6/7) are split | Low |
| 46 | Detailed Attendance > Employee Detail | Login / Logout chart leaves out times before 6 AM | Kartik 2083, an employee with a logout after midnight | A dot for every login and logout | The axis starts at 6 AM, so earlier times (e.g. 12:30 AM, 2:33 AM) have no dot; 5 of 359 employees, also on the page | Medium |
| 47 | Depot orders and the four order verification pages (DCM, Account, Dispatch, ASM) | Searching an unknown Order ID crashes | Order ID = `zzqqxx`, Filter | An empty list | HTTP 500, database error (`QueryException`) | High |
| 48 | SESO Activities Map | State and Surveyor filters crash | Choose any PRADESH, Filter | The activities of that Pradesh | HTTP 500 `Undefined variable $salesP` (`FieldVisitController.php:1633`) | High |
| 49 | Distributor Order Report | Filter opens another page and forgets the distributor | Choose a distributor and a period, Filter | That distributor's orders | The outlet Order Report opens (`/distributor/order/report`), with no distributor field and an empty "From - To" | Medium |
| 50 | Give Away, Placement, Staffs, Distributor Daily Sales, Complementary Liquor, Distributor order report by product | Empty result without a message | Filter so that nothing is found | "No data" | An empty table | Low |
| 51 | Detailed Attendance > Employee Summary | A future month counts days still to come as absent | Choose a month that has not started | 0 absent days | All 359 employees are absent | Medium |
| 52 | Detailed Attendance > Employee Summary | Avg Login and Avg Logout are sorted wrongly | Click the heading | In order of time | The order breaks (e.g. row 125 ascending) | Medium |
| 53 | Detailed Attendance | Smaller problems | Let the summary request fail; open a month link without `total_days`; change the radius filter quickly | A message; the whole month; the last choice | No message; only part of the month; an earlier choice stays | Low |

## Not tested yet

- New Outlets: submitting a completely empty form (BLOCKED: if it were accepted, the outlet would have no QA-AUTO name to delete it by).
- Saving in the pop-up forms outside the setup lists. The forms themselves are checked by `app-forms.spec.ts` (open, empty and valid submit, Reset, Close, Edit, Delete question) with every save stopped in the browser: Sales Person, Staffs, Outlet Names, Web Users, Expense Type (no delete, only Mark Inactive), and more.
- Search and page tests on the remaining list pages. Column sorting is turned off app-wide, so it cannot be tested.
- Filters of Combined Report: no answer within 90 seconds for one day, and the second try met the outage of 24 December.
- Periods longer than one day on slow reports, fiscal years, exports without a period, and all filters of Sales Visit Analytics: they can stop UAT (bug 29). They are BLOCKED in the audit report until the server problem is solved.
- Server-side exports on large reports (they build big files on the shared UAT server).
- Tabs.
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
