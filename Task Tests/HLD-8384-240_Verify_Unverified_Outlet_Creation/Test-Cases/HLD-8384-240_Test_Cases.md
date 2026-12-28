# HLD-8384-240 Test Cases

**Task:** QA-HLD-8384-240, Verify Unverified Outlet Creation and Access Across User Roles  
**App:** Prime Sales Android 9.9 / PrimeSales360 UAT  
**Roles:** SE and ASM only. SO is excluded.  
**Executed:** 28 December 2026

Pass and Fail come only from tests that were run. Evidence paths start at the task folder. Red boxes were added to screenshots to show the button that was tapped. The phone number and owner of outlet 443597 are masked. TD numbers are in `HLD-8384-240_Test_Data.xlsx`.

## Outlet Creation

### TC-001 – Create a new outlet as SE

**Test Case ID:** TC-001  
**Module:** Outlet Creation  
**Test Type:** Functional  
**Priority:** High  
**User Role:** SE  
**Test Data:** TD-01  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-001_SE_Outlet_Creation_Form.png](../Test-Execution/Passed/TC-001_SE_Outlet_Creation_Form.png)
- [Test-Execution/Passed/TC-001_SE_Outlet_Created_Unverified.png](../Test-Execution/Passed/TC-001_SE_Outlet_Created_Unverified.png)
- [Evidence/API/TC-001_API_Outlet_Creation.md](../Evidence/API/TC-001_API_Outlet_Creation.md)

### TC-002 – Create a new outlet as ASM

**Test Case ID:** TC-002  
**Module:** Outlet Creation  
**Test Type:** Functional  
**Priority:** High  
**User Role:** ASM  
**Test Data:** TD-01  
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

**Evidence:**

- [Evidence/Screenshots/TC-002_ASM_Outlet_Create_Shop_Offered.png](../Evidence/Screenshots/TC-002_ASM_Outlet_Create_Shop_Offered.png)
- [Evidence/Screenshots/TC-002_ASM_Outlet_Create_Shop_Confirmation.png](../Evidence/Screenshots/TC-002_ASM_Outlet_Create_Shop_Confirmation.png)

### TC-003 – Save is stopped when a mandatory field is empty

**Test Case ID:** TC-003  
**Module:** Outlet Creation  
**Test Type:** Negative  
**Priority:** Medium  
**User Role:** SE  
**Test Data:** TD-04  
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

**Evidence:**

- None

### TC-004 – Save is stopped when the PAN is empty

**Test Case ID:** TC-004  
**Module:** Outlet Creation  
**Test Type:** Negative  
**Priority:** Medium  
**User Role:** SE  
**Test Data:** TD-05  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-004_SE_Outlet_Empty_PAN.png](../Test-Execution/Passed/TC-004_SE_Outlet_Empty_PAN.png)

### TC-005 – Phone number length limits

**Test Case ID:** TC-005  
**Module:** Outlet Creation  
**Test Type:** Validation  
**Priority:** Low  
**User Role:** SE  
**Test Data:** TD-06  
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

**Evidence:**

- None

### TC-006 – All outlet details are saved on the web

**Test Case ID:** TC-006  
**Module:** Outlet Creation  
**Test Type:** Validation  
**Priority:** High  
**User Role:** SE  
**Test Data:** TD-01, TD-02  
**Status:** Pass

**Preconditions:**

- Outlet 443631 was created with every field except PAN filled in.

**Description:** No entered detail is lost during normal creation.

**Steps to Reproduce:**

1. On the web, open the New Outlet Created (Non-Verified) list and search the outlet name.
2. Compare billing name, category, sub category, phone, address, province, district, municipality, ward, city and tole with the values entered.

**Expected Result:** Every value matches what was entered.

**Actual Result:** All values match. The app changed the letter case of the name. PAN was left empty on purpose.

**Evidence:**

- [Evidence/API/TC-001_API_Outlet_Creation.md](../Evidence/API/TC-001_API_Outlet_Creation.md)
- Web record of outlet 443631 (no screenshot)

### TC-007 – New outlet appears in the Non-Verified list

**Test Case ID:** TC-007  
**Module:** Outlet Creation  
**Test Type:** Functional  
**Priority:** Low  
**User Role:** SE  
**Test Data:** TD-01, TD-02  
**Status:** Pass

**Preconditions:**

