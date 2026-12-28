# API-01 Outlet creation (captured live, 28 Dec 2026 11:09, SE)

`POST https://uat-crm.prime.com.np/api/mobile/ktm/no/qr` (app network log; the log line was cut after `secondary_phone`)

Sent: AID 2904, ServerId 0, outletname, ownername, contactnumber, address, billing_name, category GT, city, province_id 3,
district_id 10, municipality_id 4323, landline_number, secondary_phone, gpsx, gpsy, display_items, outlet_verified 0,
forcefully_created 0, no_client_disclosing 0.

Response, HTTP 200: `{"success":true,"message":"Shops with no qr added / updated successfully","data":[{"AID":2904,"SID":443631,"status":"success"}]}`

The web record of 443631 also holds the ward (1), tole and sub category that were entered.
