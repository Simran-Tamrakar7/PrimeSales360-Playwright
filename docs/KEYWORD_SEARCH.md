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

A full run takes **about 2 hours**, because some lists have thousands of pages and pages are read one at a time to protect the UAT server. For a quick trial run, limit the number of pages:

```powershell
$env:KEYWORD_MAX_PAGINATION_PAGES='3'; $env:KEYWORD_MAX_DETAIL_PAGES='5'; npx playwright test --project=keyword-search
```

| Variable | Default | Meaning |
|---|---|---|
| `KEYWORD_MAX_PAGINATION_PAGES` | `0` (all) | Max `?page=N` pages read per table |
| `KEYWORD_MAX_DETAIL_PAGES` | `200` | Max detail / view pages opened (`0` = all) |
| `KEYWORD_PAUSE_MS` | `300` | Pause between pagination pages, in milliseconds |

Anything skipped because of a limit is listed in the report's **Not Checked** sheet.

`npx playwright test` (the normal regression run) does **not** run the keyword search.

## Output: one Excel file

`keyword-results/keyword-search-report.xlsx` has these sheets:

| Sheet | Contents |
|---|---|
| Summary | Totals: pages visited, modules inspected, exact matches, similar matches, pages with no match, pages that could not be opened, areas not inspected |
| Part 1 - Exact Matches | Every exact match |
| Part 2 - Similar Matches | Every similar match, with **Why Matched** |
| Pages Visited | Every page read: URL, HTTP status, result (Match found / No match / Not accessible) |
| Not Checked | Menu items with no URL, pages skipped by limits, and known limits of a read-only search |

Each match row records: S.N., search type, keyword, module, submodule, page, actual text found, location (table, dropdown, modal, form field, tab, page content), location detail (dropdown name, modal title, tab name), row / record, whether the text was hidden on the page, why it matched, URL and screenshot.

Screenshots are saved in `keyword-results/screenshots/`. Text that matched is outlined in red. The report is also attached to the HTML report (`npx playwright show-report`).

The `keyword-results/` folder is git-ignored.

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
4. **Server pagination (`?page=2`, `?page=3`, …).** Every page of the list is read, for example all ~6,100 pages of Outlet Names. These pages are fetched as HTML **one at a time with a short pause**. Reading 4 at once together with other runs coincided with a 502 Bad Gateway from the UAT server, so the search is kept gentle.
5. **Detail / view pages.** Links in the tables are opened only if their URL looks read-only and contains view, show, detail, info, profile, history or edit. A link is never opened if its URL contains delete, approve, reject, status, verify, export, update or any other action word.
6. Every visited URL is remembered, so no page is read twice. The header and sidebar appear on every page, so they are reported only once.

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

## Known limits (also listed in the report)

- Modals filled by AJAX after clicking View / Edit buttons are not opened, because clicking buttons could change data.
- Reports are read with their default filters, usually the current month or fiscal year. Other date ranges are not searched.
- Searchable dropdowns that load options from the server only show the options already in the page.
- Text drawn inside maps, charts or images cannot be read.
- Exported Excel / PDF files are not downloaded.
