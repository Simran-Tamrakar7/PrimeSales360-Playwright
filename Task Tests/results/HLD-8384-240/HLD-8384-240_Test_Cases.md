# HLD-8384-240 Test Cases

**Task:** QA-HLD-8384-240, Verify Unverified Outlet Creation and Access Across User Roles  
**App:** Prime Sales Android 9.9 / PrimeSales360 UAT  
**Roles:** SE and ASM only. SO is excluded.  
**Executed:** 28 December 2026

Results come only from tests that were run. Everything else is Not Executed or Blocked. Evidence paths are relative to this folder. Red boxes were added to screenshots to show the button that was tapped. The phone number and owner of outlet 443597 are masked.

## 1. Outlet Creation

### OUTLET-TC-01 – Create a new outlet as SE

**Test Type:** Functional  
**Role:** SE  
**Status:** Passed

**Preconditions:**

- Signed in as SE and checked in.
- Device is online and location is on.

**Description:** An SE can create an outlet, and it starts as Not Verified.

**Steps to Reproduce:**

1. Open the Area tab and tap Search All Shops.
2. Search for a name that does not exist.
3. Tap Create Shop and confirm with Proceed.
4. Fill in every field. Use a secondary phone if there is no PAN.
5. Tap Save.

**Expected Result:** The outlet is saved, gets a server ID and is Not Verified.

**Actual Result:** Outlet 443631 was saved and is Not Verified.

**Attachment:**

- [SE/SE-01-create-outlet-form.png](SE/SE-01-create-outlet-form.png)
- [SE/SE-02-outlet-443631-created-unverified.png](SE/SE-02-outlet-443631-created-unverified.png)
- [API/API-01-create-outlet-request-response.md](API/API-01-create-outlet-request-response.md)

### OUTLET-TC-02 – Create a new outlet as ASM

**Test Type:** Functional  
**Role:** ASM  
**Status:** Not Executed

**Preconditions:**

- Signed in as ASM and checked in.
- Lead has confirmed whether ASM may create outlets.

**Description:** Outlet creation for ASM follows the agreed permission.

**Steps to Reproduce:**

1. Open the Area tab and tap Search All Shops.
2. Search for a name that does not exist.
3. Tap Create Shop and confirm with Proceed.
4. Fill in every field and tap Save.

**Expected Result:** If permitted, the outlet is saved as Not Verified. If not, Create Shop is not offered.

**Actual Result:** Not completed. The app offers Create Shop and asks for confirmation; it was cancelled there. Needs approval to save a UAT record.

**Attachment:**

- [ASM/ASM-04-create-shop-offered.png](ASM/ASM-04-create-shop-offered.png)
- [ASM/ASM-05-create-shop-confirm.png](ASM/ASM-05-create-shop-confirm.png)

### OUTLET-TC-03 – Save is stopped when a mandatory field is empty

**Test Type:** Negative  
**Role:** SE  
**Status:** Not Executed

**Preconditions:**

- Signed in as SE and checked in.

**Description:** The outlet form checks mandatory fields.

**Steps to Reproduce:**

1. Open the Area tab and tap Search All Shops.
2. Search for a name that does not exist.
3. Tap Create Shop and confirm with Proceed.
4. Fill in every field except the outlet name.
5. Tap Save.
6. Repeat for owner, phone, category and address.

**Expected Result:** The outlet is not saved, and a message names the empty field.

**Actual Result:** To be updated after testing.

**Attachment:**

- Screenshot of each message

### OUTLET-TC-04 – Save is stopped when the PAN is empty

**Test Type:** Negative  
**Role:** SE  
**Status:** Passed

**Preconditions:**

- Signed in as SE and checked in.

**Description:** An outlet needs a PAN, or a secondary phone when that option is chosen.

**Steps to Reproduce:**

1. Open the Area tab and tap Search All Shops.
2. Search for a name that does not exist.
3. Tap Create Shop and confirm with Proceed.
4. Fill in the other fields. Keep the switch on PAN Number and leave it empty.
5. Tap Save.

**Expected Result:** The outlet is not saved, and a message asks for the PAN.

**Actual Result:** The message "Pan No. cannot be empty." appeared and the form stayed open.

**Attachment:**

- [SE/SE-06-pan-empty-message.png](SE/SE-06-pan-empty-message.png)

### OUTLET-TC-05 – Phone number length limits

**Test Type:** Data Validation  
**Role:** SE  
**Status:** Not Executed

**Preconditions:**

- Signed in as SE and checked in.

**Description:** Only a valid 10-digit phone number is accepted.

**Steps to Reproduce:**

1. Open the Area tab and tap Search All Shops.
2. Search for a name that does not exist.
3. Tap Create Shop and confirm with Proceed.
4. Fill in the other fields.
5. Enter a 9-digit phone and tap Save.
6. Try an 11-digit phone and tap Save.

**Expected Result:** 9 and 11 digits are rejected with a clear message.

**Actual Result:** To be updated after testing.

**Attachment:**

- Screenshot of each message

### OUTLET-TC-06 – All outlet details are saved on the web

**Test Type:** Data Validation  
**Role:** SE  
**Status:** Passed

**Preconditions:**

- Outlet 443631 was created with every field except PAN filled in.

**Description:** No entered detail is lost during normal creation.

