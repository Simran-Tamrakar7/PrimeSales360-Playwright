// HLD-8384-232 TADA Dashboard: Add DA Eligibility vs. Present Days Threshold
// Read-only. Small groups only: loading many people at once may have added to a UAT outage (24 Dec 2026).
import { test, expect } from '../../fixtures/testFixtures';
import { TadaDashboardPage, range } from '../PageObjects/TadaDashboardPage';

// Finished month, so the numbers only change when someone approves or unapproves a day
const month = { year: '2083', month: '8' };
const smallGroup = { state_id: 'PRADESH 4' }; // 9 people
// By id, not by name: this repository is public. Has approved and not eligible days across the month.
const onePerson = { asm_id: '1', se_so_id: '4' };

test.describe('HLD-8384-232 TADA Dashboard: eligible days next to present days', () => {
  test.describe.configure({ mode: 'serial', timeout: 300000 });

  let stopped: { url: string }[];
  test.beforeEach(async ({ page }) => { stopped = await new TadaDashboardPage(page).blockSaves(); });
  test.afterEach(() => { expect(stopped, 'The test must not try to save anything').toEqual([]); });

  test('both columns match the Monthly Report and the total row', async ({ page }) => {
    const dashboard = new TadaDashboardPage(page);
    await dashboard.openFiltered({ ...month, ...smallGroup, period_type: range.fullMonth });

    await expect(dashboard.headers.nth(3)).toHaveText('DA');
    await expect(dashboard.headers.nth(4)).toHaveText('DAE');
    await expect(dashboard.headers.nth(4).locator('abbr')).toHaveAttribute('title', 'DA Eligible Days');

    const people = await dashboard.readPeople();
    expect(people.length, 'People in the group').toBeGreaterThan(0);
    expect(people.some(p => p.eligible > 0), 'Someone has eligible days, so the check means something').toBe(true);
    const sum = (key: 'present' | 'eligible') => people.reduce((total, p) => total + p[key], 0);
    await expect(dashboard.totalPresent).toHaveText(String(sum('present')));
    await expect(dashboard.totalEligible).toHaveText(String(sum('eligible')));

    for (const { id, monthlyReport, present, eligible } of people) {
      expect.soft(eligible, `Person ${id}: eligible days are not more than present days`).toBeLessThanOrEqual(present);
      expect.soft({ present, eligible }, `Person ${id}: dashboard = Monthly Report`)
        .toEqual(await dashboard.monthlyCounts(monthlyReport));
    }
  });

  test('ranges count only their own days, and eligible means approved', async ({ page }) => {
    const dashboard = new TadaDashboardPage(page);
    await dashboard.openFiltered({ ...month, ...onePerson, period_type: range.fullMonth });
    const [fullMonth] = await dashboard.readPeople();
    await dashboard.open(fullMonth.monthlyReport);
    const log = await dashboard.dailyLog();
    expect(log.length, 'Days in the daily log').toBeGreaterThanOrEqual(29);

    // Expected numbers come from the daily log, not from the dashboard
    const expected = (from: number, to: number) => {
      const days = log.filter(d => d.day >= from && d.day <= to && d.status === 'Present');
      return { present: days.length, eligible: days.filter(d => d.approved).length };
    };
    const shown = async () => {
      const people = await dashboard.readPeople();
      expect(people, 'Only the chosen person').toHaveLength(1);
      return { present: people[0].present, eligible: people[0].eligible };
    };
    expect(expected(1, 20), 'The ranges differ, so the check means something').not.toEqual(expected(1, 32));

    expect.soft({ present: fullMonth.present, eligible: fullMonth.eligible }, 'Full month').toEqual(expected(1, 32));

    await dashboard.openFiltered({ ...month, ...onePerson, period_type: range.first20Days });
    expect.soft(await shown(), '1st to 20th').toEqual(expected(1, 20));

    await dashboard.openFiltered({
      ...month, ...onePerson, period_type: range.custom,
      nep_from_date: '2083-08-13', date_from: '2026-11-29', nep_to_date: '2083-08-25', date_to: '2026-12-11',
    });
    expect.soft(await shown(), 'Custom range, 13 to 25').toEqual(expected(13, 25));
  });
});
