# Floor Stock sync (captured live, 28 Dec 2026, 17:02, SE)

`POST https://uat-crm.prime.com.np/api/mobile/ktm/retailing/stocks` (phone number, owner and login token left out). The 64 brand quantities that were 0 and the `liquor_details` list (all quantities 0) are also left out.

```json
[
 {
  "AID": 1,
  "Id": 0,
  "address": "Kathmandu",
  "attribute": "ov",
  "contactnumber": "(left out)",
  "district_id": 10,
  "giveaway": "0",
  "gpsx": "27.71207",
  "gpsy": "85.32268",
  "highlanderf": 1,
  "is_closed": 0,
  "municipality_id": 4323,
  "ofdate": "2026-12-28",
  "other_visit1": "[{\"Category\":\"TopfourSelling\",\"First\":\"Highlander\",\"Four\":\"8848\",\"PreviousSales\":\"Yes\",\"Second\":\"Golden Oak\",\"Third\":\"Virgin\",\"categoryTypeQuestionAnswerModel\":[],\"zeroFloorBrandReasonModel\":[]}]",
  "outletid": 0,
  "outletname": "Ashish Shop Testing",
  "ownername": "(left out)",
  "province_id": 3,
  "remarks": "",
  "upcountrytag": "0",
  "userterminal": 0,
  "visitedTime": "2026-12-28 17:00"
 }
]
```

Response, HTTP 200:

```json
{"success":true,"message":"Retailing Stocks added / updated successfully","data":[{"AID":1,"SID":2175732,"OID":443597,"status":"success"}]}
```

- `outletid` is 0, although the phone had saved the correct ID, 443597. See [the phone record](../Logs/TC-037_Floor_Stock_Local_Record.json).
- `highlanderf` is 1, the quantity entered.
- No category, billing name, ward, city or tole is sent.
- The server still linked the stock to outlet 443597 (`OID`), so it found the outlet from the other details.

## Web check before and after

| Check | Before (16:59) | After (17:02) |
|---|---|---|
| Outlets named "Ashish Shop Testing" | 1 (443597, Verified) | 1 (443597, Verified) |
| Newest unverified outlets | 443596, 443598, 443630, 443631 | 443596, 443598, 443630, 443631 |

The All Stock Report lists the stock on outlet 443597, dated 2026-12-28, with a Highlander quantity of 1.
