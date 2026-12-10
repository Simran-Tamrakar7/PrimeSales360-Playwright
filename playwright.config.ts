// @ts-check
import { defineConfig, devices } from '@playwright/test';
import { authFile } from './utils/testData';

export default defineConfig({
  testDir: './tests',

  timeout: 70 * 1000,

  expect: {
    timeout: 5000,
  },

  reporter: 'html',

  use: {
    // Change the URL at runtime using PLAYWRIGHT_BASE_URL.
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'https://uat-crm.prime.com.np/',
  },

  projects: [
    // Log in once before the browser projects run
    {
      name: 'setup',
      testMatch: /auth\.setup\.ts/,
      use: { ignoreHTTPSErrors: true },
    },

    {
      name: 'chromium',
      dependencies: ['setup'],
      testIgnore: /keyword-search\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        storageState: authFile,
        headless: false,
        screenshot: 'on',
        // video: 'retain-on-failure',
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
        headless: false,
        screenshot: 'on',
        // video: 'retain-on-failure',
        ignoreHTTPSErrors: true,
        trace: 'on',
        actionTimeout: 5000,
      },
    },

    // Website-wide keyword search (long run, Chrome only):
    // npx playwright test --project=keyword-search
    // Own evidence screenshots are saved in keyword-results/, so trace is off
    // (a trace of a one-hour run would be several GB).
    {
      name: 'keyword-search',
      testMatch: /keyword-search\.spec\.ts/,
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: authFile,
        headless: false,
        screenshot: 'on',
        ignoreHTTPSErrors: true,
        trace: 'off',
      },
    },
  ],
});
