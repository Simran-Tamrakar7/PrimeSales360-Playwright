# Handover: PrimeSales360 test automation

Written on 29 December 2026, for whoever continues this project. It says where things stand and what to do next. The details stay in the documents it links to, so they are kept in one place only.

This repository is public. The full handover of the December QA tasks (open questions, test records on UAT, SalesMania) is therefore in the private repository [`salesmania-Appium`, `docs/HANDOVER-PrimeSales360.md`](https://github.com/Simran-Tamrakar7/salesmania-Appium/blob/main/docs/HANDOVER-PrimeSales360.md). Ask the QA lead for access.

## 1. Do these first

1. **Do not empty the Recycle Bin on the QA computer.** The local project folder was removed on 28 December 2026. Its `results/` folder (reports, Excel files, screenshots, traces, about 4 GB) was never on GitHub, and that is the only known copy. Restore it first if you need it.
2. **Ask the developers about bug 29.** UAT stopped answering four times during report tests (22 to 24 December). Until the cause is found, report tests can take UAT down for everyone.
3. Check the task system for the final status of the tasks in section 3.

## 2. Where the automation stands

| Part | Result | Date |
|---|---|---|
| Application audit: every menu page, its filters, forms and downloads | 4,027 checks: 2,657 PASS, 222 FAIL, 1,148 BLOCKED | 22 to 24 December |
| Pages covered | Forms and downloads on all 111 pages, filters on 109 | 24 December |
| Module test suites (login, modules, add / edit / delete, permissions, exports, outlets, attendance) | 465 results in Chrome: 404 passed, 47 failed, 14 skipped. They include the sign-in step before each suite, and three tests that passed after they were corrected | 24 December |

- Most of the 47 failures are application bugs that are already on the list. A failing test is therefore not automatically a broken test: look it up in the bug list first.
- BLOCKED means the check could not be judged or was left out on purpose, for example an empty list, a save on a real record or a period that could overload UAT. It does not mean that the feature works.
- These results describe UAT on those dates. Run a test again before you report an old bug as still open.

Read next: [bugs 1 to 53, scope and untested areas](E2E_TESTING.md), [keyword search](KEYWORD_SEARCH.md), [how to run everything](../README.md).

### High and critical bugs to follow up

| # | Bug |
|---|---|
| 29 | Report filters seem able to stop UAT for everyone (critical, cause not known) |
| 18 | Merge Outlet starts a merge without asking, even with nothing selected |
| 20 | New Outlets: private staff data in the page source |
| 21 | Merge Outlet: letters in Outlet IDs show a database error |
| 30 | Approval pages and Leave Balance: choosing two companies or two branches gives an error |
| 31 | Several reports crash for the years 2080 and 2081 |
| 47 | Order pages: an unknown Order ID crashes the page |
| 48 | SESO Activities Map: the State and Surveyor filters crash |

This is a selection. The full list, with steps, is in [E2E_TESTING.md](E2E_TESTING.md#bugs-found).

## 3. Tasks

The [task index](../Task%20Tests/README.md) lists every task, its recommended status and its report. Still open:

| Task | Open |
|---|---|
| HLD-8384-240 | 16 cases not executed, 3 blocked. Saving a test order needs permission first |
| HLD-8384-234 | Sub Sub Category: UAT has no data for it |
| HLD-8384-231 | Questions for the developer |
| HLD-8384-232 | The automated test has not passed yet; Excel and PDF export not tested |

New tasks follow the [QA task standard](QA_TASK_STANDARD.md).

## 4. What to do next

1. When bug 29 is solved: test the filters of Combined Report and Sales Visit Analytics, then the longer periods and fiscal years that are BLOCKED now.
2. Run the failing module suites again and mark the bugs that are fixed.
3. Finish the open task cases in section 3.

## 5. Set up

Clone the repository, then follow [Installation](../README.md#installation) and [Environment variables](../README.md#environment-variables) in the README. Ask the QA lead for the account; passwords are never in this repository.

```bash
npm run typecheck
npx playwright test tests/quick-login.spec.ts --project=chromium
```

If both work, the setup is complete. If Chromium reports `spawn EPERM`, use `--project=edge`.

## 6. Rules that prevent damage

- **UAT only**, and ask before saving, approving or deleting anything. Automated tests change only records named `QA-AUTO` that they created themselves.
- **One test run at a time, with `--workers=1` for reports and the audit.** Do not raise the limits for slow pages while bug 29 is open. If UAT stops answering, stop testing.
- **Keep the computer awake** during long runs. Sleep ends the login and makes the results after it useless.
- **Playwright empties its output folder at every start.** Give each run you want to keep its own `--output=<folder>`.
- **Never commit** `.env`, `results/`, traces or unmasked screenshots. They hold passwords, login cookies or staff data. Never force push.
- Update the documents together with every change, and say why.