- Outlet 443631 is Not Verified.

**Description:** A new outlet is waiting for verification on the web.

**Steps to Reproduce:**

1. On the web, open the New Outlet Created (Non-Verified) list and search the outlet name.

**Expected Result:** The outlet is listed as Not Verified.

**Actual Result:** 443631 is on page 22 of the list as Not Verified.

**Evidence:**

- Web list data for outlet 443631 (no screenshot)

### TC-008 – Creating the same outlet twice is prevented

**Test Case ID:** TC-008  
**Module:** Outlet Creation  
**Test Type:** Negative  
**Priority:** High  
**User Role:** SE  
**Test Data:** TD-01  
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

**Evidence:**

- None

## Outlet Activities (SE)

### TC-009 – Floor Stock is blocked on an unverified outlet (SE)

**Test Case ID:** TC-009  
**Module:** Outlet Activities (SE)  
**Test Type:** Negative  
**Priority:** High  
**User Role:** SE  
**Test Data:** TD-02  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-009_SE_Floor_Stock_Blocked.png](../Test-Execution/Passed/TC-009_SE_Floor_Stock_Blocked.png)

### TC-010 – Floor Stock cannot be saved on an unverified outlet

**Test Case ID:** TC-010  
**Module:** Outlet Activities (SE)  
**Test Type:** Negative  
**Priority:** High  
**User Role:** SE  
**Test Data:** TD-02  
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

**Actual Result:** Cannot be run in the app: the form does not open, so Save cannot be reached. See TC-043 for the server check.

**Evidence:**

- [Test-Execution/Passed/TC-009_SE_Floor_Stock_Blocked.png](../Test-Execution/Passed/TC-009_SE_Floor_Stock_Blocked.png)

### TC-011 – Take Orders is blocked on an unverified outlet (SE)

**Test Case ID:** TC-011  
**Module:** Outlet Activities (SE)  
**Test Type:** Negative  
**Priority:** High  
**User Role:** SE  
**Test Data:** TD-02  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-011_SE_Take_Orders_Blocked.png](../Test-Execution/Passed/TC-011_SE_Take_Orders_Blocked.png)

### TC-012 – Other Visit is blocked on an unverified outlet (SE)

**Test Case ID:** TC-012  
**Module:** Outlet Activities (SE)  
**Test Type:** Negative  
**Priority:** Medium  
**User Role:** SE  
**Test Data:** TD-02  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-012_SE_Other_Blocked.png](../Test-Execution/Passed/TC-012_SE_Other_Blocked.png)

### TC-013 – Display is blocked on an unverified outlet (SE)

**Test Case ID:** TC-013  
**Module:** Outlet Activities (SE)  
**Test Type:** Negative  
**Priority:** Medium  
**User Role:** SE  
**Test Data:** TD-02  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-013_SE_Display_Blocked.png](../Test-Execution/Passed/TC-013_SE_Display_Blocked.png)

### TC-014 – Agreement is blocked on an unverified outlet (SE)

**Test Case ID:** TC-014  
**Module:** Outlet Activities (SE)  
**Test Type:** Negative  
**Priority:** Medium  
**User Role:** SE  
**Test Data:** TD-02  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-014_SE_Agreement_Blocked.png](../Test-Execution/Passed/TC-014_SE_Agreement_Blocked.png)

### TC-015 – Placement/Dispatch is blocked on an unverified outlet (SE)

**Test Case ID:** TC-015  
**Module:** Outlet Activities (SE)  
**Test Type:** Negative  
**Priority:** Medium  
**User Role:** SE  
**Test Data:** TD-02  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-015_SE_Placement_Blocked.png](../Test-Execution/Passed/TC-015_SE_Placement_Blocked.png)

### TC-016 – Giveaway is blocked on an unverified outlet (SE)

**Test Case ID:** TC-016  
**Module:** Outlet Activities (SE)  
**Test Type:** Negative  
**Priority:** Medium  
**User Role:** SE  
**Test Data:** TD-02  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-016_SE_Giveaway_Blocked.png](../Test-Execution/Passed/TC-016_SE_Giveaway_Blocked.png)

### TC-017 – Issue Ticket is blocked on an unverified outlet (SE)

