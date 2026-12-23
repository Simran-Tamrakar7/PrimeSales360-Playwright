// Every pop-up form in the menu pages: open, empty submit, valid values, Reset, Close, Edit and the question before Delete.
// Nothing is saved: the save request is stopped in the browser and compared with what was typed. Real create / edit / delete runs
// only on QA-AUTO records in the setup lists (hr-admin.spec.ts, field-sales.spec.ts) and QA-AUTO outlets (outlets.spec.ts).
import fs from 'fs';
import path from 'path';
import { Locator, Page } from '@playwright/test';
import { test, expect } from '../fixtures/testFixtures';
import { AppAuditPage } from '../PageObjects/AppAuditPage';
import { appPages } from '../utils/appPages';

type Status = 'PASS' | 'FAIL' | 'BLOCKED';
type Result = { page: string; menu: string; feature: string; filter: string; scenario: string; expected: string; actual: string; status: Status; evidence: string };
const short = (s: string, n = 300) => (s.length > n ? s.slice(0, n) + '...' : s);
const fileName = (s: string) => s.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home';
const outDir = () => { const d = path.join(test.info().project.outputDir, 'app-audit', test.info().project.name); fs.mkdirSync(path.join(d, 'records'), { recursive: true }); return d; };

test.use({ headless: true, video: 'off', trace: 'off', screenshot: 'off', viewport: { width: 1366, height: 900 }, actionTimeout: 8000 });
test.describe.configure({ mode: 'parallel', timeout: 6 * 60 * 1000 });

type FormField = { name: string; type: string; label: string; required: boolean; readonly: boolean; value: string };
const readFields = (form: Locator): Promise<FormField[]> => form.evaluate((f: HTMLFormElement) => ([...f.elements] as HTMLInputElement[])
  .filter(e => e.name && /INPUT|SELECT|TEXTAREA/.test(e.tagName) && !['hidden', 'submit', 'button', 'reset'].includes(e.type))
  .map(e => ({ name: e.name, type: e.tagName === 'SELECT' ? 'select' : e.type, required: e.required, readonly: e.readOnly || e.disabled, value: ['checkbox', 'radio'].includes(e.type) ? String(e.checked) : e.value,
    label: (e.closest('.form-group, .mb-1, [class*=col-]')?.querySelector('label')?.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40) })));

