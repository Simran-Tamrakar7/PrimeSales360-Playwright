# Website-Wide Keyword Search

Finds every place a company name or keyword (default: **Highland Distillery Pvt Ltd**) appears in the PrimeSales360 application. It runs two separate searches: an **exact** search and a **similar** search.

The search is **read-only**. It never fills, submits, approves, deletes or exports anything.

## Files

| File | Purpose |
|---|---|
| `utils/Keyword.ts` | The keywords to search. **Edit only this file** to change or add keywords. |
| `PageObjects/KeywordSearchPage.ts` | Reads all text on a page and decides whether each piece is an exact or a similar match. |
| `PageObjects/DashboardPage.ts` | `getMenuLinks()` lists every sidebar menu page (module, submodule, page, URL). |
| `PageObjects/LoginPage.ts` | Login, plus re-login if the session expires during the long run. |
| `tests/keyword-search.spec.ts` | Explores all pages, runs Part 1 (exact) and Part 2 (similar), and saves the report. |
| `utils/commonFunctions.ts` | `saveKeywordReport()` writes the Excel report. |
| `playwright.config.ts` | `keyword-search` project. It runs only this spec, in Chrome. |

## How to run

```bash
npx playwright test --project=keyword-search
```

A run with the default limits takes about an hour (see the timing in the latest report).

**Why there are limits.** A first full run (2026-12-10) tried to read every page of every list. Latest Stock Report has 5,407 pages, Outlet Names about 6,100, and each stock report page took 45 seconds or more. While it ran, the UAT login page slowed from 0.1 s to about 50 s for everyone, so the run was stopped. Reading everything is not possible without overloading UAT.

For a quick trial run, limit the number of pages further:

```powershell
$env:KEYWORD_MAX_PAGINATION_PAGES='3'; $env:KEYWORD_MAX_DETAIL_PAGES='5'; npx playwright test --project=keyword-search
```

| Variable | Default | Meaning |
|---|---|---|
| `KEYWORD_MAX_PAGINATION_PAGES` | `20` | Max `?page=N` pages read per list (`0` = all, not recommended on UAT) |
| `KEYWORD_SLOW_PAGE_MS` | `15000` | Stop paging a list when one page takes longer than this |
| `KEYWORD_MAX_DETAIL_PAGES` | `200` | Max detail / view pages opened (`0` = all) |
| `KEYWORD_PAUSE_MS` | `300` | Pause between pagination pages, in milliseconds |

Anything skipped because of a limit is listed in the report's **Not Checked** sheet.

`npx playwright test` (the normal regression run) does **not** run the keyword search.

## Output: one Excel file

`test-results/keyword-results/keyword-search-report.xlsx` has these sheets (it is kept with the other test results; Playwright empties `test-results/` at the start of every run, so copy the report out to keep it):

| Sheet | Contents |
|---|---|
| Summary | Totals: pages visited, modules inspected, exact matches, similar matches, pages with no match, pages that could not be opened, areas not inspected |
| Part 1 - Exact Matches | Every exact match |
| Part 2 - Similar Matches | Every similar match, with **Why Matched** |
| Pages Visited | Every page read: URL, HTTP status, result (Match found / No match / Not accessible) |
| Not Checked | Menu items with no URL, pages skipped by limits, and known limits of a read-only search |

Each match row records: S.N., search type, keyword, module, submodule, page, actual text found, location (table, dropdown, modal, form field, tab, page content), location detail (dropdown name, modal title, tab name), row / record, whether the text was hidden on the page, why it matched, URL and screenshot.

Screenshots are saved in `test-results/keyword-results/screenshots/`. Text that matched is outlined in red. The report is also attached to the HTML report (`npx playwright show-report`).

The `test-results/` folder is git-ignored.

## What is searched, step by step

1. **Every sidebar menu page.** The list is read from the live sidebar, so new menu items are picked up automatically. Menu items without a URL are reported, not skipped silently.
2. On each page, every piece of text in the page is read, **including hidden parts**:
   - tables;
   - dropdown options;
   - modal windows already in the page;
   - inactive tabs;
   - collapsed sections;
   - labels;
   - values in form fields.