**Test Case ID:** TC-017  
**Module:** Outlet Activities (SE)  
**Test Type:** Negative  
**Priority:** Medium  
**User Role:** SE  
**Test Data:** TD-02  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-017_SE_Ticket_Blocked.png](../Test-Execution/Passed/TC-017_SE_Ticket_Blocked.png)

## Outlet Activities (ASM)

### TC-018 – Unverified outlet is clearly marked for ASM

**Test Case ID:** TC-018  
**Module:** Outlet Activities (ASM)  
**Test Type:** Functional  
**Priority:** Medium  
**User Role:** ASM  
**Test Data:** TD-02  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-018_ASM_Unverified_Outlet_In_List.png](../Test-Execution/Passed/TC-018_ASM_Unverified_Outlet_In_List.png)
- [Test-Execution/Passed/TC-018_ASM_Visit_Blocked.png](../Test-Execution/Passed/TC-018_ASM_Visit_Blocked.png)

### TC-019 – Asm Visit is blocked on an unverified outlet (ASM)

**Test Case ID:** TC-019  
**Module:** Outlet Activities (ASM)  
**Test Type:** Negative  
**Priority:** High  
**User Role:** ASM  
**Test Data:** TD-02  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-018_ASM_Visit_Blocked.png](../Test-Execution/Passed/TC-018_ASM_Visit_Blocked.png)

### TC-020 – ASM Visit cannot be saved on an unverified outlet

**Test Case ID:** TC-020  
**Module:** Outlet Activities (ASM)  
**Test Type:** Negative  
**Priority:** High  
**User Role:** ASM  
**Test Data:** TD-02  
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

**Actual Result:** Cannot be run in the app: the form does not open, so Save cannot be reached. See TC-043 for the server check.

**Evidence:**

- [Test-Execution/Passed/TC-018_ASM_Visit_Blocked.png](../Test-Execution/Passed/TC-018_ASM_Visit_Blocked.png)

### TC-021 – Other Visit is blocked on an unverified outlet (ASM)

**Test Case ID:** TC-021  
**Module:** Outlet Activities (ASM)  
**Test Type:** Negative  
**Priority:** Medium  
**User Role:** ASM  
**Test Data:** TD-02  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-021_ASM_Other_Blocked.png](../Test-Execution/Passed/TC-021_ASM_Other_Blocked.png)

### TC-022 – Display is blocked on an unverified outlet (ASM)

**Test Case ID:** TC-022  
**Module:** Outlet Activities (ASM)  
**Test Type:** Negative  
**Priority:** Medium  
**User Role:** ASM  
**Test Data:** TD-02  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-022_ASM_Display_Blocked.png](../Test-Execution/Passed/TC-022_ASM_Display_Blocked.png)

### TC-023 – Agreement is blocked on an unverified outlet (ASM)

**Test Case ID:** TC-023  
**Module:** Outlet Activities (ASM)  
**Test Type:** Negative  
**Priority:** Medium  
**User Role:** ASM  
**Test Data:** TD-02  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-023_ASM_Agreement_Blocked.png](../Test-Execution/Passed/TC-023_ASM_Agreement_Blocked.png)

### TC-024 – Issue Ticket is blocked on an unverified outlet (ASM)

**Test Case ID:** TC-024  
**Module:** Outlet Activities (ASM)  
**Test Type:** Negative  
**Priority:** Medium  
**User Role:** ASM  
**Test Data:** TD-02  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-024_ASM_Ticket_Blocked.png](../Test-Execution/Passed/TC-024_ASM_Ticket_Blocked.png)

### TC-025 – ASM has no Floor Stock or Take Orders button

**Test Case ID:** TC-025  
**Module:** Outlet Activities (ASM)  
**Test Type:** Functional  
**Priority:** Low  
**User Role:** ASM  
**Test Data:** TD-02  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-018_ASM_Visit_Blocked.png](../Test-Execution/Passed/TC-018_ASM_Visit_Blocked.png)

### TC-026 – Unverified outlet is not offered for a Distributor Order

**Test Case ID:** TC-026  
**Module:** Outlet Activities (ASM)  
**Test Type:** Negative  
**Priority:** Medium  
**User Role:** ASM  
**Test Data:** TD-02  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-026_ASM_Distributor_Depot_Menu.png](../Test-Execution/Passed/TC-026_ASM_Distributor_Depot_Menu.png) (menu only)

## Mobile Sync