**Steps to Reproduce:**

1. On the web, open the New Outlet Created (Non-Verified) list and search the outlet name.
2. Compare billing name, category, sub category, phone, address, province, district, municipality, ward, city and tole with the values entered.

**Expected Result:** Every value matches what was entered.

**Actual Result:** All values match. The app changed the letter case of the name. PAN was left empty on purpose.

**Attachment:**

- [API/API-01-create-outlet-request-response.md](API/API-01-create-outlet-request-response.md)
- Web record of outlet 443631 (no screenshot)

### OUTLET-TC-07 – New outlet appears in the Non-Verified list

**Test Type:** Functional  
**Role:** SE  
**Status:** Passed

**Preconditions:**

- Outlet 443631 is Not Verified.

**Description:** A new outlet is waiting for verification on the web.

**Steps to Reproduce:**

1. On the web, open the New Outlet Created (Non-Verified) list and search the outlet name.

**Expected Result:** The outlet is listed as Not Verified.

**Actual Result:** 443631 is on page 22 of the list as Not Verified.

**Attachment:**

- Web list data for outlet 443631 (no screenshot)

### OUTLET-TC-08 – Creating the same outlet twice is prevented

**Test Type:** Negative  
**Role:** SE  
**Status:** Not Executed

**Preconditions:**

- Signed in as SE and checked in.
- A QA outlet with a known name, phone and address exists.

**Description:** The app or server warns about a duplicate outlet.

**Steps to Reproduce:**

1. Open the Area tab and tap Search All Shops.
2. Search for a name that does not exist, then tap Create Shop and Proceed.
3. Enter the same name, phone, owner and address as the QA outlet.
4. Tap Save.
5. On the web, open the New Outlet Created (Non-Verified) list and search the outlet name.

**Expected Result:** A duplicate warning appears and no second outlet is created without a clear decision.

**Actual Result:** To be updated after testing. Needs approval to save a UAT record.

**Attachment:**

- Screenshot, outlet IDs

## 2. SE: Unverified Outlet Activities

### SE-TC-01 – Floor Stock is blocked on an unverified outlet (SE)

**Test Type:** Negative  
**Role:** SE  
**Status:** Passed

**Preconditions:**

- Signed in as SE and checked in.
- Outlet 443631 is Not Verified.

**Description:** SE cannot open Floor Stock before the outlet is verified.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Qa-auto Hld-8384-240" and open the outlet.
4. Tap Floor Stock.

**Expected Result:** "Outlet not verified" is shown and the activity does not open.

**Actual Result:** "Outlet not verified" appeared and the activity did not open.

**Attachment:**

- [SE/SE-03-floor-stock-blocked.png](SE/SE-03-floor-stock-blocked.png)

### SE-TC-02 – Floor Stock cannot be saved on an unverified outlet

**Test Type:** Negative  
**Role:** SE  
**Status:** Blocked

**Preconditions:**

- Signed in as SE and checked in.
- Outlet 443631 is Not Verified.

**Description:** No stock record can be saved before verification.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Qa-auto Hld-8384-240" and open the outlet.
4. Tap Floor Stock.
5. Enter a quantity and tap Save.

**Expected Result:** The stock cannot be saved.

**Actual Result:** Cannot be run in the app: the form does not open, so Save cannot be reached. See API-TC-07 for the server check.

**Attachment:**

- [SE/SE-03-floor-stock-blocked.png](SE/SE-03-floor-stock-blocked.png)

### SE-TC-03 – Take Orders is blocked on an unverified outlet (SE)

**Test Type:** Negative  
**Role:** SE  
**Status:** Passed

**Preconditions:**

- Signed in as SE and checked in.
- Outlet 443631 is Not Verified.

**Description:** SE cannot open Take Orders before the outlet is verified.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Qa-auto Hld-8384-240" and open the outlet.
4. Tap Take Orders.

**Expected Result:** "Outlet not verified" is shown and the activity does not open.

**Actual Result:** "Outlet not verified" appeared and the activity did not open.

**Attachment:**

- [SE/SE-04-take-orders-blocked.png](SE/SE-04-take-orders-blocked.png)

### SE-TC-04 – Other Visit is blocked on an unverified outlet (SE)

**Test Type:** Negative  
**Role:** SE  
**Status:** Passed

**Preconditions:**

- Signed in as SE and checked in.
- Outlet 443631 is Not Verified.

**Description:** SE cannot open Other Visit before the outlet is verified.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Qa-auto Hld-8384-240" and open the outlet.
4. Tap Other Visit.

**Expected Result:** "Outlet not verified" is shown and the activity does not open.

**Actual Result:** "Outlet not verified" appeared and the activity did not open.

**Attachment:**

- [SE/SE-05-other-blocked.png](SE/SE-05-other-blocked.png)

### SE-TC-05 – Display is blocked on an unverified outlet (SE)

**Test Type:** Negative  
**Role:** SE  
**Status:** Passed

**Preconditions:**

- Signed in as SE and checked in.
- Outlet 443631 is Not Verified.

**Description:** SE cannot open Display before the outlet is verified.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Qa-auto Hld-8384-240" and open the outlet.
4. Tap Display.

**Expected Result:** "Outlet not verified" is shown and the activity does not open.

