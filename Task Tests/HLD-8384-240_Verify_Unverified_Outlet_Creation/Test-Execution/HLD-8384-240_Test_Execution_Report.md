# HLD-8384-240 Test Execution Report

**Task:** QA-HLD-8384-240, Verify Unverified Outlet Creation and Access Across User Roles

| Item | Value |
|---|---|
| App | Prime Sales Android 9.9 (versionCode 113, debug build) |
| Device | Android emulator, location set to Kathmandu |
| Web | PrimeSales360 UAT |
| Testing date | 28 December 2026 |
| Roles tested | SE and ASM. SO was not tested |
| Test outlets | 443631 (made for this task, unverified), 443597 (existing test shop, verified) |

## Totals

Executed: **35 of 54** (31 Pass, 4 Fail).

| Module | Pass | Fail | Blocked | Not Applicable | Not Executed | Total |
|---|---|---|---|---|---|---|
| Outlet Creation | 4 | 0 | 0 | 0 | 4 | 8 |
| Outlet Activities (SE) | 8 | 0 | 1 | 0 | 0 | 9 |
| Outlet Activities (ASM) | 8 | 0 | 1 | 0 | 0 | 9 |
| Mobile Sync | 5 | 1 | 0 | 0 | 4 | 10 |
| API | 2 | 3 | 1 | 0 | 1 | 7 |
| Outlet Data | 0 | 0 | 0 | 0 | 6 | 6 |
| Verified Outlets | 4 | 0 | 0 | 0 | 1 | 5 |
| **Total** | **31** | **4** | **3** | **0** | **16** | **54** |

## Failed Test Cases

| Test case | Title | Expected | Actual |
|---|---|---|---|
| TC-033 | Saved ASM Visit keeps the outlet's server ID on the phone | The record holds outlet server ID 443597. | The record holds server ID 0. Seen in two separate visits. |
| TC-037 | Floor Stock request carries the outlet ID | outletid is 443597. | outletid is 0, although the phone had saved the correct ID, 443597. After Save, the app also asked for the top four selling brands, which were chosen. |
| TC-038 | ASM Visit request carries the outlet ID | outletid is 443597. | outletid is 0. ServerId is 1, which is the visit's own local ID. |
| TC-040 | Floor Stock request is complete | All quantities match, and the outlet is fully identified. | The quantity matches (Highlander F: 1). The outlet is not fully identified: outletid is 0, and category, billing name, ward, city and tole are not sent. |

## Blocked Test Cases

| Test case | Title | Reason |
|---|---|---|
| TC-010 | Floor Stock cannot be saved on an unverified outlet | Cannot be run in the app: the form does not open, so Save cannot be reached. See TC-043 for the server check. |
| TC-020 | ASM Visit cannot be saved on an unverified outlet | Cannot be run in the app: the form does not open, so Save cannot be reached. See TC-043 for the server check. |
| TC-043 | Server rejects an activity on an unverified outlet | Cannot be run: the app stops the activity first, and no test API access is available. |

## Pending Test Cases (Not Executed)

| Test case | Title | Role |
|---|---|---|
| TC-002 | Create a new outlet as ASM | ASM |
| TC-003 | Save is stopped when a mandatory field is empty | SE |
| TC-005 | Phone number length limits | SE |
| TC-008 | Creating the same outlet twice is prevented | SE |
| TC-031 | Sync after the outlet's address was changed | ASM |
| TC-034 | Visit saved offline syncs once back online | ASM |
| TC-035 | Outlet created offline syncs as one outlet | SE |
| TC-036 | Failed sync can be retried without duplicates | ASM |
| TC-039 | Order request carries the outlet ID | SE |
| TC-044 | Outlet 433109: creation source and details | SE / ASM |
| TC-045 | Outlet 433115: relationship with 217032 | SE / ASM |
| TC-046 | Outlet 422311: creation source and details | SE / ASM |
| TC-047 | Outlet 433313: relationship with 433312 | SE / ASM |
| TC-048 | Outlet 217032: activities are on the original outlet | SE / ASM |
| TC-049 | Unverified outlets have complete details | SE / ASM |
| TC-054 | Order sync keeps the outlet and adds no duplicate | SE |

## Evidence

- `Test-Execution/Passed/` and `Test-Execution/Failed/`: screenshots
- `Evidence/API/` and `Evidence/Logs/`: requests, responses and saved records
- `Evidence/Defects/`: existing outlets with problems
- The evidence of each test case is listed in the test case files.

## Limitations

- Web lists and the app database were read without screenshots.
- The screenshots of blocked activities look the same for every button, so red boxes were added to show the button that was tapped.
- No test API access was available, so the server's own checks were not tested.
- Tests that save or edit a UAT record need approval first.

## UAT Records Made

- Outlet 443631 (Not Verified)
- ASM Visit 445379 on outlet 443597
- SE login and logout, and ASM login, saved by the app as attendance. The SE login has a California location, the emulator default
- Floor Stock 2175732 on outlet 443597 (Highlander, 1 bottle), with four sample top selling brands
- A second SE login at 16:56, saved by the app as attendance
