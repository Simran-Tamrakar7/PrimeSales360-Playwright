// Website-wide keyword search (read-only): finds exact and similar matches on every page
import fs from 'fs';
import path from 'path';
import { test, expect } from '../fixtures/testFixtures';
import { KeywordSearchPage, Match, PageScan, TextItem } from '../PageObjects/KeywordSearchPage';
import { keywords } from '../utils/Keyword';
import { credentials } from '../utils/testData';
import { saveKeywordReport, VisitedPage } from '../utils/commonFunctions';

// Output: one Excel report + screenshots as evidence, kept with the other results in test-results/
// (Playwright empties test-results/ at the start of every run, so copy the report out to keep it)
const resultsDir = path.join('test-results', 'keyword-results');
const screenshotDir = path.join(resultsDir, 'screenshots');
const reportFile = path.join(resultsDir, 'keyword-search-report.xlsx');

// Limits (0 = no limit), can be changed with environment variables.
// Paging is capped at 20 pages per list by default: some lists have 5,000+ pages that take
// 45+ seconds each, and reading them all slowed the whole UAT server down.
const maxPaginationPages = Number(process.env.KEYWORD_MAX_PAGINATION_PAGES ?? 20);
// Stop paging a list when one page takes longer than this (protects the UAT server)
const slowPageMs = Number(process.env.KEYWORD_SLOW_PAGE_MS ?? 15000);
const maxDetailPages = Number(process.env.KEYWORD_MAX_DETAIL_PAGES ?? 200);
const pauseBetweenPagesMs = Number(process.env.KEYWORD_PAUSE_MS ?? 300);

// Detail links: only follow read-only looking links, never action links
const safeLink = /(view|show|detail|info|profile|history|edit)/i;
const unsafeLink = /(delete|destroy|remove|approve|reject|status|toggle|verif|cancel|logout|export|download|print|pdf|excel|csv|generate|send|reset|merge|dispatch|settle|block|activate|restore|clear|update|store|change|mark|assign|import|upload|sync)/i;

// Where a candidate text was found
type Where = { module: string; submodule: string; pageName: string; url: string };
type Candidate = { item: TextItem; where: Where; screenshot: string };