**Actual Result:** "Outlet not verified" appeared and the activity did not open.

**Attachment:**

- [SE/SE-05-display-blocked.png](SE/SE-05-display-blocked.png)

### SE-TC-06 – Agreement is blocked on an unverified outlet (SE)

**Test Type:** Negative  
**Role:** SE  
**Status:** Passed

**Preconditions:**

- Signed in as SE and checked in.
- Outlet 443631 is Not Verified.

**Description:** SE cannot open Agreement before the outlet is verified.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Qa-auto Hld-8384-240" and open the outlet.
4. Tap Agreement.

**Expected Result:** "Outlet not verified" is shown and the activity does not open.

**Actual Result:** "Outlet not verified" appeared and the activity did not open.

**Attachment:**

- [SE/SE-05-agreement-blocked.png](SE/SE-05-agreement-blocked.png)

### SE-TC-07 – Placement/Dispatch is blocked on an unverified outlet (SE)

**Test Type:** Negative  
**Role:** SE  
**Status:** Passed

**Preconditions:**

- Signed in as SE and checked in.
- Outlet 443631 is Not Verified.

**Description:** SE cannot open Placement/Dispatch before the outlet is verified.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Qa-auto Hld-8384-240" and open the outlet.
4. Tap Placement/Dispatch.

**Expected Result:** "Outlet not verified" is shown and the activity does not open.

**Actual Result:** "Outlet not verified" appeared and the activity did not open.

**Attachment:**

- [SE/SE-05-placement-blocked.png](SE/SE-05-placement-blocked.png)

### SE-TC-08 – Giveaway is blocked on an unverified outlet (SE)

**Test Type:** Negative  
**Role:** SE  
**Status:** Passed

**Preconditions:**

- Signed in as SE and checked in.
- Outlet 443631 is Not Verified.

**Description:** SE cannot open Giveaway before the outlet is verified.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Qa-auto Hld-8384-240" and open the outlet.
4. Tap Giveaway.

**Expected Result:** "Outlet not verified" is shown and the activity does not open.

**Actual Result:** "Outlet not verified" appeared and the activity did not open.

**Attachment:**

- [SE/SE-05-giveaway-blocked.png](SE/SE-05-giveaway-blocked.png)

### SE-TC-09 – Issue Ticket is blocked on an unverified outlet (SE)

**Test Type:** Negative  
**Role:** SE  
**Status:** Passed

**Preconditions:**

- Signed in as SE and checked in.
- Outlet 443631 is Not Verified.

**Description:** SE cannot open Issue Ticket before the outlet is verified.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Qa-auto Hld-8384-240" and open the outlet.
4. Tap Issue Ticket.

**Expected Result:** "Outlet not verified" is shown and the activity does not open.

**Actual Result:** "Outlet not verified" appeared and the activity did not open.

**Attachment:**

- [SE/SE-05-ticket-blocked.png](SE/SE-05-ticket-blocked.png)

## 3. ASM: Unverified Outlet Activities

### ASM-TC-01 – Unverified outlet is clearly marked for ASM

**Test Type:** Functional  
**Role:** ASM  
**Status:** Passed

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443631 is Not Verified.

**Description:** ASM can see that an outlet is not verified.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Qa-auto Hld-8384-240" and open the outlet.

**Expected Result:** The outlet page shows the unverified mark.

**Actual Result:** The outlet is in the ASM list, and its page shows a red cross.

**Attachment:**

- [ASM/ASM-01-unverified-outlet-in-list.png](ASM/ASM-01-unverified-outlet-in-list.png)
- [ASM/ASM-02-asm-visit-blocked.png](ASM/ASM-02-asm-visit-blocked.png)

### ASM-TC-02 – Asm Visit is blocked on an unverified outlet (ASM)

**Test Type:** Negative  
**Role:** ASM  
**Status:** Passed

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443631 is Not Verified.

**Description:** ASM cannot open Asm Visit before the outlet is verified.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Qa-auto Hld-8384-240" and open the outlet.
4. Tap Asm Visit.

**Expected Result:** "Outlet not verified" is shown and the activity does not open.

**Actual Result:** "Outlet not verified" appeared and the activity did not open.

**Attachment:**

- [ASM/ASM-02-asm-visit-blocked.png](ASM/ASM-02-asm-visit-blocked.png)

### ASM-TC-03 – ASM Visit cannot be saved on an unverified outlet

**Test Type:** Negative  
**Role:** ASM  
**Status:** Blocked

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443631 is Not Verified.

**Description:** No ASM Visit can be saved before verification.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Qa-auto Hld-8384-240" and open the outlet.
4. Tap Asm Visit.
5. Enter remarks and tap Save.

**Expected Result:** The visit cannot be saved.

**Actual Result:** Cannot be run in the app: the form does not open, so Save cannot be reached. See API-TC-07 for the server check.

**Attachment:**

- [ASM/ASM-02-asm-visit-blocked.png](ASM/ASM-02-asm-visit-blocked.png)

### ASM-TC-04 – Other Visit is blocked on an unverified outlet (ASM)

**Test Type:** Negative  
**Role:** ASM  
**Status:** Passed

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443631 is Not Verified.

**Description:** ASM cannot open Other Visit before the outlet is verified.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Qa-auto Hld-8384-240" and open the outlet.
4. Tap Other Visit.