### TC-027 – New outlet receives its server ID

**Test Case ID:** TC-027  
**Module:** Mobile Sync  
**Test Type:** Integration  
**Priority:** High  
**User Role:** SE  
**Test Data:** TD-01  
**Status:** Pass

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

**Evidence:**

- [Evidence/API/TC-001_API_Outlet_Creation.md](../Evidence/API/TC-001_API_Outlet_Creation.md)

### TC-028 – Synced ASM Visit is linked to the original outlet

**Test Case ID:** TC-028  
**Module:** Mobile Sync  
**Test Type:** Integration  
**Priority:** High  
**User Role:** ASM  
**Test Data:** TD-03, TD-07  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-028_ASM_Visit_Saved_Online.png](../Test-Execution/Passed/TC-028_ASM_Visit_Saved_Online.png)
- [Test-Execution/Passed/TC-028_ASM_Sync_Complete.png](../Test-Execution/Passed/TC-028_ASM_Sync_Complete.png)
- [Evidence/API/TC-028_API_ASM_Visit_Request_Response.md](../Evidence/API/TC-028_API_ASM_Visit_Request_Response.md)

### TC-029 – ASM Visit sync does not create another outlet

**Test Case ID:** TC-029  
**Module:** Mobile Sync  
**Test Type:** Integration  
**Priority:** High  
**User Role:** ASM  
**Test Data:** TD-03, TD-07  
**Status:** Pass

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

**Evidence:**

- [Evidence/API/TC-028_API_ASM_Visit_Request_Response.md](../Evidence/API/TC-028_API_ASM_Visit_Request_Response.md)
- Web list data (no screenshot)

### TC-030 – Outlet details are unchanged after an ASM Visit sync

**Test Case ID:** TC-030  
**Module:** Mobile Sync  
**Test Type:** Validation  
**Priority:** High  
**User Role:** ASM  
**Test Data:** TD-03, TD-07  
**Status:** Pass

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

**Evidence:**

- App database compared before and after sync (no file saved)

### TC-031 – Sync after the outlet's address was changed

**Test Case ID:** TC-031  
**Module:** Mobile Sync  
**Test Type:** Integration  
**Priority:** High  
**User Role:** ASM  
**Test Data:** TD-08  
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

**Evidence:**

- None

### TC-032 – ASM Visit is blocked offline on an unverified outlet

**Test Case ID:** TC-032  
**Module:** Mobile Sync  
**Test Type:** Negative  
**Priority:** High  
**User Role:** ASM  
**Test Data:** TD-02  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-032_ASM_Offline_ASM_Visit_Unverified.png](../Test-Execution/Passed/TC-032_ASM_Offline_ASM_Visit_Unverified.png)

### TC-033 – Saved ASM Visit keeps the outlet's server ID on the phone

**Test Case ID:** TC-033  
**Module:** Mobile Sync  
**Test Type:** Validation  
**Priority:** High  
**User Role:** ASM  
**Test Data:** TD-03, TD-07  
**Status:** Fail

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

**Evidence:**

- [Test-Execution/Failed/TC-033_ASM_Offline_ASM_Visit_Saved_Locally.png](../Test-Execution/Failed/TC-033_ASM_Offline_ASM_Visit_Saved_Locally.png)
- [Evidence/Logs/TC-033_ASM_Visit_Local_Record.json](../Evidence/Logs/TC-033_ASM_Visit_Local_Record.json)

### TC-034 – Visit saved offline syncs once back online

**Test Case ID:** TC-034  
**Module:** Mobile Sync  
**Test Type:** Integration  
**Priority:** High  
**User Role:** ASM  
**Test Data:** TD-03, TD-07  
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

**Evidence:**

- [Test-Execution/Failed/TC-033_ASM_Offline_ASM_Visit_Saved_Locally.png](../Test-Execution/Failed/TC-033_ASM_Offline_ASM_Visit_Saved_Locally.png) (offline save only)

### TC-035 – Outlet created offline syncs as one outlet

**Test Case ID:** TC-035  
**Module:** Mobile Sync  
**Test Type:** Integration  
**Priority:** High  
**User Role:** SE  
**Test Data:** TD-01  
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

**Evidence:**

- None

### TC-036 – Failed sync can be retried without duplicates

