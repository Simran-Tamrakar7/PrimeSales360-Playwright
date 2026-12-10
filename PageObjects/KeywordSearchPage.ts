// Keyword search: reads page content and finds exact / similar keyword matches
import { Page } from '@playwright/test';
import { keywords } from '../utils/Keyword';

// Text found on a page that may contain a keyword
export type TextItem = {
  text: string;
  location: string; // Table, Dropdown, Modal, Form, Tab, Page content...
  detail: string;   // dropdown name, modal title, tab name...
  row: string;      // table row info
  hidden: string;   // yes / no / unknown
};

// Result of reading one page
export type PageScan = {
  status: number;
  finalUrl: string;
  items: TextItem[];
  lastPage: number;      // last ?page=N of the main table, 0 if none
  pageTemplate: string;  // a pagination link to build ?page=N urls from
  links: string[];       // links found in the page content
};

// One match for the final report
export type Match = TextItem & {
  searchType: 'Exact' | 'Similar';
  keyword: string;
  reason: string;
  module: string;
  submodule: string;
  pageName: string;
  url: string;
  screenshot: string;
};

// Lowercase, punctuation to spaces, single spaces
export function normalize(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

// All keywords in normalized form, used to pick candidate text in the browser
const needles = [...keywords.exact, ...keywords.similar].map(normalize);

// Runs inside the browser. Reads the live page (url = '') or a fetched page (url given).
async function readPageInBrowser({ url, needles }: { url: string; needles: string[] }): Promise<PageScan> {
  let doc: Document = document;
  let status = 200;
  let finalUrl = location.href;
  if (url) {
    const response = await fetch(url, { credentials: 'include' });
    status = response.status;
    finalUrl = response.url;
    doc = new DOMParser().parseFromString(await response.text(), 'text/html');
  }
  const live = !url;
  const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const hasNeedle = (s: string) => {
    const n = norm(s);
    return needles.some(k => n.includes(k));
  };

  // Name of the tab that owns a tab pane
  const tabName = (pane: Element) =>
    pane.id ? clean(doc.querySelector(`[href="#${pane.id}"], [data-target="#${pane.id}"], [data-bs-target="#${pane.id}"]`)?.textContent ?? pane.id) : '';

  // Where on the page an element sits
  const describe = (el: Element): [string, string] => {
    if (el.closest('#main-menu-navigation, .main-menu')) return ['Sidebar menu', ''];
    if (el.closest('.header-navbar')) return ['Header', ''];
    const select = el.closest('select');
    if (select) {
      const label = select.id ? doc.querySelector(`label[for="${select.id}"]`)?.textContent : '';
      return ['Dropdown', clean(label || select.getAttribute('name') || select.id || '')];
    }
    const modal = el.closest('.modal');
    if (modal) return ['Modal', clean(modal.querySelector('.modal-title')?.textContent ?? '')];
    const tab = el.closest('.tab-pane');
    if (el.closest('table')) return [tab ? 'Tab > Table' : 'Table', tab ? tabName(tab) : ''];
    if (tab) return ['Tab', tabName(tab)];
    if (el.closest('form')) return ['Form', ''];
    return ['Page content', ''];
  };

  // First cells of the table row, to identify the record
  const rowInfo = (el: Element) => {
    const row = el.closest('tr');
    if (!row) return '';
    return [...row.children].map(cell => clean(cell.textContent ?? '')).filter(Boolean).slice(0, 5).join(' | ').slice(0, 200);
  };

  const isHidden = (el: Element) => {
    if (!live) return 'unknown';
    if (el.tagName === 'OPTION') return 'no';
    return el.getClientRects().length ? 'no' : 'yes';
  };

  const items: TextItem[] = [];
  const add = (el: Element, text: string) => {
    const [location, detail] = describe(el);
    items.push({ text: text.slice(0, 300), location, detail, row: rowInfo(el), hidden: isHidden(el) });
  };

  // 1. All text on the page, including hidden modals, tabs and dropdown options
  const seen = new Set<Element>();
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (!parent || parent.closest('script, style, noscript, template')) continue;
    if (!hasNeedle(node.textContent ?? '')) continue;
    const el = parent.closest('td, th, option, li, label, h1, h2, h3, h4, h5, h6, p, button, a') ?? parent;
    if (seen.has(el)) continue;
    seen.add(el);
    add(el, clean(el.textContent ?? ''));
  }

  // 2. Values typed or loaded into form fields
  doc.querySelectorAll('input:not([type=hidden]):not([type=password]), textarea').forEach(field => {
    const value = live ? (field as HTMLInputElement).value : field.getAttribute('value') ?? field.textContent ?? '';
    if (value && hasNeedle(value)) {
      const [, detail] = describe(field);
      items.push({ text: clean(value).slice(0, 300), location: 'Form field', detail: detail || field.getAttribute('name') || '', row: rowInfo(field), hidden: isHidden(field) });
    }
  });

  // 3. Rows on other pages of client-side DataTables (not in the DOM)
  const $ = (window as any).jQuery;
  if (live && $?.fn?.dataTable) {
    for (const table of $.fn.dataTable.tables()) {
      const api = $(table).DataTable();
      if (api.page.info().serverSide) continue;
      api.rows().every(function (this: any) {
        const rowNode = this.node();
        if (rowNode?.isConnected) return; // already read above
        const data = this.data();
        const text = rowNode
          ? clean(rowNode.textContent ?? '')
          : clean((Array.isArray(data) ? data : Object.values(data ?? {})).map(v => String(v ?? '').replace(/<[^>]*>/g, ' ')).join(' | '));
        if (hasNeedle(text)) {
          items.push({ text: text.slice(0, 300), location: 'Table (other DataTables page)', detail: '', row: `Row ${this.index() + 1}`, hidden: 'no' });
        }
      });
    }
  }

  // 4. Server pagination (?page=N) of the main table
  let lastPage = 0;
  let pageTemplate = '';
  doc.querySelectorAll('.pagination a[href]').forEach(a => {
    const href = new URL(a.getAttribute('href') ?? '', finalUrl);
    const pageNo = Number(href.searchParams.get('page'));
    if (pageNo > lastPage) {
      lastPage = pageNo;
      pageTemplate = href.toString();
    }
  });

  // 5. Links inside the page content (for detail / view pages)
  const links = [...doc.querySelectorAll('.app-content a[href]')]
    .filter(a => !a.closest('#main-menu-navigation, .header-navbar'))
    .map(a => new URL(a.getAttribute('href') ?? '', finalUrl).toString());

  return { status, finalUrl, items, lastPage, pageTemplate, links };
}

