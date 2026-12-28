# API-03 ASM Visit sync (captured live, 28 Dec 2026, about 12:18, ASM)

`POST https://uat-crm.prime.com.np/api/mobile/store/asm/visit/report` (phone number, owner and login token left out)

```json
[{"AID":1,"Id":1,"ServerId":1,"address":"Kathmandu","contactnumber":"(left out)","district_id":10,
"gpsx":"27.712068333333335","gpsy":"85.32268166666667","last_month_visit":"0","municipality_id":4323,
"ofdate":"2026-12-28 12:17","other_problem":"","outletid":0,"outletname":"Ashish Shop Testing","ownername":"(left out)",
"province_id":3,"remarks":"QA test HLD-8384-240","userterminal":0,"visitedTime":"2026-12-28 12:17"}]
```

Response, HTTP 200:

```json
{"success":true,"message":"Asm visit added / updated successfully","data":[{"AID":1,"SID":445379,"OID":443597,"status":"success"}]}
```

- `outletid` is 0, although the outlet's server ID is 443597.
- `Id`, `ServerId` and `AID` are all 1, the visit's local ID.
- No category, billing name, ward, city or tole is sent.
- The server still linked the visit to outlet 443597 (`OID`), so it found the outlet from the other details.
