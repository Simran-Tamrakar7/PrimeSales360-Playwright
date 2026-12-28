# HLD-8384-240 Test Summary

**Task:** QA-HLD-8384-240, Verify Unverified Outlet Creation and Access Across User Roles  
**App:** Prime Sales Android 9.9 / PrimeSales360 UAT  
**Roles:** SE and ASM only. SO is excluded.  
**Executed:** 28 December 2026

## Overall Result

**FAIL.** 36 of 54 test cases were run: 28 passed and 8 failed. 3 are blocked and 15 are not executed.

- The app blocks every tested activity on an unverified outlet for SE and ASM.
- The app sends ASM Visits with outlet ID 0. In the one live sync, the server still linked the visit to the right outlet and created no new one.
- The audit log shows three existing outlets were created by Floor Stock or ASM Visit requests. This was not reproduced live.
- How the server matches outlets is still unknown.

## Coverage

| Area | Total | Passed | Failed | Blocked | Not Executed |
|---|---|---|---|---|---|
| 1. Outlet Creation | 8 | 4 | 0 | 0 | 4 |
| 2. SE: Unverified Outlet Activities | 9 | 8 | 0 | 1 | 0 |
| 3. ASM: Unverified Outlet Activities | 9 | 8 | 0 | 1 | 0 |
| 4. Mobile Synchronization | 10 | 5 | 1 | 0 | 4 |
| 5. API and Data Validation | 7 | 2 | 1 | 1 | 3 |
| 6. Duplicate and Incomplete Outlet Investigation | 6 | 0 | 6 | 0 | 0 |
| 7. Verified Outlet Comparison | 5 | 1 | 0 | 0 | 4 |
| **Total** | **54** | **28** | **8** | **3** | **15** |

## Failed Test Cases

| ID | Title | Actual result |
|---|---|---|
| SYNC-TC-07 | Saved ASM Visit keeps the outlet's server ID on the phone | The record holds server ID 0. Seen in two separate visits. |
| API-TC-02 | ASM Visit request carries the outlet ID | outletid is 0. ServerId is 1, which is the visit's own local ID. |
| DATA-TC-01 | Outlet 433109: creation source and details | Created by the Floor Stock request. Category is empty. It has 1 stock record. No other outlet with this name was found. |
| DATA-TC-02 | Outlet 433115: relationship with 217032 | Created by the Floor Stock request. Same name (one extra space), owner and address as verified 217032; one phone digit differs. Category is empty. Likely a copy. |
| DATA-TC-03 | Outlet 422311: creation source and details | Created by the ASM Visit request. Category is empty. Same name as 20379 with a near-same owner, but a different phone and address, so a duplicate is possible and not confirmed. |
| DATA-TC-04 | Outlet 433313: relationship with 433312 | Same name, phone, owner and user as 433312, created 11 minutes later with a longer address. Category is empty. Creation source was not seen in the audit log. |
| DATA-TC-05 | Outlet 217032: activities are on the original outlet | The order of 2083-5-7 is on 433115. 217032 has no order on that date; its newest order is 2083-2-21. |
| DATA-TC-06 | Unverified outlets have complete details | 83 of 214 are incomplete. 77 fit the Floor Stock pattern and 6 fit the ASM Visit pattern. 17 are likely copies of older verified outlets. |

The failures in section 6 judge existing data. SYNC-TC-07 and API-TC-02 are failures found by running the app.

## Blocked Test Cases

| ID | Title | Reason |
|---|---|---|
| SE-TC-02 | Floor Stock cannot be saved on an unverified outlet | Cannot be run in the app: the form does not open, so Save cannot be reached. See API-TC-07 for the server check. |
| ASM-TC-03 | ASM Visit cannot be saved on an unverified outlet | Cannot be run in the app: the form does not open, so Save cannot be reached. See API-TC-07 for the server check. |
| API-TC-07 | Server rejects an activity on an unverified outlet | Cannot be run: the app stops the activity first, and no test API access is available. |

## Not Executed

| ID | Title | Role |
|---|---|---|
| OUTLET-TC-02 | Create a new outlet as ASM | ASM |
| OUTLET-TC-03 | Save is stopped when a mandatory field is empty | SE |
| OUTLET-TC-05 | Phone number length limits | SE |
| OUTLET-TC-08 | Creating the same outlet twice is prevented | SE |
| SYNC-TC-05 | Sync after the outlet's address was changed | ASM |
| SYNC-TC-08 | Visit saved offline syncs once back online | ASM |
| SYNC-TC-09 | Outlet created offline syncs as one outlet | SE |
| SYNC-TC-10 | Failed sync can be retried without duplicates | ASM |
| API-TC-01 | Floor Stock request carries the outlet ID | SE |
| API-TC-03 | Order request carries the outlet ID | SE |
| API-TC-04 | Floor Stock request is complete | SE |
| VERIFIED-TC-01 | Floor Stock opens on a verified outlet | SE |
| VERIFIED-TC-02 | Take Orders opens on a verified outlet | SE |
| VERIFIED-TC-04 | Floor Stock sync keeps the outlet and adds no duplicate | SE |
| VERIFIED-TC-05 | Order sync keeps the outlet and adds no duplicate | SE |

SE tests need an SE sign-in. Tests that save a record need approval first.

## UAT Records Made During Testing

- Outlet 443631 (Not Verified)
- ASM Visit 445379 on outlet 443597
- SE login and logout, and ASM login, saved automatically as attendance

## Related Files

- [Test cases with screenshots (Word)](HLD-8384-240_Test_Cases.docx)
- [Test cases](HLD-8384-240_Test_Cases.md)
- [Detailed QA report](QA-REPORT.md)
