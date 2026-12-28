# QA Report: HLD-8384-240

Verify Unverified Outlet Creation and Access Across User Roles. Tested 28 December 2026.

## 1. Executive Summary

**Final status: FAIL.**

- The app correctly blocks activities on unverified outlets for SE and ASM, online and (ASM Visit) offline.
- The audit log shows that Floor Stock sync and ASM Visit sync create outlets. This is how incomplete unverified outlets appear.
- The app loses the outlet's server ID. This was seen in a saved ASM Visit, and in the app code for stock and orders.
- 83 of 214 unverified outlets are incomplete. 17 of them are likely copies of older verified outlets.
- The cause is a combination: app ID mapping, incomplete messages, and a backend that creates outlets during activity sync.
- One ASM Visit was synced live. The app sent `outletid = 0`, but the server still linked the visit to the right outlet and created no new one.
- So the backend finds outlets by their details. **Not proven:** which details must match, and what happens when they differ. Stock and order sync were not run live.

## 2. Testing Environment

| Item | Value |
|---|---|
| App | Prime Sales Android 9.9 (versionCode 113, debug build) |
| Device | Android emulator, location set to Kathmandu |
| Web | PrimeSales360 UAT |
| QA outlets | 443631 (created for this test, unverified), 443597 (existing test shop, verified) |

## 3. Testing Scope

SE and ASM only. SO accounts were not tested; SO appears only in counts of existing data. No existing record was edited, verified or deleted.

UAT records made by this test: outlet 443631, ASM Visit 445379 on outlet 443597, SE login and logout, and ASM login. The app saves attendance by itself at sign-in and sign-out. The SE login has a California location, the emulator default.

## 4. SE Test Results

| ID | Test | Status |
|---|---|---|
| OUTLET-TC-01 | Create a new outlet as SE | Passed |
| OUTLET-TC-03 | Save is stopped when a mandatory field is empty | Not Executed |
| OUTLET-TC-04 | Save is stopped when the PAN is empty | Passed |
| OUTLET-TC-05 | Phone number length limits | Not Executed |
| OUTLET-TC-06 | All outlet details are saved on the web | Passed |
| OUTLET-TC-07 | New outlet appears in the Non-Verified list | Passed |
| OUTLET-TC-08 | Creating the same outlet twice is prevented | Not Executed |
| SE-TC-01 | Floor Stock is blocked on an unverified outlet (SE) | Passed |
| SE-TC-02 | Floor Stock cannot be saved on an unverified outlet | Blocked |
| SE-TC-03 | Take Orders is blocked on an unverified outlet (SE) | Passed |
| SE-TC-04 | Other Visit is blocked on an unverified outlet (SE) | Passed |
| SE-TC-05 | Display is blocked on an unverified outlet (SE) | Passed |
| SE-TC-06 | Agreement is blocked on an unverified outlet (SE) | Passed |
| SE-TC-07 | Placement/Dispatch is blocked on an unverified outlet (SE) | Passed |
| SE-TC-08 | Giveaway is blocked on an unverified outlet (SE) | Passed |
| SE-TC-09 | Issue Ticket is blocked on an unverified outlet (SE) | Passed |
| SYNC-TC-01 | New outlet receives its server ID | Passed |
| SYNC-TC-09 | Outlet created offline syncs as one outlet | Not Executed |
| API-TC-01 | Floor Stock request carries the outlet ID | Not Executed |
| API-TC-03 | Order request carries the outlet ID | Not Executed |
| API-TC-04 | Floor Stock request is complete | Not Executed |
| VERIFIED-TC-01 | Floor Stock opens on a verified outlet | Not Executed |
| VERIFIED-TC-02 | Take Orders opens on a verified outlet | Not Executed |
| VERIFIED-TC-04 | Floor Stock sync keeps the outlet and adds no duplicate | Not Executed |
| VERIFIED-TC-05 | Order sync keeps the outlet and adds no duplicate | Not Executed |

## 5. ASM Test Results