**Expected Result:** "Outlet not verified" is shown and the activity does not open.

**Actual Result:** "Outlet not verified" appeared and the activity did not open.

**Attachment:**

- [ASM/ASM-06-other-blocked.png](ASM/ASM-06-other-blocked.png)

### ASM-TC-05 – Display is blocked on an unverified outlet (ASM)

**Test Type:** Negative  
**Role:** ASM  
**Status:** Passed

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443631 is Not Verified.

**Description:** ASM cannot open Display before the outlet is verified.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Qa-auto Hld-8384-240" and open the outlet.
4. Tap Display.

**Expected Result:** "Outlet not verified" is shown and the activity does not open.

**Actual Result:** "Outlet not verified" appeared and the activity did not open.

**Attachment:**

- [ASM/ASM-06-display-blocked.png](ASM/ASM-06-display-blocked.png)

### ASM-TC-06 – Agreement is blocked on an unverified outlet (ASM)

**Test Type:** Negative  
**Role:** ASM  
**Status:** Passed

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443631 is Not Verified.

**Description:** ASM cannot open Agreement before the outlet is verified.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Qa-auto Hld-8384-240" and open the outlet.
4. Tap Agreement.

**Expected Result:** "Outlet not verified" is shown and the activity does not open.

**Actual Result:** "Outlet not verified" appeared and the activity did not open.

**Attachment:**

- [ASM/ASM-06-agreement-blocked.png](ASM/ASM-06-agreement-blocked.png)

### ASM-TC-07 – Issue Ticket is blocked on an unverified outlet (ASM)

**Test Type:** Negative  
**Role:** ASM  
**Status:** Passed

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443631 is Not Verified.

**Description:** ASM cannot open Issue Ticket before the outlet is verified.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Qa-auto Hld-8384-240" and open the outlet.
4. Tap Issue Ticket.

**Expected Result:** "Outlet not verified" is shown and the activity does not open.

**Actual Result:** "Outlet not verified" appeared and the activity did not open.

**Attachment:**

- [ASM/ASM-06-ticket-blocked.png](ASM/ASM-06-ticket-blocked.png)

### ASM-TC-08 – ASM has no Floor Stock or Take Orders button

**Test Type:** Functional  
**Role:** ASM  
**Status:** Passed

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443631 is Not Verified.

**Description:** ASM sees only the activities for the ASM role.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Qa-auto Hld-8384-240" and open the outlet.
4. Read the full Our Services list.

**Expected Result:** Floor Stock and Take Orders are not shown.

**Actual Result:** The list has Other Visit, Display, Agreement, Dashboard, Asm Visit and Issue Ticket only.

**Attachment:**

- [ASM/ASM-02-asm-visit-blocked.png](ASM/ASM-02-asm-visit-blocked.png)

### ASM-TC-09 – Unverified outlet is not offered for a Distributor Order

**Test Type:** Negative  
**Role:** ASM  
**Status:** Passed

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443631 is Not Verified.

**Description:** An unverified outlet cannot be chosen under Distributor or Depot.

**Steps to Reproduce:**

1. Open the Depot tab.
2. Open Distributor and look for the outlet.
3. Go back, open Depot and look for the outlet.

**Expected Result:** The outlet is in neither list.

**Actual Result:** 443631 is in neither list. The order form itself was not opened.

**Attachment:**

- [ASM/ASM-03-distributor-depot-menu.png](ASM/ASM-03-distributor-depot-menu.png) (menu only)

## 4. Mobile Synchronization

### SYNC-TC-01 – New outlet receives its server ID

**Test Type:** Integration  
**Role:** SE  
**Status:** Passed

**Preconditions:**

- Signed in as SE and checked in.
- Device is online.

**Description:** The phone stores the outlet ID returned by the server.

**Steps to Reproduce:**

1. Open the Area tab and tap Search All Shops.
2. Search for a name that does not exist.
3. Tap Create Shop and confirm with Proceed.
4. Fill in every field and tap Save.
5. Check the server reply and the outlet's server ID on the phone.

**Expected Result:** The reply holds a new outlet ID, and the phone stores the same ID.

**Actual Result:** The server returned ID 443631 and the phone stored it.

**Attachment:**

- [API/API-01-create-outlet-request-response.md](API/API-01-create-outlet-request-response.md)

### SYNC-TC-02 – Synced ASM Visit is linked to the original outlet

**Test Type:** Integration  
**Role:** ASM  
**Status:** Passed

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443597 is Verified.

**Description:** A visit reaches the outlet it was made on.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Ashish Shop Testing" and open the outlet.
4. Tap Asm Visit, enter remarks and tap Save.
5. Go to the Home tab.
6. Tap Sync Your Data and wait until every item is ticked.
7. On the web, open the ASM visit report for today.

**Expected Result:** The visit is on outlet 443597.

**Actual Result:** Visit 445379 is linked to outlet 443597.

**Attachment:**

- [Sync/SYNC-03-visit-saved-online.png](Sync/SYNC-03-visit-saved-online.png)
- [Sync/SYNC-04-sync-complete.png](Sync/SYNC-04-sync-complete.png)
- [API/API-03-asm-visit-live-request-response.md](API/API-03-asm-visit-live-request-response.md)

### SYNC-TC-03 – ASM Visit sync does not create another outlet

