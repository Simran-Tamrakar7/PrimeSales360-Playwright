# Fields the app puts in stock, order and ASM Visit messages

Source: app 9.9 compiled code (`DBHelper`, `OrderListPostModel`, `AsmVisitPostModel`). The ASM Visit column was later confirmed by a live request (TC-028_API_ASM_Visit_Request_Response.md). The stock part was also confirmed live (TC-037_API_Floor_Stock_Request_Response.md). Orders have not been checked live.

| Field | Floor Stock / Order (`ktm/retailing/stocks`, `ktm/qr/order`) | ASM Visit (`store/asm/visit/report`) |
|---|---|---|
| Outlet server ID | `outletid` is filled from the record's own `server_id`. Only rows with `server_id=0` are sent, so it is always 0 | `outletid` is never filled, so it is sent as 0 |
| Other IDs | `AID` = local ID of the stock record | `Id`, `ServerId`, `AID` = all the local ID of the visit |
| Outlet's local ID (AUTOID) | Read from the phone, then dropped: no field in the message receives it | Saved on the phone, not sent |
| Name, phone, owner, address, GPS | Sent | Sent |
| Province, district, municipality | Sent | Sent |
| Category, sub category, billing name, ward, city, tole | No field for them | No field for them |

`getAllItemsFromOrderListForSync` never reads the column `SERVERID`, where the app stores the outlet's server ID.