| ID | Test | Status |
|---|---|---|
| OUTLET-TC-02 | Create a new outlet as ASM | Not Executed |
| ASM-TC-01 | Unverified outlet is clearly marked for ASM | Passed |
| ASM-TC-02 | Asm Visit is blocked on an unverified outlet (ASM) | Passed |
| ASM-TC-03 | ASM Visit cannot be saved on an unverified outlet | Blocked |
| ASM-TC-04 | Other Visit is blocked on an unverified outlet (ASM) | Passed |
| ASM-TC-05 | Display is blocked on an unverified outlet (ASM) | Passed |
| ASM-TC-06 | Agreement is blocked on an unverified outlet (ASM) | Passed |
| ASM-TC-07 | Issue Ticket is blocked on an unverified outlet (ASM) | Passed |
| ASM-TC-08 | ASM has no Floor Stock or Take Orders button | Passed |
| ASM-TC-09 | Unverified outlet is not offered for a Distributor Order | Passed |
| SYNC-TC-02 | Synced ASM Visit is linked to the original outlet | Passed |
| SYNC-TC-03 | ASM Visit sync does not create another outlet | Passed |
| SYNC-TC-04 | Outlet details are unchanged after an ASM Visit sync | Passed |
| SYNC-TC-05 | Sync after the outlet's address was changed | Not Executed |
| SYNC-TC-06 | ASM Visit is blocked offline on an unverified outlet | Passed |
| SYNC-TC-07 | Saved ASM Visit keeps the outlet's server ID on the phone | Failed |
| SYNC-TC-08 | Visit saved offline syncs once back online | Not Executed |
| SYNC-TC-10 | Failed sync can be retried without duplicates | Not Executed |
| API-TC-02 | ASM Visit request carries the outlet ID | Failed |
| API-TC-05 | ASM Visit request matches the visit entered | Passed |
| API-TC-06 | ASM Visit reply names the correct outlet | Passed |
| VERIFIED-TC-03 | ASM Visit opens with the correct outlet details | Passed |

## 6. Outlet Creation Verification

Outlet 443631 was saved with every entered detail: category, billing name, ward, city and tole included. The server returned its ID (443631) and the app stored it. Normal outlet creation is not the source of the missing details.

## 7. Floor Stock and Order Verification

Both are blocked on unverified outlets with "Outlet not verified". The Floor Stock form was seen to open on a verified outlet, but no screenshot was kept (VERIFIED-TC-01). Nothing was saved, so live stock and order sync is Not Executed.

## 8. ASM Visit Verification

Blocked on the unverified outlet, online and offline. On verified outlet 443597 the form opens with the correct name and address. One visit was saved and synced: visit 445379, linked to 443597.

## 9. Synchronization Investigation

An ASM Visit was saved on verified outlet 443597 with the network off (SYNC-TC-07).

- Expected: the saved row holds outlet server ID 443597.
- Actual: it holds `SERVERID = 0`. Only the phone's local outlet ID (949) was kept.

So the server ID is lost before any sync starts. The test row was then removed by restoring a backup, and it was never sent to UAT.

A second visit was then saved online and synced (SYNC-TC-02):

| Check | Before sync | After sync |
|---|---|---|
| Outlets named Ashish Shop Testing | 1 (443597, verified) | 1 (443597, verified) |
| Unverified outlets | 214, newest 443631 | 214, newest 443631 |
| Visits today | 0 | 1, on this outlet |

The outlet's details were identical on the phone and the server. This is the case where matching works, so the duplicate bug was **not reproduced**.

The app also renumbers its local outlet IDs at each sync. Outlet 443597 was local ID 949 before and 947 after, and 949 now belongs to 443631. The saved visit still holds 949, so the local ID is not safe for linking records.

## 10. Duplicate Outlet Investigation

| Outlet | Result |
|---|---|
| 433109 | Created by Floor Stock sync. No other outlet with this name found |
| 433115 | Created by Floor Stock sync. Likely copy of verified 217032; phone differs by one digit |
| 217032 | The verified original. The order of 2083-5-7 is on copy 433115 instead |
| 433313 | Copy of 433312, created 11 minutes later by the same user. Creation route not seen in the audit log |
| 422311 | Created by ASM Visit sync. Possible duplicate of 20379, not confirmed |

There are 17 likely copies in total, giving 19 pairs because two of them match two older outlets. In 14 pairs the name and phone match but the address text differs.

## 11. Missing Outlet Details Investigation

| Pattern of blank fields | Outlets | Created by |
|---|---|---|
| Matches Floor Stock sync | 77 | SE 28, SO 49 |
| Matches ASM Visit sync | 6 | ASM 6 |

The fields that are blank are the ones the activity messages have no place for. The pattern was checked against the audit log for 433109, 433115 and 422311; for the other 80 the route is inferred. No clear original was found for 66 of the 83.

## 12. API Findings

| Suspected behaviour | Result | Source |
|---|---|---|
| Floor Stock sends `outletid = 0` | Supported | App code; live request not captured |
| ASM Visit sends the visit's local ID, not the outlet's server ID | Confirmed: `outletid` 0, `ServerId` 1 | Live request, API-TC-02 |
| Only basic outlet details are sent | Confirmed for ASM Visit; supported for stock and orders | Live request; app code |
| The server finds the outlet without an ID | Confirmed for ASM Visit with unchanged details | Live response `OID` 443597 |
| Category, billing name, city, ward, tole missing | Confirmed on the outlets; the messages have no field for them | UAT data and app code |
| Activity sync creates unverified outlets | Confirmed for 433109, 433115, 422311 | Audit log |
| It creates them because no match is found | Likely, not confirmed | Needs SYNC-TC-05 or backend code |