**Test Type:** Integration  
**Role:** ASM  
**Status:** Passed

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443597 is Verified.
- Outlet details are the same on the phone and the server.

**Description:** Syncing a visit does not add an outlet.

**Steps to Reproduce:**

1. Note how many outlets have this name, and how many are Not Verified.
2. Open the Area tab.
3. Tap Search All Shops.
4. Search for "Ashish Shop Testing" and open the outlet.
5. Save an ASM Visit.
6. Go to the Home tab.
7. Tap Sync Your Data and wait until every item is ticked.
8. Check both counts again.

**Expected Result:** Both counts stay the same.

**Actual Result:** One outlet with this name before and after. 214 unverified outlets before and after.

**Attachment:**

- [API/API-03-asm-visit-live-request-response.md](API/API-03-asm-visit-live-request-response.md)
- Web list data (no screenshot)

### SYNC-TC-04 – Outlet details are unchanged after an ASM Visit sync

**Test Type:** Data Validation  
**Role:** ASM  
**Status:** Passed

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443597 is Verified.

**Description:** Syncing a visit does not blank or change outlet details.

**Steps to Reproduce:**

1. Note all details of outlet 443597.
2. Open the Area tab.
3. Tap Search All Shops.
4. Search for "Ashish Shop Testing" and open the outlet.
5. Save an ASM Visit.
6. Go to the Home tab.
7. Tap Sync Your Data and wait until every item is ticked.
8. Compare all details again.

**Expected Result:** All outlet details are unchanged.

**Actual Result:** All details held on the phone are the same after sync, including category, billing name, ward, city and tole. Only the phone's own local ID changed, from 949 to 947.

**Attachment:**

- App database compared before and after sync (no file saved)

### SYNC-TC-05 – Sync after the outlet's address was changed

**Test Type:** Integration  
**Role:** ASM  
**Status:** Not Executed

**Preconditions:**

- Signed in as ASM and checked in.
- A verified QA outlet is available for editing.

**Description:** A visit still reaches the right outlet when the phone holds old details.

**Steps to Reproduce:**

1. Turn the network off and save an ASM Visit on the QA outlet.
2. On the web, change the outlet's address.
3. Turn the network on.
4. Go to the Home tab.
5. Tap Sync Your Data and wait until every item is ticked.
6. Search the outlet name on the web.

**Expected Result:** The visit is on the original outlet and no new outlet is created.

**Actual Result:** To be updated after testing. Needs approval to edit a UAT outlet and save a visit.

**Attachment:**

- Outlet IDs, request and response

### SYNC-TC-06 – ASM Visit is blocked offline on an unverified outlet

**Test Type:** Negative  
**Role:** ASM  
**Status:** Passed

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443631 is Not Verified.
- Network is off.

**Description:** The check does not depend on the network.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Qa-auto Hld-8384-240" and open the outlet.
4. Tap Asm Visit.

**Expected Result:** "Outlet not verified" is shown and the form does not open.

**Actual Result:** "Outlet not verified" appeared and the form did not open.

**Attachment:**

- [Sync/SYNC-01-offline-asm-visit-unverified.png](Sync/SYNC-01-offline-asm-visit-unverified.png)

### SYNC-TC-07 – Saved ASM Visit keeps the outlet's server ID on the phone

**Test Type:** Data Validation  
**Role:** ASM  
**Status:** Failed

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443597 is Verified.

**Description:** The visit record on the phone points to the correct outlet.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Ashish Shop Testing" and open the outlet.
4. Tap Asm Visit, enter remarks and tap Save.
5. Before syncing, read the visit record in the app database.

**Expected Result:** The record holds outlet server ID 443597.

**Actual Result:** The record holds server ID 0. Seen in two separate visits.

**Attachment:**

- [Sync/SYNC-02-offline-asm-visit-saved-locally.png](Sync/SYNC-02-offline-asm-visit-saved-locally.png)
- [Sync/SYNC-02-local-row.json](Sync/SYNC-02-local-row.json)

### SYNC-TC-08 – Visit saved offline syncs once back online

**Test Type:** Integration  
**Role:** ASM  
**Status:** Not Executed

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443597 is Verified.
- Network is off.

**Description:** Offline work reaches the server.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Ashish Shop Testing" and open the outlet.
4. Save an ASM Visit.
5. Turn the network on.
6. Go to the Home tab.
7. Tap Sync Your Data and wait until every item is ticked.
8. Check today's ASM visit report.

**Expected Result:** The visit appears once, on outlet 443597.

**Actual Result:** Not completed. An offline visit was saved on the phone, then removed before going online. Needs approval to save a UAT record.

**Attachment:**

- [Sync/SYNC-02-offline-asm-visit-saved-locally.png](Sync/SYNC-02-offline-asm-visit-saved-locally.png) (offline save only)

### SYNC-TC-09 – Outlet created offline syncs as one outlet

**Test Type:** Integration  
**Role:** SE  
**Status:** Not Executed

**Preconditions:**

- Signed in as SE and checked in.
- Network is off.

**Description:** Offline creation gives one complete outlet.

**Steps to Reproduce:**

