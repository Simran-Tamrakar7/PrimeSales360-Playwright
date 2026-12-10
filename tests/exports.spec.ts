// Export tests (read-only): download each format, check the file, then delete it
import fs from 'fs';
import { test, expect } from '../fixtures/testFixtures';
import { ExportPage } from '../PageObjects/ExportPage';

test.describe('Table exports', () => {
  for (const list of ExportPage.lists) {
    for (const format of ExportPage.formats) {
      test(`${list.name}: ${format.option} export downloads a valid file`, async ({ page }, testInfo) => {
        const exports = new ExportPage(page);
        await exports.open(list.path);
        // (some report tables have no 'Showing x of y' line, so wait for the Export button instead)

        const download = await exports.download(list.button, format.option);
        expect(download.suggestedFilename().toLowerCase(), 'File should have the right extension').toMatch(new RegExp(`\\${format.extension}$`));

        // Save into this test's own output folder, check it, then delete it
        const file = testInfo.outputPath(download.suggestedFilename());
        await download.saveAs(file);
        try {
          const bytes = fs.readFileSync(file);
          expect(bytes.length, 'File should not be empty').toBeGreaterThan(100);
          if (format.magic) {
            expect(bytes.subarray(0, format.magic.length).toString('latin1'), `File should be a real ${format.option} file`).toBe(format.magic);
          } else {
            // CSV: the first line should hold the table's column names
            const firstLine = bytes.toString('utf8').replace(/^﻿/, '').split(/\r?\n/)[0];
            for (const header of (await exports.headers()).slice(0, 3)) {
              expect.soft(firstLine.toLowerCase(), `CSV header should include "${header}"`).toContain(header.toLowerCase());
            }
          }
          testInfo.annotations.push({ type: 'file', description: `${download.suggestedFilename()} (${bytes.length} bytes, deleted after the check)` });
        } finally {
          fs.rmSync(file, { force: true });
        }
      });
    }
  }
});