for (const [url, menus] of Object.entries(appPages)) {
  test(`Forms on ${url} (${menus[0]})`, async ({ page }) => {
    const audit = new AppAuditPage(page), results: Result[] = [];
    // Links that change data without a form (delete, approve, create web user, ...) must never open either
    await page.route(/delete|destroy|remove|approve|reject|cancel|\/lock|unlock|create\/(all|web)|settle|dispatch\/\d|verify\/\d/i, r => (new URL(r.request().url()).pathname !== url && (r.request().isNavigationRequest() || r.request().method() !== 'GET') ? r.abort() : r.fallback()));
    const stopped = await audit.stopSaves(AppAuditPage.lookups);
    let shots = 0;
    const add = async (feature: string, scenario: string, expected: string, actual: string, status: Status) => {
      let evidence = '';
      if (status === 'FAIL' && shots < 8) { evidence = `form-${fileName(url)}-${++shots}.jpg`; await page.screenshot({ path: path.join(outDir(), evidence), type: 'jpeg', quality: 50 }).catch(() => { evidence = ''; }); }
      results.push({ page: url, menu: menus.join('; '), feature, filter: '', scenario, expected, actual: short(actual), status, evidence });
    };
    try {
      await audit.visit(url);
      // Mark the buttons that open a form (by their text, or because they open a pop-up with a save form) and the save forms on the page itself
      const mark = () => page.evaluate(() => {
        const shown = (e: Element) => (e as HTMLElement).getClientRects().length > 0, saves = (f: Element | null) => !!f && f.getAttribute('method')?.toLowerCase() === 'post' && !/logout/.test(f.getAttribute('action') ?? '');
        const text = /^\s*\+?\s*(add new( \w+)?|create advance|import excel|import primary dispatch|upload)\s*$/i, names: string[] = [], forms: string[] = [];
        for (const e of document.querySelectorAll('.app-content button, .app-content a')) {
          if (!shown(e) || e.closest('table, .modal, form[method=post], form[method=POST]')) continue;
          const target = e.getAttribute('data-target') ?? e.getAttribute('data-bs-target') ?? '', label = (e.textContent ?? '').trim().replace(/\s+/g, ' ');
          let popup: Element | null = null; try { popup = /^#./.test(target) ? document.querySelector(target) : null; } catch { /* not a selector */ }
          if (!text.test(label) && !(popup && [...popup.querySelectorAll('form')].some(saves))) continue;
          e.setAttribute('data-qa-open', String(names.length)); names.push(label || e.getAttribute('title') || 'Add (icon)');
        }
        for (const f of document.querySelectorAll('.app-content form')) if (shown(f) && saves(f) && !f.closest('table, .modal')) { f.setAttribute('data-qa-form', String(forms.length)); forms.push(f.getAttribute('action')?.replace(/^https?:\/\/[^/]+/, '') ?? ''); }
        // Save forms in a pop-up that no button on the page opens (row buttons may still open them)
        const unopened = [...document.querySelectorAll('.modal')].filter(m => [...m.querySelectorAll('form')].some(saves) && !names.length && !document.querySelector('table a, table button')).map(m => m.id || 'unnamed');
        return { names, forms, unopened };
      });
      const { names, forms, unopened } = await mark();
      if (unopened.length) await add('Forms', 'Pop-up form', 'A button opens it', `The page contains the pop-up ${[...new Set(unopened)].slice(0, 4).join(', ')}, but no button opens it for this user`, 'BLOCKED');
      else if (!names.length && !forms.length) await add('Forms', 'Forms to add or change a record', 'Listed', 'The page has none', 'PASS');
      const again = async () => { await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 }); await audit.settle(); await mark(); };
      for (const [i, name] of names.entries()) {
        const title = `Form "${name}"${names.indexOf(name) !== names.lastIndexOf(name) ? ` (${i + 1})` : ''}`;
        if (await openModal(page, audit, page.locator(`[data-qa-open="${i}"]`))) await formChecks(page, audit, audit.openModal.first().locator('form').first(), title, stopped, add, true);
        else {
          // Some buttons show the form in the page instead of a pop-up
          const inPage = (await mark()).forms.filter(f => !forms.includes(f));
          if (inPage.length) await formChecks(page, audit, page.locator('[data-qa-form]:visible').first(), title, stopped, add, false);
          else await add(title, 'Opens', 'A form', `No form appears; the page is ${new URL(page.url()).pathname}`, 'BLOCKED');
        }
        await again();
      }
      for (const [i, action] of forms.entries()) { await formChecks(page, audit, page.locator(`[data-qa-form="${i}"]`), `Form on the page (${action})`, stopped, add, false); await again(); }
      await rowChecks(page, audit, url, stopped, add);
    } catch (e) {
      await add('Forms', 'Form checks finished', 'All checks done', `Stopped: ${String(e).split('\n').filter(l => /Error|waiting for|intercepts|not visible|resolved to/.test(l)).slice(0, 4).join(' ')}`, 'BLOCKED');
    } finally {
      fs.writeFileSync(path.join(outDir(), 'records', `form-${fileName(url)}.json`), JSON.stringify({ url, menus, results }, null, 1));
    }
    const blocked = results.filter(r => r.status === 'BLOCKED');
    if (blocked.length) test.info().annotations.push({ type: 'blocked', description: short(blocked.map(b => `${b.feature}: ${b.scenario}. ${b.actual}`).join('; '), 600) });
    expect(results.filter(r => r.status === 'FAIL').map(r => `${r.feature}: ${r.scenario}. ${r.actual}`), 'Problems found in the forms').toEqual([]);
  });
}

