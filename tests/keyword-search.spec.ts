// Website-wide keyword search (read-only): finds exact and similar matches on every page
import fs from 'fs';
import path from 'path';
import { test, expect } from '../fixtures/testFixtures';
import { KeywordSearchPage, Match, PageScan, TextItem } from '../PageObjects/KeywordSearchPage';
import { keywords } from '../utils/Keyword';
import { credentials } from '../utils/testData';
import { saveKeywordReport, VisitedPage } from '../utils/commonFunctions';

// Output: one Excel report + screenshots as evidence
const resultsDir = 'keyword-results';
const screenshotDir = path.join(resultsDir, 'screenshots');
const reportFile = path.join(resultsDir, 'keyword-search-report.xlsx');

// Limits (0 = no limit), can be changed with environment variables
const maxPaginationPages = Number(process.env.KEYWORD_MAX_PAGINATION_PAGES ?? 0);
const maxDetailPages = Number(process.env.KEYWORD_MAX_DETAIL_PAGES ?? 200);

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

      // Every page of a server-paginated table
      if (result.lastPage > 1) {
        const lastPage = maxPaginationPages ? Math.min(result.lastPage, maxPaginationPages) : result.lastPage;
        if (lastPage < result.lastPage) {
          notChecked.push([`${where.module} > ${where.pageName}`, `Pages ${lastPage + 1}-${result.lastPage} skipped (KEYWORD_MAX_PAGINATION_PAGES=${maxPaginationPages})`]);
        }
        const pageUrls: string[] = [];
        for (let n = 2; n <= lastPage; n++) {
          const url = new URL(result.pageTemplate);
          url.searchParams.set('page', String(n));
          pageUrls.push(url.toString());
        }

        // Read 4 pages at a time to keep the run fast without overloading the server
        for (let i = 0; i < pageUrls.length; i += 4) {
          const batch = pageUrls.slice(i, i + 4);
          const results = await Promise.all(batch.map(url => scan(url, false)));
          for (let j = 0; j < batch.length; j++) {
            const pageNo = new URL(batch[j]).searchParams.get('page');
            await record(results[j], { ...where, pageName: `${where.pageName} (page ${pageNo})`, url: batch[j] }, 'Pagination', false);
          }
          if ((i / 4) % 50 === 0) console.log(`  ${where.pageName}: page ${i + 2} of ${lastPage}`);
        }
      }
    }
  });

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
