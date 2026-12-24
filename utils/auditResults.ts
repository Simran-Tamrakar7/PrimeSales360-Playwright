import fs from 'fs';
import path from 'path';
import { test } from '@playwright/test';

// Shared by app-audit, app-forms and app-downloads. auditReport.mjs reads the record files.
export type Status = 'PASS' | 'FAIL' | 'BLOCKED';
export type Result = { page: string; menu: string; feature: string; filter: string; scenario: string; expected: string; actual: string; status: Status; evidence: string };

export const short = (s: string, n = 300) => (s.length > n ? s.slice(0, n) + '...' : s);
export const fileName = (s: string) => s.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home';

// <output>/app-audit/<browser>
export function outDir() {
  const dir = path.join(test.info().project.outputDir, 'app-audit', test.info().project.name);
  for (const d of ['records', 'files']) fs.mkdirSync(path.join(dir, d), { recursive: true });
  return dir;
}

// The first test that finds UAT down leaves this file, so the rest of the run does not put more load on the server
const downFile = () => path.join(outDir(), 'UAT_DOWN');
export const uatIsDown = () => fs.existsSync(downFile());
export const markUatDown = (url: string) => fs.writeFileSync(downFile(), url);

export function saveRecord(prefix: string, url: string, menus: readonly string[], results: Result[], more: object = {}) {
  fs.writeFileSync(path.join(outDir(), 'records', `${prefix}${fileName(url)}.json`), JSON.stringify({ url, menus, ...more, results }, null, 1));
}

export function noteBlocked(results: Result[]) {
  const blocked = results.filter(r => r.status === 'BLOCKED').map(b => [b.feature, b.filter, b.scenario].filter(Boolean).join(' / ') + `: ${b.actual}`);
  if (blocked.length) test.info().annotations.push({ type: 'blocked', description: short(blocked.join('; '), 600) });
}
