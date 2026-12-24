// @ts-check
import { defineConfig, devices } from '@playwright/test';
import { authFile } from './utils/testData';

// One id per run, shared by all workers (names QA-AUTO test records)
process.env.QA_RUN_ID ??= String(Date.now());

// Visible browsers by default; HEADLESS=1 hides them
const headless = process.env.HEADLESS === '1';

export default defineConfig({
  testDir: './tests',
  testMatch: ['**/*.spec.ts'],

  timeout: 70 * 1000,

  expect: {
    timeout: 5000,
  },

  // Keep load on the UAT server low (it returned 502 under heavy parallel load)
  workers: 2,

  // HTML report + Excel result report (test-results-report.xlsx)
  reporter: [['html'], ['./utils/excelReporter.ts']],

  use: {
    // Change the URL at runtime using PLAYWRIGHT_BASE_URL.
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'https://uat-crm.prime.com.np/',
  },

  projects: [
    // Log in once before the browser projects run
    {
      name: 'setup',
      testMatch: /auth\.setup\.ts/,
      use: { ignoreHTTPSErrors: true, headless, channel: 'msedge' },
    },

    {
      name: 'chromium',
      dependencies: ['setup'],
      testIgnore: /keyword-search\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        storageState: authFile,
        headless,
        screenshot: 'on',
        // Video of every test, passed or failed (saved in test-results/, shown in the HTML report)
        video: 'on',
        ignoreHTTPSErrors: true,
        trace: 'on',
      },
    },

    {
      name: 'edge',
      dependencies: ['setup'],
      testIgnore: /keyword-search\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        channel: 'msedge',
        storageState: authFile,
        headless,
        screenshot: 'on',
        // Video of every test, passed or failed (saved in test-results/, shown in the HTML report)
        video: 'on',
        ignoreHTTPSErrors: true,
        trace: 'on',
        actionTimeout: 5000,
      },
    },

    // Tests for single tasks, named by Task ID (e.g. HLD-8384-012.spec.ts):
    // npx playwright test --project=task-tests
    // Edge, because Playwright's own Chromium is blocked on some machines (spawn EPERM).
    {
      name: 'task-tests',
      testDir: './Task Tests/tests',
      // Playwright empties this folder at the start of a run; evidence to keep goes beside it
      outputDir: './Task Tests/results/latest-run',
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        channel: 'msedge',
        storageState: authFile,
        headless,
        screenshot: 'on',
        video: 'on',
        ignoreHTTPSErrors: true,
        trace: 'on',
        actionTimeout: 5000,
      },
    },

    // Website-wide keyword search (long run, Chrome only):
    // npx playwright test --project=keyword-search
    // Own evidence screenshots are saved in test-results/keyword-results/, so trace is off
    // (a trace of a one-hour run would be several GB).
    {
      name: 'keyword-search',
      testMatch: /keyword-search\.spec\.ts/,
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: authFile,
        headless,
        screenshot: 'on',
        // One video of the whole search run
        video: 'on',
        ignoreHTTPSErrors: true,
        trace: 'off',
      },
    },
  ],
});
