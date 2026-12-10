// Report filter tests (read-only): pick a Duration, press Filter, check the dates and the page
import { test, expect } from '../fixtures/testFixtures';
import { ReportFilterPage } from '../PageObjects/ReportFilterPage';

// Today's date in Nepal (the server's time zone), as YYYY-MM-DD
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kathmandu' });

test.describe('Report filters', () => {
  test.describe.configure({ timeout: 120000 });

  for (const report of ReportFilterPage.reports) {
    for (const duration of report.durations) {
      test(`${report.name}: Duration "${duration}" filters by the right dates`, async ({ page }) => {
        const reports = new ReportFilterPage(page);
        await reports.open(report.path);
        const ms = await reports.filterByDuration(duration);
        test.info().annotations.push({ type: 'load time', description: `${ms} ms` });

        const params = reports.params();
        expect(params.get('month'), 'Chosen Duration should be sent').toBe(ReportFilterPage.durationValues[duration]);
        await expect(reports.serverError, 'Page should not show a server error').toHaveCount(0);
        await expect(reports.durationSelect, 'Chosen Duration should stay selected').toHaveValue(ReportFilterPage.durationValues[duration]);

        const from = params.get('date_from') ?? '';
        const to = params.get('date_to') ?? '';
        if (duration === 'Today') {
          expect(from, 'Start date should be today').toBe(today);
          expect(to, 'End date should be today').toBe(today);
        } else {
          expect(from <= today && today <= to, `Fiscal year ${from} to ${to} should include today`).toBe(true);
        }
        expect.soft(ms, 'Filtered page should load within 30 seconds').toBeLessThan(30000);
      });
    }
  }
});