3. **Client-side DataTables.** Rows on the table's other pages are read through the DataTables API.
4. **Long lists with the app's own search box** (Outlet Names, Sales Person, Web Users, Distributor Names, ...). Instead of reading thousands of pages, the search types each word from `searchBoxTerms` in `utils/Keyword.ts` (`Highland`, `Distillery`) into the page's search (`?search=Highland`) and reads the results, including their pages up to the cap. One search covers every record the box searches. Limit: it only covers the fields that search box looks in (for example, Web Users searches names but not every column). The report's **Not Checked** sheet lists each list handled this way.
5. **Long lists without a search box (`?page=2`, `?page=3`, …).** Pages are read **one at a time with a short pause**, up to `KEYWORD_MAX_PAGINATION_PAGES` (20). If one page takes longer than `KEYWORD_SLOW_PAGE_MS` (15 s), paging that list stops. Pages not read are listed in **Not Checked**. (Reading 4 pages at once together with other runs once coincided with a 502 Bad Gateway, so the search is kept gentle.)
6. **Detail / view pages.** Links in the tables are opened only if their URL looks read-only and contains view, show, detail, info, profile, history or edit. A link is never opened if its URL contains delete, approve, reject, status, verify, export, update or any other action word.
7. Every visited URL is remembered, so no page is read twice. The header and sidebar appear on every page, so they are reported only once.

## How matching works

**Part 1 – Exact.** The text contains the exact keyword. Case and extra spaces are ignored. For example, `HIGHLAND  DISTILLERY PVT LTD` matches.

**Part 2 – Similar.** Punctuation, case and spacing are ignored. The **Why Matched** column says why each text was picked:

| Reason | Example |
|---|---|
| Same as exact keyword, different punctuation | `Highland Distillery Pvt. Ltd.` |
| Text is exactly a shorter form | `Highland Distillery` |
| Contains the keyword inside a longer text | `Highland Distillery Limited` |
| Keyword is inside a longer word (probably a different name) | `Highlander Gin` |

Text already reported in Part 1 is not repeated in Part 2. A similar match does **not** mean it is the same company. Check the actual text and the reason.

## Latest run (2026-12-14, 32 minutes)

280 pages read (109 menu pages, 16 search-box results, 133 table pages, 22 detail pages), all accessible. **0 exact matches** for "Highland Distillery Pvt Ltd" and **1,438 similar matches**; 116 pages had no match. Fewer pages than on 2026-12-10 because more slow lists hit the slow-page stop (e.g. Factory Orders took 50 s per page). The run before this one found nothing because it failed at login before opening any page (see README, How login works).

## Earlier run (2026-12-10, 16 minutes)

| | |
|---|---|
| Pages visited | 309: 107 menu pages, 16 search-box searches, 167 pagination pages, 19 detail pages |
| Exact matches ("Highland Distillery Pvt Ltd") | **0** |
| Similar matches | 1,854 rows |
| Pages not accessible | 2: Book Category and Books (HTTP 500, known bug) |
| Screenshots | 196 |
| UAT login speed during the run | 0.1-10 s (stopped automatically if over 20 s three times in a row) |

The exact text never appears. The company name is written with punctuation, so it is reported as similar ("different punctuation"):

| Text found | Rows | Pages | Note |
|---|---|---|---|
| Highland Distillery Pvt.Ltd. | 216 | 17 | Same name, written "Pvt.Ltd." (dashboard, Attendance, Staff KYA, Sales Person, Monthly Allowance, ...) |
| Highland Distillery Pvt. Ltd.(Kalyankari Kosh) | 20 | 1 | Post Dated Cheque |
| Highland Distillery Limited | 576 | 18 | "Limited" instead of "Pvt Ltd" |
| Highland Distillery Ltd. | 20 | 1 | Post Dated Cheque |
| Highland Beverages Pvt.Ltd. / Highland Beverage Pvt. Ltd. | 231 | 17 | Different company name |
| Highland Factory | 71 | 9 | |
| Highlander, Highlander Gin, Highlander 750/375/180 ml, ... | ~250 | ~20 | Product names, not the company |
| Outlet names (Hotel Highland, Highland Restaurant & Bar, ...) | few | 1 | Outlet Names search box |
| Other "... Distillery Pvt. Ltd." companies (Avanish, Aruna, ...) | 347 | many | Match only "Distillery Pvt Ltd" |

Why the row count is high: one company name is repeated in every row of large tables (Attendance, TADA reports), and filter dropdowns (for example the company list on Post Dated Cheque) are counted again on each of the 20 pages read.

Not fully read (all listed in the report's **Not Checked** sheet): pages 21+ of Approval List (4,070 pages), Approval Settled, Approval Modify, Other Expenses, Post Dated Cheque (772 pages), Factory Orders, Factory Excise, Visit Threshold; Latest Stock Report stopped after page 2 (19 s per page). Outlet Names (6,118 pages), Sales Person, New Outlets, Web Users, Company Names / Branches, Organization Grades and Distributor Names were covered with their search boxes.

## Known limits (also listed in the report)

- Modals filled by AJAX after clicking View / Edit buttons are not opened, because clicking buttons could change data.
- Reports are read with their default filters, usually the current month or fiscal year. Other date ranges are not searched.
- Searchable dropdowns that load options from the server only show the options already in the page.
- Text drawn inside maps, charts or images cannot be read.
- Exported Excel / PDF files are not downloaded.