1. Open the Area tab and tap Search All Shops.
2. Search for a name that does not exist.
3. Tap Create Shop and confirm with Proceed.
4. Fill in every field and tap Save.
5. Turn the network on.
6. Go to the Home tab.
7. Tap Sync Your Data and wait until every item is ticked.
8. On the web, open the New Outlet Created (Non-Verified) list and search the outlet name.

**Expected Result:** One outlet exists, with all details.

**Actual Result:** To be updated after testing. Needs approval to save a UAT record.

**Attachment:**

- Outlet ID, screenshot

### SYNC-TC-10 – Failed sync can be retried without duplicates

**Test Type:** Integration  
**Role:** ASM  
**Status:** Not Executed

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443597 is Verified.

**Description:** A sync that fails halfway can be repeated safely.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Ashish Shop Testing" and open the outlet.
4. Save an ASM Visit.
5. Go to the Home tab.
6. Tap Sync Your Data and turn the network off during the sync.
7. Turn the network on and sync again.
8. Check today's ASM visit report and the outlet list.

**Expected Result:** The app reports the failure. After the retry there is one visit and no new outlet.

**Actual Result:** To be updated after testing. Needs approval to save a UAT record.

**Attachment:**

- Screenshots, request and response

## 5. API and Data Validation

### API-TC-01 – Floor Stock request carries the outlet ID

**Test Type:** API  
**Role:** SE  
**Status:** Not Executed

**Preconditions:**

- Signed in as SE and checked in.
- Outlet 443597 is Verified.

**Description:** The Floor Stock request identifies the outlet by its server ID.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Ashish Shop Testing" and open the outlet.
4. Tap Floor Stock, enter a quantity and tap Save.
5. Go to the Home tab.
6. Tap Sync Your Data and wait until every item is ticked.
7. Read the request to ktm/retailing/stocks.

**Expected Result:** outletid is 443597.

**Actual Result:** No live request captured. The app code suggests outletid is sent as 0. Needs approval to save a UAT record.

**Attachment:**

- [API/API-02-stock-and-visit-message-fields.md](API/API-02-stock-and-visit-message-fields.md) (code reading only)

### API-TC-02 – ASM Visit request carries the outlet ID

**Test Type:** API  
**Role:** ASM  
**Status:** Failed

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443597 is Verified.

**Description:** The ASM Visit request identifies the outlet by its server ID.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Ashish Shop Testing" and open the outlet.
4. Save an ASM Visit.
5. Go to the Home tab.
6. Tap Sync Your Data and wait until every item is ticked.
7. Read the request to store/asm/visit/report.

**Expected Result:** outletid is 443597.

**Actual Result:** outletid is 0. ServerId is 1, which is the visit's own local ID.

**Attachment:**

- [API/API-03-asm-visit-live-request-response.md](API/API-03-asm-visit-live-request-response.md)

### API-TC-03 – Order request carries the outlet ID

**Test Type:** API  
**Role:** SE  
**Status:** Not Executed

**Preconditions:**

- Signed in as SE and checked in.
- Outlet 443597 is Verified.

**Description:** The Order request identifies the outlet by its server ID.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Ashish Shop Testing" and open the outlet.
4. Tap Take Orders, enter a quantity and tap Save.
5. Go to the Home tab.
6. Tap Sync Your Data and wait until every item is ticked.
7. Read the request to ktm/qr/order.

**Expected Result:** outletid is 443597.

**Actual Result:** No live request captured. The app code suggests outletid is sent as 0. Needs approval to save a UAT record.

**Attachment:**

- [API/API-02-stock-and-visit-message-fields.md](API/API-02-stock-and-visit-message-fields.md) (code reading only)

### API-TC-04 – Floor Stock request is complete

**Test Type:** API  
**Role:** SE  
**Status:** Not Executed

**Preconditions:**

- Signed in as SE and checked in.
- Outlet 443597 is Verified.

**Description:** The request holds the stock entered and the outlet details the server needs.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Ashish Shop Testing" and open the outlet.
4. Save a Floor Stock record.
5. Go to the Home tab.
6. Tap Sync Your Data and wait until every item is ticked.
7. Compare the request with the values entered and the outlet's details.

**Expected Result:** All quantities match, and the outlet is fully identified.

**Actual Result:** To be updated after testing. Needs approval to save a UAT record.

**Attachment:**

- API request

### API-TC-05 – ASM Visit request matches the visit entered

**Test Type:** API  
**Role:** ASM  
**Status:** Passed

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443597 is Verified.

**Description:** The request holds what the user entered and the outlet details shown on the phone.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Ashish Shop Testing" and open the outlet.
4. Save an ASM Visit.
5. Go to the Home tab.
6. Tap Sync Your Data and wait until every item is ticked.
7. Compare the request with the visit and the outlet.

**Expected Result:** Remarks, time, outlet name, owner, phone and address all match.

**Actual Result:** All of these match. Category, billing name, ward, city and tole are not part of the request.

**Attachment:**

- [API/API-03-asm-visit-live-request-response.md](API/API-03-asm-visit-live-request-response.md)

### API-TC-06 – ASM Visit reply names the correct outlet

**Test Type:** API  
**Role:** ASM  
**Status:** Passed

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443597 is Verified.

**Description:** The server confirms which outlet it used.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Ashish Shop Testing" and open the outlet.
4. Save an ASM Visit.
5. Go to the Home tab.
6. Tap Sync Your Data and wait until every item is ticked.
7. Read the server's reply.