export class KeywordSearchPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  // Open a page in the browser and read everything on it
  async scanLivePage(url: string): Promise<PageScan> {
    const response = await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

    // Give AJAX tables and widgets time to load (some pages never go idle)
    await this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});

    const scan = await this.page.evaluate(readPageInBrowser, { url: '', needles });
    scan.status = response?.status() ?? 0;
    return scan;
  }

  // Read a page's HTML without opening it (fast, used for ?page=N pages)
  async scanFetchedPage(url: string): Promise<PageScan> {
    return this.page.evaluate(readPageInBrowser, { url, needles });
  }

  // True when the open page has the app's own search box (a GET form field named "search")
  async hasServerSearch() {
    return (await this.page.locator('.app-content form:not([method="post" i]) input[name="search"]').count()) > 0;
  }

  // Outline candidate text in red so it is easy to spot on screenshots
  async highlightMatches() {
    await this.page.evaluate(needles => {
      const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        const text = norm(node.textContent ?? '');
        const el = node.parentElement?.closest('td, th, li, label, h1, h2, h3, h4, h5, h6, p, a, span, div') as HTMLElement | null;
        if (el && needles.some(k => text.includes(k))) el.style.outline = '3px solid red';
      }
    }, needles);
  }

  // Save a full page screenshot as evidence
  async screenshot(path: string) {
    await this.highlightMatches();
    // Very tall pages (e.g. Outlet Displays) are too big for a full-page capture:
    // fall back to the visible part, and never stop the whole run for a screenshot
    try {
      await this.page.screenshot({ path, fullPage: true });
    } catch {
      await this.page.screenshot({ path }).catch(() => undefined);
    }
  }

  // Exact match: keyword appears as-is (case and extra spaces ignored)
  findExact(text: string) {
    const value = text.toLowerCase().replace(/\s+/g, ' ');
    return keywords.exact.find(keyword => value.includes(keyword.toLowerCase().replace(/\s+/g, ' ')));
  }

  // Similar match: returns the closest keyword and why the text was picked
  findSimilar(text: string) {
    const value = ` ${normalize(text)} `;

    // Same name with different punctuation or spacing, e.g. "Pvt. Ltd."
    for (const keyword of keywords.exact) {
      if (value.includes(` ${normalize(keyword)} `)) {
        return { keyword, reason: 'Same as the exact keyword but with different punctuation, spacing or case' };
      }
    }

    // Longest similar keyword first, so the most specific reason wins
    const similar = [...keywords.similar].sort((a, b) => b.length - a.length);
    for (const keyword of similar) {
      const key = normalize(keyword);
      if (value.includes(` ${key} `)) {
        const isWholeText = value.trim() === key;
        return {
          keyword,
          reason: isWholeText
            ? `Text is exactly "${keyword}" (shorter or different form of the company name)`
            : `Contains "${keyword}" as part of a longer text - may be a different company or product`,
        };
      }
    }
    for (const keyword of similar) {
      const key = normalize(keyword);
      if (value.includes(key)) {
        const word = value.slice(value.indexOf(key)).trim().split(' ').slice(0, key.split(' ').length).join(' ');
        return { keyword, reason: `"${keyword}" appears inside a longer word ("${word}") - probably a different name` };
      }
    }
    return undefined;
  }
}