**Test Case ID:** TC-036  
**Module:** Mobile Sync  
**Test Type:** Integration  
**Priority:** Medium  
**User Role:** ASM  
**Test Data:** TD-03, TD-07  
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

**Evidence:**

- None

## API

### TC-037 – Floor Stock request carries the outlet ID

**Test Case ID:** TC-037  
**Module:** API  
**Test Type:** API  
**Priority:** High  
**User Role:** SE  
**Test Data:** TD-03, TD-09  
**Status:** Fail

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

**Actual Result:** outletid is 0, although the phone had saved the correct ID, 443597. After Save, the app also asked for the top four selling brands, which were chosen.

**Evidence:**

- [Test-Execution/Failed/TC-037_SE_Floor_Stock_Quantity_Entered.png](../Test-Execution/Failed/TC-037_SE_Floor_Stock_Quantity_Entered.png)
- [Evidence/API/TC-037_API_Floor_Stock_Request_Response.md](../Evidence/API/TC-037_API_Floor_Stock_Request_Response.md)
- [Evidence/Logs/TC-037_Floor_Stock_Local_Record.json](../Evidence/Logs/TC-037_Floor_Stock_Local_Record.json)

### TC-038 – ASM Visit request carries the outlet ID

**Test Case ID:** TC-038  
**Module:** API  
**Test Type:** API  
**Priority:** High  
**User Role:** ASM  
**Test Data:** TD-03, TD-07  
**Status:** Fail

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

**Evidence:**

- [Evidence/API/TC-028_API_ASM_Visit_Request_Response.md](../Evidence/API/TC-028_API_ASM_Visit_Request_Response.md)

### TC-039 – Order request carries the outlet ID

**Test Case ID:** TC-039  
**Module:** API  
**Test Type:** API  
**Priority:** High  
**User Role:** SE  
**Test Data:** TD-03  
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

**Evidence:**

- [Evidence/API/API_Message_Fields_From_App_Code.md](../Evidence/API/API_Message_Fields_From_App_Code.md) (code reading only)

### TC-040 – Floor Stock request is complete

**Test Case ID:** TC-040  
**Module:** API  
**Test Type:** API  
**Priority:** High  
**User Role:** SE  
**Test Data:** TD-03, TD-09  
**Status:** Fail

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

**Actual Result:** The quantity matches (Highlander F: 1). The outlet is not fully identified: outletid is 0, and category, billing name, ward, city and tole are not sent.

**Evidence:**

- [Test-Execution/Failed/TC-037_SE_Floor_Stock_Quantity_Entered.png](../Test-Execution/Failed/TC-037_SE_Floor_Stock_Quantity_Entered.png)
- [Evidence/API/TC-037_API_Floor_Stock_Request_Response.md](../Evidence/API/TC-037_API_Floor_Stock_Request_Response.md)

### TC-041 – ASM Visit request matches the visit entered

**Test Case ID:** TC-041  
**Module:** API  
**Test Type:** API  
**Priority:** Medium  
**User Role:** ASM  
**Test Data:** TD-03, TD-07  
**Status:** Pass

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

**Evidence:**

- [Evidence/API/TC-028_API_ASM_Visit_Request_Response.md](../Evidence/API/TC-028_API_ASM_Visit_Request_Response.md)

### TC-042 – ASM Visit reply names the correct outlet

**Test Case ID:** TC-042  
**Module:** API  
**Test Type:** API  
**Priority:** High  
**User Role:** ASM  
**Test Data:** TD-03, TD-07  
**Status:** Pass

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

**Evidence:**

- [Evidence/API/TC-028_API_ASM_Visit_Request_Response.md](../Evidence/API/TC-028_API_ASM_Visit_Request_Response.md)

### TC-043 – Server rejects an activity on an unverified outlet

**Test Case ID:** TC-043  
**Module:** API  
**Test Type:** API  
**Priority:** High  
**User Role:** SE / ASM  
**Test Data:** TD-02  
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

**Evidence:**

- None

## Outlet Data

### TC-044 – Outlet 433109: creation source and details

**Test Case ID:** TC-044  
**Module:** Outlet Data  
**Test Type:** Validation  
**Priority:** High  
**User Role:** SE / ASM  
**Test Data:** TD-10  
**Status:** Not Executed

**Preconditions:**

- Web access as administrator. View only.

**Description:** Checks existing outlet 433109. View only.

**Steps to Reproduce:**