**Expected Result:** HTTP 200, success, and outlet ID 443597.

**Actual Result:** HTTP 200, success, visit ID 445379, outlet ID 443597.

**Attachment:**

- [API/API-03-asm-visit-live-request-response.md](API/API-03-asm-visit-live-request-response.md)

### API-TC-07 – Server rejects an activity on an unverified outlet

**Test Type:** API  
**Role:** SE / ASM  
**Status:** Blocked

**Preconditions:**

- Outlet 443631 is Not Verified.
- A test API client and test login are available from the developer.

**Description:** The rule is also enforced on the server, not only in the app.

**Steps to Reproduce:**

1. Send a Floor Stock request for outlet 443631.
2. Send an ASM Visit request for outlet 443631.
3. Check the outlet on the web.

**Expected Result:** Both requests are rejected and nothing is saved.

**Actual Result:** Cannot be run: the app stops the activity first, and no test API access is available.

**Attachment:**

- None

## 6. Duplicate and Incomplete Outlet Investigation

### DATA-TC-01 – Outlet 433109: creation source and details

**Test Type:** Data Validation  
**Role:** SE / ASM  
**Status:** Failed

**Preconditions:**

- Web access as administrator. View only.

**Description:** Checks existing outlet 433109. The status judges the existing data, not a new action.

**Steps to Reproduce:**

1. Open outlet 433109 on the web and note its details.
2. Search for outlets with the same name, phone or owner.
3. Check its stock and orders.
4. Check the audit log for how it was created.

**Expected Result:** Created through outlet creation, with full details and no duplicate.

**Actual Result:** Created by the Floor Stock request. Category is empty. It has 1 stock record. No other outlet with this name was found.

**Attachment:**

- [Duplicate-Outlets/DUP-02-named-examples.md](Duplicate-Outlets/DUP-02-named-examples.md)
- Database audit log (screenshots supplied by the tester; not copied because they show personal data)

### DATA-TC-02 – Outlet 433115: relationship with 217032

**Test Type:** Data Validation  
**Role:** SE / ASM  
**Status:** Failed

**Preconditions:**

- Web access as administrator. View only.

**Description:** Checks existing outlet 433115. The status judges the existing data, not a new action.

**Steps to Reproduce:**

1. Open outlet 433115 on the web and note its details.
2. Search for outlets with the same name, phone or owner.
3. Check its stock and orders.
4. Check the audit log for how it was created.
5. Compare it with outlet 217032.

**Expected Result:** It is a separate outlet with full details.

**Actual Result:** Created by the Floor Stock request. Same name (one extra space), owner and address as verified 217032; one phone digit differs. Category is empty. Likely a copy.

**Attachment:**

- [Duplicate-Outlets/DUP-02-named-examples.md](Duplicate-Outlets/DUP-02-named-examples.md)
- [Duplicate-Outlets/DUP-01-likely-copies.csv](Duplicate-Outlets/DUP-01-likely-copies.csv)
- Database audit log (screenshots supplied by the tester; not copied because they show personal data)

### DATA-TC-03 – Outlet 422311: creation source and details

**Test Type:** Data Validation  
**Role:** SE / ASM  
**Status:** Failed

**Preconditions:**

- Web access as administrator. View only.

**Description:** Checks existing outlet 422311. The status judges the existing data, not a new action.

**Steps to Reproduce:**

1. Open outlet 422311 on the web and note its details.
2. Search for outlets with the same name, phone or owner.
3. Check its stock and orders.
4. Check the audit log for how it was created.

**Expected Result:** Created through outlet creation, with full details and no duplicate.

**Actual Result:** Created by the ASM Visit request. Category is empty. Same name as 20379 with a near-same owner, but a different phone and address, so a duplicate is possible and not confirmed.

**Attachment:**

- [Duplicate-Outlets/DUP-02-named-examples.md](Duplicate-Outlets/DUP-02-named-examples.md)
- Database audit log (screenshots supplied by the tester; not copied because they show personal data)

### DATA-TC-04 – Outlet 433313: relationship with 433312

**Test Type:** Data Validation  
**Role:** SE / ASM  
**Status:** Failed

**Preconditions:**

- Web access as administrator. View only.

**Description:** Checks existing outlet 433313. The status judges the existing data, not a new action.

**Steps to Reproduce:**

1. Open outlet 433313 on the web and note its details.
2. Search for outlets with the same name, phone or owner.
3. Check its stock and orders.
4. Check the audit log for how it was created.
5. Compare it with outlet 433312.

**Expected Result:** It is a separate outlet with full details.

**Actual Result:** Same name, phone, owner and user as 433312, created 11 minutes later with a longer address. Category is empty. Creation source was not seen in the audit log.

**Attachment:**

- [Duplicate-Outlets/DUP-02-named-examples.md](Duplicate-Outlets/DUP-02-named-examples.md)
- [Duplicate-Outlets/DUP-01-likely-copies.csv](Duplicate-Outlets/DUP-01-likely-copies.csv)

### DATA-TC-05 – Outlet 217032: activities are on the original outlet

**Test Type:** Data Validation  
**Role:** SE / ASM  
**Status:** Failed

**Preconditions:**

- Web access as administrator. View only.

