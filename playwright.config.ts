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
  ],
});