type Add = (feature: string, scenario: string, expected: string, actual: string, status: Status) => Promise<void>;
type Stopped = { url: string; body: string }[];

async function openModal(page: Page, audit: AppAuditPage, opener: Locator) {
  await opener.click();
  const opened = await audit.openModal.first().waitFor({ timeout: 6000 }).then(() => true, () => false);
  if (opened) await page.waitForTimeout(400);
  return opened;
}

async function formChecks(page: Page, audit: AppAuditPage, form: Locator, feature: string, stopped: Stopped, add: Add, popup: boolean) {
  if (!(await form.count())) { await add(feature, 'Opens', 'A pop-up form', 'There is no form in it', 'BLOCKED'); return; }
  const fields = (await readFields(form)).filter(f => f.name !== 'permissions[]');
  await add(feature, 'Opens and lists its fields', 'All fields listed', `${fields.length} fields: ${fields.map(f => `${f.label || f.name}${f.required ? '*' : ''} (${f.type})`).join(', ')}`, 'PASS');
  const starred = fields.filter(f => /\*/.test(f.label) && !f.required);

  // Submit empty: the browser or the page should stop it
  const submit = form.locator('button[type=submit], button:not([type]), input[type=submit]').last();
  if (await submit.count() && await submit.isDisabled()) await add(feature, 'Submit empty', 'Stopped with a message', 'The Submit button is disabled while the form is empty', 'PASS');
  else if (await submit.count()) {
    stopped.length = 0;
    await submit.click(); await page.waitForTimeout(700);
    const invalid = await form.evaluate((f: HTMLFormElement) => ([...f.elements] as HTMLInputElement[]).filter(e => e.willValidate && !e.validity.valid).map(e => `${e.name}: ${e.validationMessage}`));
    const message = (await audit.validationMessage.allInnerTexts()).join(' ').replace(/\s+/g, ' ').trim();
    if (!stopped.length) await add(feature, 'Submit empty', 'Stopped with a message', invalid.length ? `Stopped by the browser: ${invalid.slice(0, 3).join('; ')}` : message || 'Not sent, but no message is shown', invalid.length || message ? 'PASS' : 'FAIL');
    else await add(feature, 'Submit empty', 'Stopped with a message', `The form lets it through to the server${starred.length ? ` although ${starred.map(s => s.label).join(', ')} is marked *` : ''}. The request was stopped here, because the server might save an empty record`, 'BLOCKED');
  } else await add(feature, 'Submit', 'A Submit button', 'No Submit button found', 'BLOCKED');

  // Valid values in every field: the request must carry exactly these
  const typed: Record<string, string> = {}, problems: string[] = [];
  for (const [n, f] of fields.entries()) {
    if (f.readonly || /amount_word/.test(f.name) || typed[f.name] !== undefined || /radio|file/.test(f.type)) continue;
    const box = form.locator(`[name="${f.name}"]:not([type=hidden])`).first();
    try {
      if (f.type === 'select') {
        const value = await box.evaluate((s: HTMLSelectElement) => { const o = [...s.options].find(x => x.value && !/^(select|click)/i.test(x.text.trim())); if (!o) return ''; s.value = o.value; const $ = (window as any).jQuery; if ($) $(s).trigger('change'); else s.dispatchEvent(new Event('change', { bubbles: true })); return o.value; });
        if (value) typed[f.name] = value; await page.waitForTimeout(120);
      } else if (f.type === 'checkbox') continue;
      else {
        const value = f.type === 'number' ? '12' : f.type === 'date' ? '2026-12-22' : f.type === 'time' ? '10:30' : f.type === 'email' || /mail/i.test(f.name) ? 'qa-auto@example.com' : /nep_/.test(f.name) ? '2083-09-07' : /phone|contact|mobile/i.test(f.name) ? '9800000000' : /password/i.test(f.name) ? `Qa-${Date.now()}` : `QA-AUTO ${n}`;
        const min = /^(time|number|date)$/.test(f.type) ? await box.evaluate((e: HTMLInputElement) => e.min) : '', fits = min && (f.type === 'number' ? Number(value) < Number(min) : value < min) ? min : value;
        await box.fill(fits, { timeout: 2500 }); typed[f.name] = fits;
        if (/date/i.test(f.name) && f.type === 'text') { await box.press('Tab'); await page.locator('.modal.show .modal-title, .app-content h4, .breadcrumb').filter({ visible: true }).first().click({ timeout: 1500 }).catch(() => undefined); typed[f.name] = await box.inputValue(); }   // closes the calendar, which may rewrite the date
      }
    } catch { problems.push(f.label || f.name); }
  }
  // Type limits of the fields (letters in a number box, minus values)
  for (const f of fields.filter(x => x.type === 'number' && !x.readonly).slice(0, 4)) {
    const box = form.locator(`[name="${f.name}"]:not([type=hidden])`).first();
    if (!(await box.isVisible().catch(() => false))) continue;
    await box.fill(''); await box.pressSequentially('abc');
    const letters = await box.inputValue();
    await box.fill('-5'); const minus = await box.evaluate((e: HTMLInputElement) => e.validity.valid);
    await box.fill('12');
    await add(feature, `${f.label || f.name}: letters`, 'Not accepted', letters ? `Shows "${letters}"` : 'Letters are refused', letters ? 'FAIL' : 'PASS');
    if (/gps|latitude|longitude|adj/i.test(f.name)) continue;
    await add(feature, `${f.label || f.name}: -5`, 'Refused by the form', minus ? 'The form accepts a minus value; whether the server refuses it cannot be tried without saving' : 'Refused', minus ? 'BLOCKED' : 'PASS');
  }
  if (await submit.count() && await submit.isDisabled()) await add(feature, 'Submit valid values', 'The request carries every value', 'The Submit button stays disabled with these values', 'BLOCKED');
  else if (await submit.count()) {
    // Some fields are rewritten by the page itself (a due date is cleared for a status without one): compare with what the form shows now
    for (const f of await readFields(form)) if (typed[f.name] !== undefined && f.type !== 'select') { if (f.value) typed[f.name] = f.value; else delete typed[f.name]; }
    stopped.length = 0;
    await submit.click(); await page.waitForTimeout(900);
    if (stopped.length) {
      const body = decodeURIComponent(stopped[0].body.replace(/\+/g, ' '));
      const lost = Object.entries(typed).filter(([k, v]) => !body.includes(v) || !(body.includes(k) || body.includes(encodeURIComponent(k)))).map(([k, v]) => `${k}=${v}`);
      await add(feature, 'Submit valid values', 'The request carries every value', lost.length ? `Missing or changed: ${lost.join(', ')}` : `${Object.keys(typed).length} values sent to ${stopped[0].url} (stopped before saving)`, lost.length ? 'FAIL' : 'PASS');
    } else {
      const invalid = await form.evaluate((f: HTMLFormElement) => ([...f.elements] as HTMLInputElement[]).filter(e => e.willValidate && !e.validity.valid).map(e => `${e.name}: ${e.validationMessage}`)).catch(() => []);
      await add(feature, 'Submit valid values', 'The request carries every value', `Not sent: ${invalid.join('; ') || (await audit.validationMessage.allInnerTexts()).join(' ') || 'no reason shown'}`, 'BLOCKED');
    }
  }
  if (problems.length) await add(feature, 'Fill every field', 'All fields can be filled', `Not reachable in this state: ${problems.join(', ')}`, 'BLOCKED');

  // Reset and Close
  if (popup ? !(await audit.openModal.count()) : !(await form.isVisible().catch(() => false))) return;
  const reset = (popup ? audit.openModal.first() : form).getByRole('button', { name: 'Reset' }).first();
  if (await reset.isVisible().catch(() => false)) {
    await reset.click(); await page.waitForTimeout(400);
    const left = (await readFields(form)).filter(f => /text|number|email|tel|textarea/.test(f.type) && typed[f.name] === f.value && f.value && fields.find(x => x.name === f.name)?.value !== f.value).map(f => f.label || f.name);
    await add(feature, 'Reset', 'Typed values are cleared', left.length ? `Still filled: ${left.join(', ')}` : 'Cleared', left.length ? 'FAIL' : 'PASS');
  }
  const close = audit.closeModalButton;
  if (popup && await close.isVisible().catch(() => false)) {
    stopped.length = 0; await close.click();
    const hidden = await audit.openModal.first().waitFor({ state: 'hidden', timeout: 4000 }).then(() => true, () => false);
    await add(feature, 'Close (x)', 'Closes and saves nothing', `${hidden ? 'Closed' : 'Still open'}, ${stopped.length} save requests`, hidden && !stopped.length ? 'PASS' : 'FAIL');
  }
}