**Description:** Checks existing outlet 217032. The status judges the existing data, not a new action.

**Steps to Reproduce:**

1. Open outlets 217032 and 433115 on the web.
2. Compare the dates of their stock and orders.

**Expected Result:** Every activity for this shop is on verified outlet 217032.

**Actual Result:** The order of 2083-5-7 is on 433115. 217032 has no order on that date; its newest order is 2083-2-21.

**Attachment:**

- [Duplicate-Outlets/DUP-02-named-examples.md](Duplicate-Outlets/DUP-02-named-examples.md)

### DATA-TC-06 – Unverified outlets have complete details

**Test Type:** Data Validation  
**Role:** SE / ASM  
**Status:** Failed

**Preconditions:**

- Web access as administrator. View only.

**Description:** Checks existing data. View only.

**Steps to Reproduce:**

1. Read all outlets in the Non-Verified list.
2. Count those with missing category, billing name, ward, city or tole.
3. Compare the pattern of empty fields with outlets of known source.

**Expected Result:** No outlet has missing details.

**Actual Result:** 83 of 214 are incomplete. 77 fit the Floor Stock pattern and 6 fit the ASM Visit pattern. 17 are likely copies of older verified outlets.

**Attachment:**

- [Duplicate-Outlets/DUP-01-likely-copies.csv](Duplicate-Outlets/DUP-01-likely-copies.csv)
- [QA-REPORT.md](QA-REPORT.md), section 11

## 7. Verified Outlet Comparison

### VERIFIED-TC-01 – Floor Stock opens on a verified outlet

**Test Type:** Regression  
**Role:** SE  
**Status:** Not Executed

**Preconditions:**

- Signed in as SE and checked in.
- Outlet 443597 is Verified.

**Description:** The verification check does not block verified outlets.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Ashish Shop Testing" and open the outlet.
4. Tap Floor Stock.
5. Leave without saving.

**Expected Result:** The Floor Stock form opens.

**Actual Result:** Opened in an earlier check on another verified outlet, but no screenshot was kept. To be repeated with evidence.

**Attachment:**

- Screenshot needed

### VERIFIED-TC-02 – Take Orders opens on a verified outlet

**Test Type:** Regression  
**Role:** SE  
**Status:** Not Executed

**Preconditions:**

- Signed in as SE and checked in.
- Outlet 443597 is Verified.

**Description:** The verification check does not block verified outlets.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Ashish Shop Testing" and open the outlet.
4. Tap Take Orders.
5. Leave without saving.

**Expected Result:** The order form opens.

**Actual Result:** To be updated after testing.

**Attachment:**

- Screenshot needed

### VERIFIED-TC-03 – ASM Visit opens with the correct outlet details

**Test Type:** Regression  
**Role:** ASM  
**Status:** Passed

**Preconditions:**

- Signed in as ASM and checked in.
- Outlet 443597 is Verified.

**Description:** ASM Visit works on a verified outlet and shows the right shop.

**Steps to Reproduce:**

1. Open the Area tab.
2. Tap Search All Shops.
3. Search for "Ashish Shop Testing" and open the outlet.
4. Tap Asm Visit.
5. Compare the name and address with the outlet.

**Expected Result:** The form opens and shows the correct name and address.

**Actual Result:** The form opened with "Ashish Shop Testing" and "Kathmandu", as on the outlet.

**Attachment:**

- [Verified-Outlet-Comparison/VER-01-asm-visit-form-443597.png](Verified-Outlet-Comparison/VER-01-asm-visit-form-443597.png)

### VERIFIED-TC-04 – Floor Stock sync keeps the outlet and adds no duplicate

**Test Type:** Integration  
**Role:** SE  
**Status:** Not Executed

**Preconditions:**

- Signed in as SE and checked in.
- Outlet 443597 is Verified.

**Description:** Stock reaches the original outlet.

**Steps to Reproduce:**

1. Note how many outlets have this name.
2. Open the Area tab.
3. Tap Search All Shops.
4. Search for "Ashish Shop Testing" and open the outlet.
5. Save a Floor Stock record.
6. Go to the Home tab.
7. Tap Sync Your Data and wait until every item is ticked.
8. Check the outlet's stock and the number of outlets with this name.

**Expected Result:** The stock is on 443597 and no outlet is added.

**Actual Result:** To be updated after testing. Needs approval to save a UAT record.

**Attachment:**

- Outlet ID, stock ID, request and response

### VERIFIED-TC-05 – Order sync keeps the outlet and adds no duplicate

**Test Type:** Integration  
**Role:** SE  
**Status:** Not Executed

**Preconditions:**

- Signed in as SE and checked in.
- Outlet 443597 is Verified.

**Description:** An order reaches the original outlet.

**Steps to Reproduce:**

1. Note how many outlets have this name.
2. Open the Area tab.
3. Tap Search All Shops.
4. Search for "Ashish Shop Testing" and open the outlet.
5. Save an order.
6. Go to the Home tab.
7. Tap Sync Your Data and wait until every item is ticked.
8. Check the outlet's orders and the number of outlets with this name.

**Expected Result:** The order is on 443597 and no outlet is added.

**Actual Result:** To be updated after testing. Needs approval to save a UAT record.

**Attachment:**

- Outlet ID, order ID, request and response
