# HLD-8384-240 Final QA Report

## 1. Task Overview

Verify Unverified Outlet Creation and Access Across User Roles. Prime Sales Android app and PrimeSales360 UAT.

## 2. Testing Objective

Check that a new outlet stays unverified, that no activity is possible on it before verification, and that syncing activities does not create duplicate or incomplete outlets.

## 3. Requirement Summary

- SE and ASM must not perform activities on an unverified outlet.
- A new outlet must keep all entered details.
- Syncing an activity must use the original outlet.
- **Question for the lead:** may ASM create outlets? The app offers Create Shop to ASM.

## 4. Environment Details

| Item | Value |
|---|---|
| App | Prime Sales Android 9.9 (versionCode 113, debug build) |
| Device | Android emulator, location set to Kathmandu |
| Web | PrimeSales360 UAT |
| Testing date | 28 December 2026 |
| Roles tested | SE and ASM. SO was not tested |
| Test outlets | 443631 (made for this task, unverified), 443597 (existing test shop, verified) |

## 5. User Roles Tested

SE and ASM. SO was left out on request.

## 6. Testing Scope

Outlet creation, activities on unverified and verified outlets, mobile sync, API requests and existing outlet data. No existing record was edited, verified or deleted.

## 7. Test Coverage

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

## 8. Test Execution Summary

54 test cases: 31 Pass, 4 Fail, 3 Blocked, 0 Not Applicable, 16 Not Executed. 35 were executed.

## 9. Passed Scenarios

- An SE can create an outlet. It is saved with all details, gets a server ID and is Not Verified.
- Saving without a PAN is stopped with a message.
- SE and ASM cannot open any tested activity on an unverified outlet. ASM Visit is also stopped offline.
- ASM has no Floor Stock or Take Orders button.
- An ASM Visit on a verified outlet reaches that outlet, adds no outlet and changes no outlet details.
- Floor Stock and Take Orders open on a verified outlet.
- A Floor Stock on a verified outlet reaches that outlet and adds no outlet.

## 10. Failed Scenarios

| Test case | Title | Expected | Actual |
|---|---|---|---|
| TC-033 | Saved ASM Visit keeps the outlet's server ID on the phone | The record holds outlet server ID 443597. | The record holds server ID 0. Seen in two separate visits. |
| TC-037 | Floor Stock request carries the outlet ID | outletid is 443597. | outletid is 0, although the phone had saved the correct ID, 443597. After Save, the app also asked for the top four selling brands, which were chosen. |
| TC-038 | ASM Visit request carries the outlet ID | outletid is 443597. | outletid is 0. ServerId is 1, which is the visit's own local ID. |
| TC-040 | Floor Stock request is complete | All quantities match, and the outlet is fully identified. | The quantity matches (Highlander F: 1). The outlet is not fully identified: outletid is 0, and category, billing name, ward, city and tole are not sent. |

## 11. Blocked Scenarios

| Test case | Title | Reason |
|---|---|---|
| TC-010 | Floor Stock cannot be saved on an unverified outlet | Cannot be run in the app: the form does not open, so Save cannot be reached. See TC-043 for the server check. |
| TC-020 | ASM Visit cannot be saved on an unverified outlet | Cannot be run in the app: the form does not open, so Save cannot be reached. See TC-043 for the server check. |
| TC-043 | Server rejects an activity on an unverified outlet | Cannot be run: the app stops the activity first, and no test API access is available. |

## 12. Detailed Defects

| Field | BUG-01 |
|---|---|
| Title | The app sends outlet ID 0 with ASM Visit and Floor Stock |
| Test cases | TC-033, TC-038, TC-037, TC-040 |
| Module | Mobile sync |
| Role | ASM (ASM Visit) and SE (Floor Stock) |
| Environment | Prime Sales 9.9, UAT |
| Reproducibility | ASM Visit request: 1 of 1 sync. Floor Stock request: 1 of 1 sync. ASM Visit phone record: 2 of 2 visits |
| Related records | ASM Visit 445379 and Floor Stock 2175732, outlet 443597 |
| Root cause | The app does not store or send the outlet's server ID (confirmed) |
| Suggested fix | Save and send the outlet's server ID with every activity |

Problems in existing data are listed separately as findings F-01 to F-06 in [Issue_Analysis.md](../Investigation/Issue_Analysis.md). They were not reproduced.

## 13. Steps to Reproduce Confirmed Issues

BUG-01. Precondition: outlet 443597 is Verified.

1. Sign in as SE and check in.
2. Open the Area tab, tap Search All Shops and open "Ashish Shop Testing" (443597).
3. Tap Floor Stock, enter 1 for Highlander F and tap Save.
4. Choose the top four selling brands and tap Save.
5. On the Home tab, tap Sync Your Data.
6. Read the request to `ktm/retailing/stocks`: `outletid` is 0.
7. For ASM Visit: sign in as ASM, open the same outlet, save an Asm Visit and sync. In `store/asm/visit/report`, `outletid` is 0.

## 14. Expected vs Actual Results

- **Expected:** the phone and the request hold outlet ID 443597.
- **Actual:** `outletid` is 0 in both requests. The phone stored 0 for the ASM Visit and the correct ID for the Floor Stock.

## 15. Investigation Findings

- Duplicate creation was **not reproduced**. One ASM Visit and one Floor Stock were synced with `outletid` 0, and both reached the right outlet.
- 83 of 214 unverified outlets in UAT have missing details, and 17 are likely copies of older verified outlets.
- The audit log shows that outlets 433109 and 433115 were created by Floor Stock requests, and 422311 by an ASM Visit request.

## 16. Root Cause Analysis

Confirmed: the app does not send the outlet's server ID, and the server has created outlets from activity requests. Suspected: it creates them when the details sent do not match an outlet. See [Root_Cause_Analysis.md](../Investigation/Root_Cause_Analysis.md).

## 17. Business Impact

- Stock, orders and visits can end up on the wrong outlet. In existing data, one order is on 433115 instead of 217032.
- Verifiers get incomplete and duplicate outlets to clean up.

## 18. Evidence References

Screenshots are in `Test-Execution/`. Requests, records and data are in `Evidence/`. Each test case lists its own evidence.

## 19. Regression Testing Results

On a verified outlet, ASM Visit opens and saves (TC-052, TC-028), Floor Stock opens, saves and syncs (TC-050, TC-053), and Take Orders opens (TC-051). Saving an order is Not Executed.

## 20. Pending Items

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

UAT records made by this test, which are still there:

- Outlet 443631 (Not Verified)
- ASM Visit 445379 on outlet 443597
- SE login and logout, and ASM login, saved by the app as attendance. The SE login has a California location, the emulator default
- Floor Stock 2175732 on outlet 443597 (Highlander, 1 bottle), with four sample top selling brands
- A second SE login at 16:56, saved by the app as attendance

## 21. Recommendations

1. App: save and send the outlet's server ID with every stock, order and visit.
2. Server: never create an outlet from a stock, order or visit request. Return an error if the outlet is unknown.
3. Server: reject activities on unverified outlets, so the rule does not depend on the app alone.
4. App: sync an outlet created offline first, then its activities with the returned ID.
5. Data: review the 83 incomplete outlets, and merge confirmed copies into the originals.

## 22. Final QA Status

**Fail.** Blocking of unverified outlets works, but the app sends the wrong outlet ID, and UAT holds outlets that activity requests created. Duplicate creation was **not reproduced**. One ASM Visit and one Floor Stock were synced with `outletid` 0, and both reached the right outlet.
