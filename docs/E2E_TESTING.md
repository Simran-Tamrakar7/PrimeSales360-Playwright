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

## Bugs found

| # | Module / page | Bug | Steps | Expected | Actual | Severity |
|---|---|---|---|---|---|---|
| 1 | HR & Admin > Virtual Library > Book Category, Books | Both pages crash once any category has a parent | Add a category with Parent Category = Self Help, then open Book Category or Books | Pages list the categories | HTTP 500: `Call to undefined relationship [files] on model [App\Models\VirtualLibraryCategory]` (`VirtualLibraryCategoryController.php:28`). Test category **"QA-AUTO Probe Books"** still exists and must be removed by a developer. | High |
| 2 | Field Sales > Setup > Give Away | Empty submit crashes | Add New, then Submit with no title | "The title field is required." | HTTP 500 page showing `"The title field is required." // app/Http/Controllers/GiveAwayController.php:59`. Debug output is visible, so debug mode is on. | High |
| 3 | HR & Admin > Setup > Department Names | Edit form is empty and has the wrong title | Click Edit on any department | Form shows the department name and parent | Title says "Edit Company Name" and the fields are empty. The edit script was copied from Company Names. In a probe run, saving the edit added a new record instead of updating the original. | High |
| 4 | Collection Management, Store Management, Factory | 8 menu items have no link | Click e.g. Collection Management > Cash | Page opens | Nothing happens (`href=""`) | Medium |
| 5 | Field Sales > Setup > Give Away | No message after saving | Add or edit a Give Away item and submit | "Success!" message, as on other setup lists | The record is saved, but no message is shown | Low |

## Not tested yet

- The other ~60 pop-up forms found by the page inventory: Sales Person, Staffs, Outlet Names, Web Users, User Roles, Company Names / Branches, FAQs (rich-text editor), Expense Type (no delete, only Mark Inactive), Organization Grades (server pagination), and more.
- Search, filters, sorting, page size and pagination tests on list pages.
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