test('Search every page for exact and similar keywords', async ({ page, loginPage, dashboardPage }, testInfo) => {
  test.setTimeout(8 * 60 * 60 * 1000);
  fs.rmSync(resultsDir, { recursive: true, force: true });
  fs.mkdirSync(screenshotDir, { recursive: true });

  const search = new KeywordSearchPage(page);
  const origin = new URL(testInfo.project.use.baseURL ?? page.url()).origin;
  const visited = new Set<string>();
  const pages: VisitedPage[] = [];
  const candidates: Candidate[] = [];
  const notChecked: [string, string][] = [];
  const detailLinks = new Map<string, Where>();
  let screenshotCount = 0;

  // Log in again if the session expired during the long run
  const relogin = async () => {
    await loginPage.loginAsValidUser(credentials.username, credentials.password);
  };

  // Read a page (live = open in browser, otherwise fetch HTML), retrying once after re-login
  const scan = async (url: string, live: boolean): Promise<PageScan> => {
    let result = live ? await search.scanLivePage(url) : await search.scanFetchedPage(url);
    if (result.finalUrl.includes('/login')) {
      await relogin();
      result = live ? await search.scanLivePage(url) : await search.scanFetchedPage(url);
    }
    return result;
  };

  // Save results of one page; takes a screenshot when candidates were found
  const record = async (result: PageScan, where: Where, type: VisitedPage['type'], live: boolean, note = '') => {
    visited.add(where.url);
    const failed = result.status >= 400 || result.finalUrl.includes('/login');
    if (failed) {
      pages.push({ type, module: where.module, pageName: where.pageName, url: where.url, httpStatus: result.status, result: 'Not accessible', note });
      return;
    }

    // Header and sidebar repeat on every page, keep them once
    const items = result.items.filter(item => {
      if (item.location !== 'Header' && item.location !== 'Sidebar menu') return true;
      return !candidates.some(c => c.item.location === item.location && c.item.text === item.text);
    });

    let screenshot = '';
    if (items.length) {
      if (!live) await page.goto(where.url, { waitUntil: 'domcontentloaded' });
      screenshot = path.join(screenshotDir, `${String(++screenshotCount).padStart(4, '0')}.png`);
      await search.screenshot(screenshot);
    }
    items.forEach(item => candidates.push({ item, where, screenshot }));
    pages.push({ type, module: where.module, pageName: where.pageName, url: where.url, httpStatus: result.status, result: items.length ? 'Match found' : 'No match', note });

    // Remember read-only detail links for later
    for (const link of result.links) {
      const url = link.split('#')[0];
      if (!url.startsWith(origin) || visited.has(url) || detailLinks.has(url)) continue;
      if (safeLink.test(url) && !unsafeLink.test(url)) {
        detailLinks.set(url, { ...where, pageName: `${where.pageName} > Detail`, url });
      }
    }
  };

  await test.step('Explore every sidebar menu page, its tables and pagination', async () => {
    const menuLinks = await dashboardPage.getMenuLinks();

    // Build the unique list of menu pages
    const menuPages = new Map<string, Where>();
    for (const { path: menuPath, href } of menuLinks) {
      const name = menuPath.join(' > ');
      if (href === '#' || href.startsWith('javascript')) continue; // menu group, not a page
      if (!href) {
        notChecked.push([name, 'Menu item has no URL, nothing to open']);
        continue;
      }
      const url = new URL(href, origin).toString().split('#')[0];
      if (menuPages.has(url)) continue; // same page already listed under another menu
      menuPages.set(url, {
        module: menuPath[0],
        submodule: menuPath.slice(1, -1).join(' > '),
        pageName: menuPath[menuPath.length - 1],
        url,
      });
    }
    console.log(`Menu pages to check: ${menuPages.size}`);

    for (const where of menuPages.values()) {
      const result = await scan(where.url, true);
      await record(result, where, 'Menu', true);
      console.log(`[${pages.length}] ${where.module} > ${where.pageName}: ${result.items.length} candidate(s)`);

      if (result.lastPage <= 1) continue;
      const name = `${where.module} > ${where.pageName}`;

      // Long list with the app's own search box: search for each term instead of reading every page
      if (await search.hasServerSearch()) {
        for (const term of keywords.searchBoxTerms) {
          const url = new URL(where.url);
          url.searchParams.set('search', term);
          const first = await scan(url.toString(), false);
          await record(first, { ...where, pageName: `${where.pageName} (search "${term}")`, url: url.toString() }, 'Search box', false);
          console.log(`  ${where.pageName}: search "${term}" -> ${first.items.length} candidate(s), ${first.lastPage || 1} page(s)`);
          await readPages(where, first, `search "${term}", `);
        }
        notChecked.push([name, `Searched with the page's own search box (${keywords.searchBoxTerms.join(', ')}) instead of reading all ${result.lastPage} pages. Only the fields that search box looks in were covered.`]);
        continue;
      }

      // Long list without a search box: read the next pages, up to the cap
      await readPages(where, result, '');
    }
  });

  // Read pages 2..N of a paginated list, one at a time, stopping at the cap or when pages get too slow
  async function readPages(where: Where, firstPage: PageScan, label: string) {
    if (firstPage.lastPage <= 1) return;
    const name = `${where.module} > ${where.pageName}${label ? ` (${label.replace(/, $/, '')})` : ''}`;
    const lastPage = maxPaginationPages ? Math.min(firstPage.lastPage, maxPaginationPages) : firstPage.lastPage;

    for (let n = 2; n <= lastPage; n++) {
      const url = new URL(firstPage.pageTemplate);
      url.searchParams.set('page', String(n));
      const started = Date.now();
      await record(await scan(url.toString(), false), { ...where, pageName: `${where.pageName} (${label}page ${n})`, url: url.toString() }, 'Pagination', false);
      const tookMs = Date.now() - started;
      if (tookMs > slowPageMs) {
        notChecked.push([name, `Stopped after page ${n} of ${firstPage.lastPage}: page took ${Math.round(tookMs / 1000)}s (limit KEYWORD_SLOW_PAGE_MS=${slowPageMs}), to avoid slowing the UAT server`]);
        console.log(`  ${name}: stopped at page ${n}, too slow (${Math.round(tookMs / 1000)}s)`);
        return;
      }
      // One page at a time with a short pause: the UAT server returned 502 under parallel load
      await page.waitForTimeout(pauseBetweenPagesMs);
    }
    if (lastPage < firstPage.lastPage) {
      notChecked.push([name, `Pages ${lastPage + 1}-${firstPage.lastPage} not read (KEYWORD_MAX_PAGINATION_PAGES=${maxPaginationPages})`]);
    }
  }

  await test.step('Explore detail / view pages linked from the tables', async () => {
    const links = [...detailLinks.values()].filter(where => !visited.has(where.url));
    const toVisit = maxDetailPages ? links.slice(0, maxDetailPages) : links;
    if (toVisit.length < links.length) {
      notChecked.push(['Detail / view pages', `${links.length - toVisit.length} of ${links.length} detail links not opened (KEYWORD_MAX_DETAIL_PAGES=${maxDetailPages})`]);
    }
    console.log(`Detail pages to check: ${toVisit.length} of ${links.length}`);
    for (const where of toVisit) {
      await record(await scan(where.url, true), where, 'Detail', true);
    }
  });

  // Turn candidates into report rows, without counting the same place twice
  const matches: Match[] = [];
  const seen = new Set<string>();
  const addMatch = (candidate: Candidate, searchType: Match['searchType'], keyword: string, reason: string) => {
    const { item, where } = candidate;
    const key = [searchType, where.url, item.location, item.detail, item.row, item.text].join('|');
    if (seen.has(key)) return;
    seen.add(key);
    matches.push({ ...item, ...where, searchType, keyword, reason, screenshot: candidate.screenshot });
  };

  await test.step('Part 1: exact keyword search', async () => {
    for (const candidate of candidates) {
      const keyword = search.findExact(candidate.item.text);
      if (keyword) addMatch(candidate, 'Exact', keyword, 'Exact keyword found (case ignored)');
    }
  });

  await test.step('Part 2: similar keyword search', async () => {
    for (const candidate of candidates) {
      if (search.findExact(candidate.item.text)) continue; // already reported in Part 1
      const similar = search.findSimilar(candidate.item.text);
      if (similar) addMatch(candidate, 'Similar', similar.keyword, similar.reason);
    }
  });

  await test.step('Save Excel report', async () => {
    // Known limits of a read-only search
    notChecked.push(
      ['Modals filled by AJAX after a button click (View / Edit buttons)', 'Not clicked to avoid changing data; only modal content already in the page was read'],
      ['Report filters', 'Reports were read with their default filters (date range, fiscal year). Other filter values were not tried'],
      ['Server-loaded searchable dropdowns', 'Only dropdown options already in the page were read'],
      ['Maps, charts and images', 'Text drawn inside maps, charts or images cannot be read'],
      ['Exported files (Excel / PDF)', 'Exports were not downloaded'],
    );

    const checked = pages.filter(p => p.result !== 'Not accessible');
    const exactCount = matches.filter(m => m.searchType === 'Exact').length;
    const similarCount = matches.filter(m => m.searchType === 'Similar').length;
    const modules = new Set(checked.filter(p => p.type === 'Menu').map(p => p.module));
    const summary: [string, string | number][] = [
      ['Application URL', origin],
      ['Run date', new Date().toLocaleString()],
      ['Exact keywords', keywords.exact.join(', ')],
      ['Similar keywords', keywords.similar.join(', ')],
      ['Total pages visited', checked.length],
      ['  Menu pages', checked.filter(p => p.type === 'Menu').length],
      ['  Search box results', checked.filter(p => p.type === 'Search box').length],
      ['  Table pagination pages', checked.filter(p => p.type === 'Pagination').length],
      ['  Detail / view pages', checked.filter(p => p.type === 'Detail').length],
      ['Total modules inspected', modules.size],
      ['Total exact matches', exactCount],
      ['Total similar matches', similarCount],
      ['Pages with no match', checked.filter(p => p.result === 'No match').length],
      ['Pages that could not be accessed', pages.length - checked.length],
      ['Areas not inspected', notChecked.length],
    ];

    await saveKeywordReport(reportFile, summary, matches, pages, notChecked);
    await testInfo.attach('keyword-search-report.xlsx', { path: reportFile });
    console.table(summary);
  });

  // Results must be real: pages were visited and every page was reachable
  expect(pages.length, 'At least one page should be visited').toBeGreaterThan(0);
  const failedPages = pages.filter(p => p.result === 'Not accessible').map(p => `${p.url} (HTTP ${p.httpStatus})`);
  expect.soft(failedPages, 'Pages that could not be accessed').toEqual([]);
});