1. Open outlet 433109 on the web and note its details.
2. Search for outlets with the same name, phone or owner.
3. Check its stock and orders.
4. Check the audit log for how it was created.

**Expected Result:** Created through outlet creation, with full details and no duplicate.

**Actual Result:** Not reproduced in a test, so no Pass or Fail is given.

**Evidence:**

- [Evidence/Defects/F-01_to_F-05_Named_Outlets.md](../Evidence/Defects/F-01_to_F-05_Named_Outlets.md)

**Remarks:** Existing record was viewed only. The problem seen there is finding F-01 in Investigation/Issue_Analysis.md.

### TC-045 – Outlet 433115: relationship with 217032

**Test Case ID:** TC-045  
**Module:** Outlet Data  
**Test Type:** Validation  
**Priority:** High  
**User Role:** SE / ASM  
**Test Data:** TD-10  
**Status:** Not Executed

**Preconditions:**

- Web access as administrator. View only.

**Description:** Checks existing outlet 433115. View only.

**Steps to Reproduce:**

1. Open outlet 433115 on the web and note its details.
2. Search for outlets with the same name, phone or owner.
3. Check its stock and orders.
4. Check the audit log for how it was created.
5. Compare it with outlet 217032.

**Expected Result:** It is a separate outlet with full details.

**Actual Result:** Not reproduced in a test, so no Pass or Fail is given.

**Evidence:**

- [Evidence/Defects/F-01_to_F-05_Named_Outlets.md](../Evidence/Defects/F-01_to_F-05_Named_Outlets.md)
- [Evidence/Defects/F-06_Likely_Copies.csv](../Evidence/Defects/F-06_Likely_Copies.csv)

**Remarks:** Existing record was viewed only. The problem seen there is finding F-02 in Investigation/Issue_Analysis.md.

### TC-046 – Outlet 422311: creation source and details

**Test Case ID:** TC-046  
**Module:** Outlet Data  
**Test Type:** Validation  
**Priority:** High  
**User Role:** SE / ASM  
**Test Data:** TD-10  
**Status:** Not Executed

**Preconditions:**

- Web access as administrator. View only.

**Description:** Checks existing outlet 422311. View only.

**Steps to Reproduce:**

1. Open outlet 422311 on the web and note its details.
2. Search for outlets with the same name, phone or owner.
3. Check its stock and orders.
4. Check the audit log for how it was created.

**Expected Result:** Created through outlet creation, with full details and no duplicate.

**Actual Result:** Not reproduced in a test, so no Pass or Fail is given.

**Evidence:**

- [Evidence/Defects/F-01_to_F-05_Named_Outlets.md](../Evidence/Defects/F-01_to_F-05_Named_Outlets.md)

**Remarks:** Existing record was viewed only. The problem seen there is finding F-03 in Investigation/Issue_Analysis.md.

### TC-047 – Outlet 433313: relationship with 433312

**Test Case ID:** TC-047  
**Module:** Outlet Data  
**Test Type:** Validation  
**Priority:** High  
**User Role:** SE / ASM  
**Test Data:** TD-10  
**Status:** Not Executed

**Preconditions:**

- Web access as administrator. View only.

**Description:** Checks existing outlet 433313. View only.

**Steps to Reproduce:**

1. Open outlet 433313 on the web and note its details.
2. Search for outlets with the same name, phone or owner.
3. Check its stock and orders.
4. Check the audit log for how it was created.
5. Compare it with outlet 433312.

**Expected Result:** It is a separate outlet with full details.

**Actual Result:** Not reproduced in a test, so no Pass or Fail is given.

**Evidence:**

- [Evidence/Defects/F-01_to_F-05_Named_Outlets.md](../Evidence/Defects/F-01_to_F-05_Named_Outlets.md)
- [Evidence/Defects/F-06_Likely_Copies.csv](../Evidence/Defects/F-06_Likely_Copies.csv)

**Remarks:** Existing record was viewed only. The problem seen there is finding F-04 in Investigation/Issue_Analysis.md.

### TC-048 – Outlet 217032: activities are on the original outlet

**Test Case ID:** TC-048  
**Module:** Outlet Data  
**Test Type:** Validation  
**Priority:** High  
**User Role:** SE / ASM  
**Test Data:** TD-10  
**Status:** Not Executed

