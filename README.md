# PRimeSales360 – Playwright Automation

UI and functional test automation for the PrimeSales360 CRM (UAT: https://uat-crm.prime.com.np/), written in TypeScript with Playwright and the Page Object Model.

New on this project? Start with [docs/HANDOVER.md](docs/HANDOVER.md).

## What is covered

- **Login**: two files. `login.spec.ts` checks every login case (page fields, valid login, wrong credentials, empty fields, redirect when logged out). `quick-login.spec.ts` only logs in with the `.env` credentials, for a fast check that login works.
- **Dashboard**: welcome message, sidebar, all widgets, logout.
- **Every sidebar module**: each menu page opens by URL with the correct breadcrumb and no server error, and the sidebar menu navigation works.
- Menu items with no URL are reported as failing tests (Collection Management, parts of Store Management and Factory).
- **Add / edit / delete** on setup lists (12 lists: Bank Names, Travel Expense Category, Travel Category, Department Names, Organization Grades, Company Names, Company Branches, FAQs, Book Category, Give Away, Dynamic Messages, Outlet Category Groups), plus pop-up Close (x) and Reset checks: empty-form validation, create, edit + reload, delete with confirmation. Test records are named `QA-AUTO ...` and always cleaned up.
- **Search, page size and pagination** on 10 list pages (read-only): search, no-match search, Show entries, Next / Previous, server-side search and `?page=2` links. Column sorting is turned off in the app, so it is reported as NOT TESTED.
- **Report filters** (read-only): Duration filter (Today, This Fiscal Year) on light reports sends the right dates and keeps the choice.
- **Exports** (read-only): Csv, Excel and Pdf downloads are real, non-empty files with the table's columns; each file is deleted after the check.
- **Detailed Attendance** (read-only): filters, sorting, employee detail, downloads and edge cases (`detailed_attendance.spec.ts`).
- **Attendance downloads** (read-only): Summary PDF and Print, Detail Image and PDF. Each value on screen must be readable in the file (`attendance_downloads.spec.ts`, see [Attendance downloads](#attendance-downloads)).
- **Merge Outlets and New Outlets** (headless): menu search, filters, pages, forms, similar-outlet panel, confirmations, and create / edit / verify / delete / merge / Excel upload (`outlets.spec.ts`). Both pages hold real outlets and a merge has no undo, so every save is stopped in the browser unless it touches only `QA-AUTO` outlets the test created itself. Those are deleted after each test.
- **Usability** (read-only): console errors, failed requests, broken images, load time and phone-size layout on 12 pages.
- **Permissions**: a temporary QA-AUTO role and user check the sidebar, allowed and blocked pages (403) and password change, then are deleted. Runs in Chrome only.
- Scope, safety rules, bugs found and what is not tested yet: [docs/E2E_TESTING.md](docs/E2E_TESTING.md).
- **Keyword search** (separate run): finds every exact and similar occurrence of a company name across all pages, tables, pagination, dropdowns and modals, and saves one Excel report. See [docs/KEYWORD_SEARCH.md](docs/KEYWORD_SEARCH.md).

## Installation

```bash
npm install
npx playwright install chromium
```

Microsoft Edge must be installed on the machine to run the `edge` project.

## Environment variables

Create a `.env` file in the project folder with the credentials (it is git-ignored, so it is never pushed):

```
PLAYWRIGHT_BASE_URL=https://uat-crm.prime.com.np/
APP_USERNAME=your_username
APP_PASSWORD="your_password"
```

Keep the password in double quotes. Without them, a `#` in the password and everything after it is dropped, and login fails with "These credentials do not match our records." (happened on 2026-12-14).

## Folder structure

```
fixtures/testFixtures.ts      Custom fixtures (loginPage, dashboardPage, loggedOut)
PageObjects/
  BasePage.ts                 Shared locators/actions: open page, sidebar menu, breadcrumb
  LoginPage.ts                Login locators and actions
  DashboardPage.ts            Dashboard widgets, logout, list of all menu links
  UserAccessPage.ts           User Roles, Web Users, Profile password (permission tests)
  ReportFilterPage.ts         Duration filter on report pages
  ExportPage.ts               Table Export menu (Csv / Excel / Pdf)
  detailed_attendance.ts      Detailed Attendance Reports: both tabs, downloads, PDF / picture reading
  MergeOutletsPage.ts         Merge Duplicate Outlets: filters, groups, merge button
  NewOutletsPage.ts           New Outlet Verification: list, form, similar-outlet panel
  AppAuditPage.ts             Lists, filters and tables of any page (application audit)
  UsabilityPage.ts            Console errors, broken images, load time, phone layout
  KeywordSearchPage.ts        Reads page text and finds exact / similar keyword matches
  <Module>Page.ts             One file per sidebar module with its pages
tests/
  auth.setup.ts               Logs in once and saves the session
  login.spec.ts               Login tests (every scenario)
  quick-login.spec.ts         Just logs in with the .env credentials
  dashboard.spec.ts           Dashboard tests
  <module>.spec.ts            One spec per module Page Object
  permissions.spec.ts         Limited QA-AUTO user: menu, 403 pages, password change
  report-filters.spec.ts      Duration filter on light reports
  exports.spec.ts             Export downloads, checked then deleted
  detailed_attendance.spec.ts Detailed Attendance page
  attendance_downloads.spec.ts Attendance PDF / Print / Image content (settings at the top of the file)
  app-audit.spec.ts           Every menu page: opens, lists, every filter (read-only)
  app-forms.spec.ts           Every form: validation, values sent, Edit, Delete question (saves are stopped)
  app-downloads.spec.ts       Every export and print, compared with the list
  outlets.spec.ts             Merge Outlets and New Outlets (saves only QA-AUTO outlets)
  usability.spec.ts           Console, images, load time, phone size
  keyword-search.spec.ts      Website-wide keyword search (own project, ~1 hour, capped)
utils/
  testData.ts                 Credentials (from .env) and expected messages
  commonFunctions.ts          Shared page checks, add/edit/delete tests, keyword Excel writer
  excelReporter.ts            Writes test-results/test-results-report.xlsx (PASS/FAIL/BLOCKED/NOT TESTED + bug list)
  appPages.ts                 The 111 pages of the menu
  auditResults.ts             Shared by the three audit specs: result records, output folder, stop when UAT is down
  auditReport.mjs             Turns the audit results into REPORT.md and coverage.xlsx
  Keyword.ts                  Keywords for the keyword search (edit here only)
docs/
  KEYWORD_SEARCH.md           How the keyword search works and how to read its report
  E2E_TESTING.md              E2E scope, UAT safety rules, bugs found, untested areas
  AI_USAGE.md                 Efficient Claude Code / ChatGPT QA workflow
  QA_TASK_STANDARD.md         The standard every new QA task follows
  HANDOVER.md                 Start here when you take over: current state, next steps, rules
Task Tests/                   Tests for single tasks (same repository, same config; see "Task tests")
  tests/                      One file per task:
    HLD-8384-012.spec.ts      PHP 8.5 / Laravel 12 regression (read-only)
    HLD-8384-232.spec.ts      TADA Dashboard: DA eligible days next to present days (read-only)
  PageObjects/ fixtures/ utils/  Code only one task needs; shared code stays in the root folders
  README.md                   List of all tasks, their status and reports
  <TASK-ID_Task_Title>/       New tasks: test cases, data, evidence and reports in one folder
  docs/                       Results of the tasks done before the standard: <Task ID>.md
  results/                    Evidence of those tasks (ignored by Git)
results/                      Saved evidence of earlier runs. Git ignores it: it holds staff data and login cookies
playwright.config.ts          Chrome + Edge, headed, screenshots and traces always on
tsconfig.json                 TypeScript settings for `npm run typecheck` and the editor (Playwright runs without it)
```

## How login works

`tests/auth.setup.ts` logs in once with `LoginPage` and saves the session to `playwright/.auth/user.json`. The Chrome and Edge projects reuse that session, so protected tests start already logged in. Tests that must start logged out use `test.use(loggedOut)`.

The `loginPage` fixture also logs in by itself (except in files ending `login.spec.ts`, which must start logged out). It uses `loginIfNeeded()`: if the browser is already logged in, `/login` jumps straight to the dashboard, so it does nothing. Without that check the fixture waited for a login form that never appeared, and tests such as the keyword search and logout failed before they started (fixed 2026-12-14).

## Running tests

```bash
npx playwright test                         # all tests: general (Chrome + Edge), task tests and keyword search
npx playwright test --headed                # headed (already the default)
HEADLESS=1 npx playwright test              # no browser windows (PowerShell: $env:HEADLESS='1'; npx playwright test)
npx playwright test --ui                    # UI mode
npx playwright test tests/login.spec.ts     # one file
npx playwright test tests/quick-login.spec.ts --project=chromium   # quick login check
npx playwright test --project=chromium      # Chrome only
npx playwright test --project=edge          # Edge only
npx playwright show-report                  # open HTML report
npm run typecheck                           # find code errors without opening a browser
npx playwright test --list --reporter=list  # list the tests without running them (keeps the last HTML report)
npx playwright test --project=keyword-search   # keyword search (not part of the normal run)
```

### Attendance downloads

```bash
npx playwright test tests/attendance_downloads.spec.ts --project=chromium
```

Change only `TEST_CONFIG` at the top of the file:

- `true` / `false` switches a report or the filter tests on or off.
- `employeeFilter`, `companyFilter`, `fiscalYearFilter`, `monthFilter`: a `mode` and a `value`, e.g. `{ mode: 'name', value: 'Amir' }`. One mode replaces separate all / selected switches, so two opposite choices cannot both be on. A mode and value that do not fit give one failing test that says what to fix.
- With a fiscal year the page ignores the month, so the test does not combine them.

All 359 employees take one to three hours, depending on how busy the computer is, because the page needs several seconds for each image and PDF. Use `--workers=2` or `3`: four workers ran out of memory (each PDF is about 23 MB). One employee takes about two minutes. The test keeps styles and pictures in memory; otherwise every download would load 40+ files from UAT again.

The test waits until the charts stop moving before it downloads. A download in the first second shows nearly invisible dots, which would be a mistake of the test and not of the report. It also checks that every login and logout dot stands above its own date, because a chart can be complete and still wrong.

An employee that cannot be checked is tried again after a reload and then reported as BLOCKED. A test with only BLOCKED or passing checks ends as *skipped*, never as passed.

Results: `test-results/attendance-downloads/<browser>/REPORT.md` (summary), `checks.xlsx` (one line per employee) and the files. Copy them if you need them: the next run empties `test-results/`.

`pdfjs-dist` and `@napi-rs/canvas` are used to read text positions in PDFs and pixels in pictures. A successful download alone does not show that a column was cut off.

### Application audit

One worker only: ordinary report filters went together with four UAT outages (see bug 29 in `docs/E2E_TESTING.md`), so slow pages are only tested with one-day periods. Do not raise these limits while the server problem is open. Run single pages with `-g`:

```bash
npx playwright test tests/app-audit.spec.ts --project=chromium --workers=1 -g "department/names "
npx playwright test tests/app-forms.spec.ts --project=chromium --workers=1 -g "department/names "
npx playwright test tests/app-downloads.spec.ts --project=chromium --workers=1 -g "department/names "
node utils/auditReport.mjs audit-report test-results
```

Playwright empties its output folder at every start. To keep the results of several runs, give each its own `--output=<folder>` and name all folders in the last command. The report holds staff data: do not commit it.

### Task tests

Tests for one task live in `Task Tests/`, named by Task ID. They use this repository's `package.json`, Playwright config, login session and shared Page Objects; there is no second project or Git repository.

```bash
npx playwright test --project=task-tests                # all task tests (or: npm run test:tasks)
npx playwright test HLD-8384-012 --project=task-tests   # one task
```

To add a task:

1. Create `Task Tests/tests/<Task ID>.spec.ts`. Import shared code with `../../PageObjects/...` and `../../fixtures/testFixtures`.
2. Put code only that task needs in `Task Tests/PageObjects`, `fixtures` or `utils`.
3. Put test cases, test data, evidence and reports in `Task Tests/<TASK-ID_Task_Title>/`, as described in [Task Tests/README.md](Task%20Tests/README.md), and add the task to its table. One folder per task keeps its files together. The full rules are in [docs/QA_TASK_STANDARD.md](docs/QA_TASK_STANDARD.md).
4. Each run empties `Task Tests/results/latest-run/`, so copy the evidence you need into the task's `Evidence/` folder. Git ignores evidence: this repository is public, and evidence can hold staff data and login cookies. To share it, mask personal data first, then add an exception in `.gitignore` (done for `HLD-8384-240`).

Tasks done before this standard keep their result in `Task Tests/docs/` and their evidence in `Task Tests/results/<Task ID>/`.

Task tests run on Edge only, because Playwright's own Chromium returns `spawn EPERM` on restricted Windows machines. `--project=chromium` and `--project=edge` run the general tests only.

### Debugging and evidence

- `screenshot: 'on'`, `video: 'on'`, and `trace: 'on'` are enabled for the normal browser projects.
- Open the HTML report with `npx playwright show-report`.
- Open a trace with `npx playwright show-trace <path-to-trace.zip>`.
- Test output and `test-results/test-results-report.xlsx` are regenerated on each run.
- If bundled Chromium reports `browserType.launch: spawn EPERM`, run the targeted regression with `--project=edge` and record the environment blocker. Do not classify browser-process cleanup failures as application failures without checking the screenshot/trace and test assertion output.

Run against another environment:

```bash
PLAYWRIGHT_BASE_URL=https://other-host/ npx playwright test
```

## Reports, screenshots and traces

Every test, passed or failed, gets a screenshot, a trace and a **video** (`video.webm` in that test's folder under `test-results/`, also playable in the HTML report). The keyword search records one video of its whole run. Both are attached to the HTML report (`npx playwright show-report`). Open a trace with `npx playwright show-trace <path-to-trace.zip>`.

Each run also writes `test-results/test-results-report.xlsx` (summary, all results, bug list), next to the screenshots and traces in `test-results/`. Playwright empties `test-results/` at the start of every run, so copy a report somewhere else to keep it. (The HTML report stays in `playwright-report/`: Playwright does not allow it inside `test-results/`.) Runs use 2 workers to keep load on the UAT server low.

## Adding a new module

1. Create `PageObjects/NewModulePage.ts` extending `BasePage`. Set `moduleName` (the sidebar text) and `subPages` (menu path, URL, breadcrumb title).
2. Create `tests/new-module.spec.ts`. Import the Page Object and loop over `subPages` with `verifyPageOpens`, the same way the other module specs do.
3. Put locators and actions in the Page Object, and assertions in the spec.
