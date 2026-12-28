# Task Tests

QA work for single tasks: test cases, test data, results, evidence and reports. Every new task follows the [QA task standard](../docs/QA_TASK_STANDARD.md).

## Where to find a task

| Task | Title | QA status | Report |
|---|---|---|---|
| HLD-8384-012 | PHP 8.5 / Laravel 12 regression | See report | [Result](docs/HLD-8384-012.md) |
| HLD-8384-231 | TADA: Daily Visit Map & Total Distance Calculation | Pass recommended, one bug | [Result](docs/HLD-8384-231.md) |
| HLD-8384-232 | TADA Dashboard: DA eligibility vs. present days | Hand checks done; automated test not passed yet | [Result](docs/HLD-8384-232.md) |
| HLD-8384-234 | All Shops Map: category grouping and filters | Fail recommended | [Result](docs/HLD-8384-234.md) |
| HLD-8384-240 | Unverified outlet creation and access | Fail recommended | [Task folder](HLD-8384-240_Verify_Unverified_Outlet_Creation/README.md) |

HLD-8384-240 follows the standard. The other four tasks were done before it and keep their old layout: the result in `docs/`, the evidence in `results/`.

## New tasks

One folder per task, named `TASK-ID_Task_Title`, for example `HLD-8384-196_ASM_TADA_Report`. Look for an existing folder first. Create only the parts the task needs:

```
TASK-ID_Task_Title/
  README.md          What the task is, its status and links to its files
  Test-Cases/        Test cases (xlsx and md, same content) and test data
  Test-Execution/    Execution report; Passed/, Failed/, Blocked/ screenshots
  Evidence/          Screenshots, Videos, API, Logs, Defects
  Investigation/     Issue, API and root cause analysis
  Final-Report/      Final QA report
```

- Test case IDs: `TC-001`, `TC-002`, ...
- Evidence names: `TC-ID_Role_Module_Scenario`, for example `TC-001_SE_Outlet_Creation.png`.
- Statuses: Pass, Fail, Blocked, Not Applicable, Not Executed. Pass and Fail need a real run.
- Add the task to the table above.

## Evidence and Git

This repository is public. Git ignores `Evidence/` and the `Passed/`, `Failed/` and `Blocked/` folders of every task, because they can hold staff or customer data. Reports and test cases are not ignored, so keep names, phone numbers and credentials out of them. To share evidence, mask it first and then add an exception in `.gitignore`.

## Automated tests

`tests/`, `PageObjects/`, `fixtures/` and `utils/` hold the Playwright code for tasks. They stay here, and not in the task folders, because the `task-tests` project in `playwright.config.ts` reads `Task Tests/tests`. See "Task tests" in the [main README](../README.md#task-tests).
