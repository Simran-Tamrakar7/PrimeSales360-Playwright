# End-to-End Testing: Scope, Rules and Progress

This file records what the end-to-end suite tests, the safety rules agreed for the UAT environment, the bugs found, and what is still untested. Update it whenever tests are added.

## Safety rules (agreed 2026-12-10)

| Area | Decision |
|---|---|
| Writing data | **Setup / master lists only.** No orders, stock, cheques, excise, TADA or approvals. |
| Test records | Named `QA-AUTO <list> <timestamp>`. Each run deletes its own records, and a clean-up step removes anything a failed test left behind. |
| Approve / reject | Only on records the tests create. Approvals only exist for orders, TADA and stock, which are out of scope, so approvals are **NOT TESTED**. |
| Permissions | Tests may create a QA-AUTO user with a limited role, use it, then delete it. *(not built yet)* |
| Password change | Only on that QA-AUTO user, never on superadmin. *(not built yet)* |
| Server load | `workers: 2` in `playwright.config.ts`, and the keyword search reads one page at a time. The UAT server returned **502 Bad Gateway** when several jobs ran in parallel. |
| Virtual Library | **Skipped on request.** See bug 1. |

## Add / edit / delete tests (setup lists)

Defined once in `utils/commonFunctions.ts` (`setupListCrudTests`). Each list's settings are in its module Page Object (`HrAdminPage.setupLists`, `FieldSalesPage.setupLists`). The expected messages are the ones actually seen in the app.

For each list:

1. **Empty form shows required field messages.** Submits the Add New form empty. The server must not return an error (500), and every required-field message must appear. Nothing is saved.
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

| Module | List | Empty form | Create | Edit | Delete |
|---|---|---|---|---|---|
| HR & Admin | Bank Names | PASS | PASS | PASS | PASS |
| HR & Admin | Travel Expense Category | PASS | PASS | PASS | PASS |
| HR & Admin | Travel Category | PASS | PASS | PASS | PASS |
| HR & Admin | Department Names | PASS | PASS | **FAIL** (bug 3) | PASS |
| Field Sales | Give Away | **FAIL** (bug 2) | **FAIL** (bug 5: saved, but no message) | **FAIL** (bug 5: saved, but no message) | PASS |
| HR & Admin | Book Category | BLOCKED (bug 1) | | | |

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

## Bugs found

| # | Module / page | Bug | Steps | Expected | Actual | Severity |
|---|---|---|---|---|---|---|
| 1 | HR & Admin > Virtual Library > Book Category, Books | Both pages crash once any category has a parent | Add a category with Parent Category = Self Help, then open Book Category or Books | Pages list the categories | HTTP 500: `Call to undefined relationship [files] on model [App\Models\VirtualLibraryCategory]` (`VirtualLibraryCategoryController.php:28`). Test category **"QA-AUTO Probe Books"** still exists and must be removed by a developer. | High |
| 2 | Field Sales > Setup > Give Away | Empty submit crashes | Add New, then Submit with no title | "The title field is required." | HTTP 500 page showing `"The title field is required." // app/Http/Controllers/GiveAwayController.php:59`. Debug output is visible, so debug mode is on. | High |
| 3 | HR & Admin > Setup > Department Names | Edit form is empty and has the wrong title | Click Edit on any department | Form shows the department name and parent | Title says "Edit Company Name" and the fields are empty. The edit script was copied from Company Names. In a probe run, saving the edit added a new record instead of updating the original. | High |
| 4 | Collection Management, Store Management, Factory | 8 menu items have no link | Click e.g. Collection Management > Cash | Page opens | Nothing happens (`href=""`) | Medium |
| 6 | HR & Admin > Setup > Web Users | Search by full name finds nothing | Type the Full Name shown in the list ("super admin") in Search and press Enter | That user is listed | No rows. Searching one word ("admin") works, so the search probably checks first and last name separately. | Low |
| 5 | Field Sales > Setup > Give Away | No message after saving | Add or edit a Give Away item and submit | "Success!" message, as on other setup lists | The record is saved, but no message is shown | Low |

## Not tested yet

- The other ~60 pop-up forms found by the page inventory: Sales Person, Staffs, Outlet Names, Web Users, User Roles, Company Names / Branches, FAQs (rich-text editor), Expense Type (no delete, only Mark Inactive), Organization Grades (server pagination), and more.
- Search and page tests on the remaining list pages, and report filters (date range, company, province). Column sorting is turned off app-wide, so it cannot be tested.
- Tabs, pop-up close and cancel behaviour, and export / download files.
- Permission tests with a QA-AUTO user, and password change.
- Workflows: approvals and order verification (out of the agreed scope).
- UI checks at mobile size.

## Results report

Every run writes **`test-results-report.xlsx`** next to the HTML report. It has these sheets:

| Sheet | Contents |
|---|---|
| Summary | PASS / FAIL / BLOCKED / NOT TESTED counts |
| Test Results | One row per test: browser, module, page, scenario, expected, actual, status, screenshot, trace |
| Bug List | Failed tests, with error details |

Tests skipped with a `blocked` annotation (for example Virtual Library) are reported as **BLOCKED**.