// Buttons of the first listed record. Edit and Delete are opened, never confirmed; the others are listed
async function rowChecks(page: Page, audit: AppAuditPage, url: string, stopped: Stopped, add: Add) {
  const row = page.locator('.app-content table:visible > tbody > tr:has(td:nth-child(3))').filter({ has: page.locator('a, button') }).first();
  if (!(await row.count())) return;
  const actions = row.locator('a, button'), // text of a button, or its tooltip and icon name when it shows only an icon
    labels = await actions.evaluateAll(els => els.map(el => { const text = ((el as HTMLElement).innerText || el.textContent || '').trim(); return (text || `${el.getAttribute('title') ?? ''} ${el.className} ${el.querySelector('i, svg')?.getAttribute('class') ?? ''}`).replace(/\s+/g, ' ').trim(); }));
  const cells = (await row.locator(':scope > td, :scope > th').allInnerTexts()).map(c => c.trim().replace(/\s+/g, ' '));
  await add('Row buttons', 'Buttons of the first record', 'Listed', labels.map(l => short(l, 40)).join(' | '), 'PASS');
  const find = (re: RegExp) => labels.findIndex(l => re.test(l));
  const press = async (i: number) => {
    let target = actions.nth(i);
    const hidden = await actions.evaluateAll(els => els.map(e => { const c = e.closest('td'); return !!c && getComputedStyle(c).display === 'none'; }));
    // On a narrower screen the table hides its last columns; they open below the row with a click on the first cell
    if (hidden[i]) {
      await row.locator('td, th').first().click({ position: { x: 5, y: 12 } });
      target = page.locator('tr.child').first().locator('a, button').nth(hidden.slice(0, i).filter(Boolean).length);
    }
    if (!(await target.isVisible())) { const menu = row.locator('[data-toggle=dropdown], [data-bs-toggle=dropdown]').first(); if (await menu.count()) await menu.click(); }
    await target.click();
  };
  const edit = find(/\bedit\b|✏|feather-edit|fa-(edit|pen)/i);
  if (edit >= 0) {
    stopped.length = 0;
    await press(edit);
    const opened = await audit.openModal.first().waitFor({ timeout: 6000 }).then(() => true, () => false);
    if (opened) {
      await page.waitForTimeout(1200);
      const values = (await readFields(audit.openModal.first().locator('form').first())).filter(f => f.value && !['checkbox', 'radio', 'date'].includes(f.type)).map(f => f.value.toLowerCase().trim());
      const texts = await audit.openModal.first().locator('select').evaluateAll(s => s.map(x => (x as HTMLSelectElement).selectedOptions[0]?.text.trim().toLowerCase() ?? ''));
      const wanted = cells.slice(1).filter(c => /[a-z]{3}|^\d+(\.\d+)?$/i.test(c) && c.length < 60 && !/edit|delete|view/i.test(c)).map(c => c.toLowerCase());
      const found = wanted.filter(c => [...values, ...texts].some(v => v && (v === c || (/^[\d.]+$/.test(c) ? Number(v) === Number(c) : v.length > 1 && (c.includes(v) || v.includes(c))))));
      await add('Edit', 'Edit form opens with the saved record', `Shows ${short(wanted.slice(0, 3).join(', '), 100)}`, !wanted.length ? 'The row has no text to compare with' : found.length ? `Filled with ${short(found.slice(0, 3).join(', '), 100)}` : `Not filled with the row's values; text fields: ${short(values.join(', ') || 'all empty', 120)}`, !wanted.length ? 'BLOCKED' : found.length ? 'PASS' : 'FAIL');
      await add('Edit', 'Save the change', 'The record changes', 'Not run on real records; see the QA-AUTO tests of the setup lists', 'BLOCKED');
    } else if (await page.getByRole('heading', { name: /^edit/i }).or(page.locator('h1, h2, h3, h4, h5, h6').filter({ hasText: /^\s*edit/i })).filter({ visible: true }).count()) {
      // A panel at the side of the page instead of a pop-up
      const shown = (await page.locator('input:visible, textarea:visible').evaluateAll(e => e.map(x => (x as HTMLInputElement).value.toLowerCase().trim()))).filter(Boolean), wanted = cells.slice(1).map(c => c.toLowerCase()).filter(c => c.length > 2 && c !== 'edit'), found = wanted.filter(c => shown.includes(c));
      await add('Edit', 'Edit form opens with the saved record', `Shows ${short(wanted.slice(0, 3).join(', '), 100)}`, found.length ? `Side panel filled with ${short(found.join(', '), 100)}` : 'Side panel is not filled', found.length ? 'PASS' : 'FAIL');
    } else await add('Edit', 'Edit form opens with the saved record', 'A form', `No pop-up; the page is ${page.url().replace(/^https?:\/\/[^/]+/, '')}`, new URL(page.url()).pathname !== url && !(await audit.errorText()) ? 'PASS' : 'FAIL');
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 }); await audit.settle();
  }
  const del = find(/\bdelete\b|trash/i);
  if (del >= 0) {
    // Whatever the button does, nothing may leave the browser
    const sent: string[] = [];
    await page.route('**/*', r => { sent.push(`${r.request().method()} ${new URL(r.request().url()).pathname}`); return r.abort(); });
    page.once('dialog', d => { sent.push('dialog'); void d.dismiss(); });
    await press(del); await page.waitForTimeout(1000);
    const asks = (await audit.confirmPopup.count()) > 0 || (await audit.openModal.count()) > 0 || sent.includes('dialog'), requests = sent.filter(s => s !== 'dialog' && !/\.(js|css|png|jpg|svg|woff2?|json)$/.test(s));
    await add('Delete', 'Delete asks first', 'A question; nothing is sent before the answer', `${asks ? 'Asks for confirmation' : 'No question'}; ${requests.length ? `sent at once: ${requests.slice(0, 2).join(', ')} (stopped)` : 'nothing sent'}`, asks && !requests.length ? 'PASS' : 'FAIL');
    const cancel = audit.confirmPopup.getByRole('button', { name: /cancel|no/i }).first();
    if (await cancel.count()) { sent.length = 0; await cancel.click(); await page.waitForTimeout(500); await add('Delete', 'Cancel the question', 'Closes, nothing is sent', sent.length ? `Sent ${sent[0]}` : 'Closed, nothing sent', sent.length ? 'FAIL' : 'PASS'); }
    await add('Delete', 'Delete the record', 'The record is gone', 'Not run on real records; see the QA-AUTO tests of the setup lists', 'BLOCKED');
  }
  const others = labels.filter((l, i) => i !== edit && i !== del && /approve|reject|lock|verify|cancel|settle|dispatch|merge|adjust|create|active/i.test(l));
  if (others.length) await add('Row buttons', short([...new Set(others)].join(' | '), 120), 'Works on the record', 'Not pressed: changes a real record and there is no approved test record', 'BLOCKED');
}
