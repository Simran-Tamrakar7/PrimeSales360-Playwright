# PRimeSales360 – Playwright Automation

UI and functional test automation for the PrimeSales360 CRM (UAT: https://uat-crm.prime.com.np/), written in TypeScript with Playwright and the Page Object Model.

## What is covered

- **Login**: page fields, valid login, wrong credentials, empty fields, redirect when logged out.
- **Dashboard**: welcome message, sidebar, all widgets, logout.
- **Every sidebar module**: each menu page opens by URL with the correct breadcrumb and no server error, and the sidebar menu navigation works.
- Menu items with no URL are reported as failing tests (Collection Management, parts of Store Management and Factory).
- **Add / edit / delete** on setup lists (12 lists: Bank Names, Travel Expense Category, Travel Category, Department Names, Organization Grades, Company Names, Company Branches, FAQs, Book Category, Give Away, Dynamic Messages, Outlet Category Groups), plus pop-up Close (x) and Reset checks: empty-form validation, create, edit + reload, delete with confirmation. Test records are named `QA-AUTO ...` and always cleaned up.
- **Search, page size and pagination** on 10 list pages (read-only): search, no-match search, Show entries, Next / Previous, server-side search and `?page=2` links. Column sorting is turned off in the app, so it is reported as NOT TESTED.
- **Report filters** (read-only): Duration filter (Today, This Fiscal Year) on light reports sends the right dates and keeps the choice.
- **Exports** (read-only): Csv, Excel and Pdf downloads are real, non-empty files with the table's columns; each file is deleted after the check.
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

Copy `.env.example` to `.env` and fill in the credentials:

```
PLAYWRIGHT_BASE_URL=https://uat-crm.prime.com.np/
APP_USERNAME=your_username
APP_PASSWORD="your_password"
```

Keep the password in quotes if it contains `#`. `.env` is git-ignored, so never commit it.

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
  UsabilityPage.ts            Console errors, broken images, load time, phone layout
  KeywordSearchPage.ts        Reads page text and finds exact / similar keyword matches
  <Module>Page.ts             One file per sidebar module with its pages
tests/
  auth.setup.ts               Logs in once and saves the session
  login.spec.ts               Login tests
  dashboard.spec.ts           Dashboard tests
  <module>.spec.ts            One spec per module Page Object
  permissions.spec.ts         Limited QA-AUTO user: menu, 403 pages, password change
  report-filters.spec.ts      Duration filter on light reports
  exports.spec.ts             Export downloads, checked then deleted
  usability.spec.ts           Console, images, load time, phone size
  keyword-search.spec.ts      Website-wide keyword search (own project, ~1 hour, capped)
utils/
  testData.ts                 Credentials (from .env) and expected messages
  commonFunctions.ts          Shared page checks, add/edit/delete tests, keyword Excel writer
  excelReporter.ts            Writes test-results-report.xlsx (PASS/FAIL/BLOCKED/NOT TESTED + bug list)
  Keyword.ts                  Keywords for the keyword search (edit here only)
docs/
  KEYWORD_SEARCH.md           How the keyword search works and how to read its report
  E2E_TESTING.md              E2E scope, UAT safety rules, bugs found, untested areas
playwright.config.ts          Chrome + Edge, headed, screenshots and traces always on
```

## How login works

`tests/auth.setup.ts` logs in once with `LoginPage` and saves the session to `playwright/.auth/user.json`. The Chrome and Edge projects reuse that session, so protected tests start already logged in. Tests that must start logged out use `test.use(loggedOut)`.

## Running tests

```bash
npx playwright test                         # all tests, Chrome + Edge
npx playwright test --headed                # headed (already the default)
npx playwright test --ui                    # UI mode
npx playwright test tests/login.spec.ts     # one file
npx playwright test --project=chromium      # Chrome only
npx playwright test --project=edge          # Edge only
npx playwright show-report                  # open HTML report
npx playwright test --project=keyword-search   # keyword search (not part of the normal run)
```

Run against another environment:

```bash
PLAYWRIGHT_BASE_URL=https://other-host/ npx playwright test
```

## Reports, screenshots and traces

Every test, passed or failed, gets a screenshot and a trace. Both are attached to the HTML report (`npx playwright show-report`). Open a trace with `npx playwright show-trace <path-to-trace.zip>`.

Each run also writes `test-results-report.xlsx` (summary, all results, bug list). Runs use 2 workers to keep load on the UAT server low.

## Adding a new module

1. Create `PageObjects/NewModulePage.ts` extending `BasePage`. Set `moduleName` (the sidebar text) and `subPages` (menu path, URL, breadcrumb title).
2. Create `tests/new-module.spec.ts`. Import the Page Object and loop over `subPages` with `verifyPageOpens`, the same way the other module specs do.
3. Put locators and actions in the Page Object, and assertions in the spec.
