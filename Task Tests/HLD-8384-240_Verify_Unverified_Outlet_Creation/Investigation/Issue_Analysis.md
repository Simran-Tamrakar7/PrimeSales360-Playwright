# Existing Outlets with Missing or Duplicate Details

These problems were found by viewing existing UAT data. They were **not reproduced** by a test, so TC-044 to TC-049 are Not Executed.

| Finding | Outlet | What the existing data shows |
|---|---|---|
| F-01 | 433109 | Created by the Floor Stock request. Category is empty. It has 1 stock record. No other outlet with this name was found. |
| F-02 | 433115 and 217032 | Created by the Floor Stock request. Same name (one extra space), owner and address as verified 217032; one phone digit differs. Category is empty. Likely a copy. |
| F-03 | 422311 | Created by the ASM Visit request. Category is empty. Same name as 20379 with a near-same owner, but a different phone and address, so a duplicate is possible and not confirmed. |
| F-04 | 433313 and 433312 | Same name, phone, owner and user as 433312, created 11 minutes later with a longer address. Category is empty. Creation source was not seen in the audit log. |
| F-05 | 217032 and 433115 | The order of 2083-5-7 is on 433115. 217032 has no order on that date; its newest order is 2083-2-21. |
| F-06 | All 214 unverified outlets | 83 of 214 are incomplete. 77 fit the Floor Stock pattern and 6 fit the ASM Visit pattern. 17 are likely copies of older verified outlets. |

## Pattern of the 83 incomplete outlets

| Pattern of blank fields | Outlets | Made by |
|---|---|---|
| Matches Floor Stock sync | 77 | SE 28, SO 49 |
| Matches ASM Visit sync | 6 | ASM 6 |

The audit log confirms the source of 433109, 433115 and 422311 only. For the other 80 the source is inferred from the blank fields. No clear original was found for 66 of the 83.

There are 17 likely copies, in 19 pairs, because two of them match two older outlets. In 14 pairs the name and phone match but the address text differs.

## Evidence

- [Named outlets](../Evidence/Defects/F-01_to_F-05_Named_Outlets.md)
- [Likely copies](../Evidence/Defects/F-06_Likely_Copies.csv)
- Audit log screenshots are not stored here, because they show personal data.