## 13. Root Cause Analysis

| Source | Role in the problem | Confidence |
|---|---|---|
| Mobile app ID mapping | The outlet's server ID is not sent | Confirmed for ASM Visit; high for stock and orders |
| Incomplete messages | New outlets have blank details | High |
| Backend | Creates an outlet during stock or visit sync instead of rejecting it | High that it creates; matching rule unknown |

Likely sequence: the activity is sent without an outlet ID, the backend looks for the outlet by its details. If they match, the activity goes to the right outlet (seen live). If not, it probably creates a new unverified outlet holding that activity (not seen live). Changed address text is a possible trigger, not a proven one.

## 14. Screenshots and Evidence References

- [Test cases with screenshots](HLD-8384-240_Test_Cases.docx)
- [Test cases, spreadsheet](HLD-8384-240_Test_Cases.xlsx)
- `SE/` and `ASM/`: creation and blocked activities
- `Sync/`: offline block, offline save, saved row, live save and sync
- `API/`: creation and ASM Visit requests and responses, message fields
- `Duplicate-Outlets/`: 19 pairs, and the named outlets
- `Verified-Outlet-Comparison/`: ASM Visit form on 443597

Audit log screenshots are not copied here because they show personal data.

## 15. Failed Test Cases

| ID | Failure |
|---|---|
| SYNC-TC-07 | The record holds server ID 0. Seen in two separate visits. |
| API-TC-02 | outletid is 0. ServerId is 1, which is the visit's own local ID. |
| DATA-TC-01 | Created by the Floor Stock request. Category is empty. It has 1 stock record. No other outlet with this name was found. |
| DATA-TC-02 | Created by the Floor Stock request. Same name (one extra space), owner and address as verified 217032; one phone digit differs. Category is empty. Likely a copy. |
| DATA-TC-03 | Created by the ASM Visit request. Category is empty. Same name as 20379 with a near-same owner, but a different phone and address, so a duplicate is possible and not confirmed. |
| DATA-TC-04 | Same name, phone, owner and user as 433312, created 11 minutes later with a longer address. Category is empty. Creation source was not seen in the audit log. |
| DATA-TC-05 | The order of 2083-5-7 is on 433115. 217032 has no order on that date; its newest order is 2083-2-21. |
| DATA-TC-06 | 83 of 214 are incomplete. 77 fit the Floor Stock pattern and 6 fit the ASM Visit pattern. 17 are likely copies of older verified outlets. |

## 16. Pending Tests

| ID | Test | Status |
|---|---|---|
| OUTLET-TC-02 | Create a new outlet as ASM | Not Executed |
| OUTLET-TC-03 | Save is stopped when a mandatory field is empty | Not Executed |
| OUTLET-TC-05 | Phone number length limits | Not Executed |
| OUTLET-TC-08 | Creating the same outlet twice is prevented | Not Executed |
| SE-TC-02 | Floor Stock cannot be saved on an unverified outlet | Blocked |
| ASM-TC-03 | ASM Visit cannot be saved on an unverified outlet | Blocked |
| SYNC-TC-05 | Sync after the outlet's address was changed | Not Executed |
| SYNC-TC-08 | Visit saved offline syncs once back online | Not Executed |
| SYNC-TC-09 | Outlet created offline syncs as one outlet | Not Executed |
| SYNC-TC-10 | Failed sync can be retried without duplicates | Not Executed |
| API-TC-01 | Floor Stock request carries the outlet ID | Not Executed |
| API-TC-03 | Order request carries the outlet ID | Not Executed |
| API-TC-04 | Floor Stock request is complete | Not Executed |
| API-TC-07 | Server rejects an activity on an unverified outlet | Blocked |
| VERIFIED-TC-01 | Floor Stock opens on a verified outlet | Not Executed |
| VERIFIED-TC-02 | Take Orders opens on a verified outlet | Not Executed |
| VERIFIED-TC-04 | Floor Stock sync keeps the outlet and adds no duplicate | Not Executed |
| VERIFIED-TC-05 | Order sync keeps the outlet and adds no duplicate | Not Executed |

SE tests need an SE sign-in. Tests that save a UAT record need approval first. Blocked tests need developer access.

## 17. Developer Recommendations

1. App: save and send the outlet's server ID with every stock, order and visit.
2. Backend: stock, order and visit APIs must never create an outlet. Return an error if the outlet is unknown.
3. Backend: reject activities on unverified outlets, so the rule does not depend on the app alone.
4. App: for an outlet created offline, sync the outlet first, then send its activities with the returned ID.
5. Data: review the 83 incomplete outlets, and merge confirmed copies with their stock and orders into the originals.

## 18. Final QA Status

**FAIL.** 54 test cases: 28 Passed, 8 Failed, 3 Blocked, 15 Not Executed.