**Preconditions:**

- Web access as administrator. View only.

**Description:** Checks existing outlet 217032. View only.

**Steps to Reproduce:**

1. Open outlets 217032 and 433115 on the web.
2. Compare the dates of their stock and orders.

**Expected Result:** Every activity for this shop is on verified outlet 217032.

**Actual Result:** Not reproduced in a test, so no Pass or Fail is given.

**Evidence:**

- [Evidence/Defects/F-01_to_F-05_Named_Outlets.md](../Evidence/Defects/F-01_to_F-05_Named_Outlets.md)

**Remarks:** Existing record was viewed only. The problem seen there is finding F-05 in Investigation/Issue_Analysis.md.

### TC-049 – Unverified outlets have complete details

**Test Case ID:** TC-049  
**Module:** Outlet Data  
**Test Type:** Validation  
**Priority:** High  
**User Role:** SE / ASM  
**Test Data:** TD-10  
**Status:** Not Executed

**Preconditions:**

- Web access as administrator. View only.

**Description:** Checks existing data. View only.

**Steps to Reproduce:**

1. Read all outlets in the Non-Verified list.
2. Count those with missing category, billing name, ward, city or tole.
3. Compare the pattern of empty fields with outlets of known source.

**Expected Result:** No outlet has missing details.

**Actual Result:** Not reproduced in a test, so no Pass or Fail is given.

**Evidence:**

- [Evidence/Defects/F-06_Likely_Copies.csv](../Evidence/Defects/F-06_Likely_Copies.csv)

**Remarks:** Existing record was viewed only. The problem seen there is finding F-06 in Investigation/Issue_Analysis.md.

## Verified Outlets

### TC-050 – Floor Stock opens on a verified outlet

**Test Case ID:** TC-050  
**Module:** Verified Outlets  
**Test Type:** Regression  
**Priority:** High  
**User Role:** SE  
**Test Data:** TD-03  
**Status:** Pass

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

**Actual Result:** The Floor Stock form opened for outlet 443597.

**Evidence:**

- [Test-Execution/Passed/TC-050_SE_Floor_Stock_Form_443597.png](../Test-Execution/Passed/TC-050_SE_Floor_Stock_Form_443597.png)

### TC-051 – Take Orders opens on a verified outlet

**Test Case ID:** TC-051  
**Module:** Verified Outlets  
**Test Type:** Regression  
**Priority:** Medium  
**User Role:** SE  
**Test Data:** TD-03  
**Status:** Pass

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

**Actual Result:** The order form opened for outlet 443597. Nothing was saved.

**Evidence:**

- [Test-Execution/Passed/TC-051_SE_Take_Orders_Form_443597.png](../Test-Execution/Passed/TC-051_SE_Take_Orders_Form_443597.png)

### TC-052 – ASM Visit opens with the correct outlet details

**Test Case ID:** TC-052  
**Module:** Verified Outlets  
**Test Type:** Regression  
**Priority:** Medium  
**User Role:** ASM  
**Test Data:** TD-03  
**Status:** Pass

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

**Evidence:**

- [Test-Execution/Passed/TC-052_ASM_Visit_Form_443597.png](../Test-Execution/Passed/TC-052_ASM_Visit_Form_443597.png)

### TC-053 – Floor Stock sync keeps the outlet and adds no duplicate

**Test Case ID:** TC-053  
**Module:** Verified Outlets  
**Test Type:** Integration  
**Priority:** High  
**User Role:** SE  
**Test Data:** TD-03, TD-09  
**Status:** Pass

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

**Actual Result:** Stock 2175732 is on outlet 443597 in the All Stock Report. There is still one outlet with this name, and no outlet was added.

**Evidence:**

- [Test-Execution/Passed/TC-053_SE_Floor_Stock_Sync_Complete.png](../Test-Execution/Passed/TC-053_SE_Floor_Stock_Sync_Complete.png)
- [Evidence/API/TC-037_API_Floor_Stock_Request_Response.md](../Evidence/API/TC-037_API_Floor_Stock_Request_Response.md)

### TC-054 – Order sync keeps the outlet and adds no duplicate

**Test Case ID:** TC-054  
**Module:** Verified Outlets  
**Test Type:** Integration  
**Priority:** High  
**User Role:** SE  
**Test Data:** TD-03  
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

**Evidence:**

- None
