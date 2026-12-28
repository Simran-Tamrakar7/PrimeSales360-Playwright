# Root Cause Analysis

| Cause | State | Basis |
|---|---|---|
| App: ASM Visit is saved on the phone with outlet ID 0 | **Confirmed** | TC-033 |
| App: ASM Visit and Floor Stock requests send outlet ID 0 | **Confirmed** | TC-038, TC-037 |
| App: the same happens with orders | **Suspected** | App code only |
| Messages have no field for category, billing name, ward, city and tole | **Confirmed** for ASM Visit and Floor Stock | Live requests |
| Server creates outlets during Floor Stock and ASM Visit sync | **Confirmed** for 433109, 433115 and 422311 | Audit log |
| Server creates them because no outlet matches the details sent | **Suspected** | Needs TC-031 or the backend code |
| How the server matches an outlet | **Not yet investigated** | No access to the backend code |

## What was seen live

An ASM Visit was saved on verified outlet 443597. The phone stored the outlet server ID as 0, and the request sent `outletid: 0`. The server still replied with outlet 443597, so it found the outlet from the other details. No outlet was added.

Floor Stock was then saved on the same outlet as SE. This time the phone stored the correct ID, 443597, but the request still sent `outletid: 0`. The server again replied with outlet 443597, and no outlet was added. So for Floor Stock the ID is lost when the request is built.

Order sync was not run live, so whether it sends `outletid` 0 is known from the app code only.

## Likely sequence (not proven)

1. The activity is sent without the outlet's server ID.
2. The server looks for the outlet by its details.
3. If they match, the activity goes to the right outlet. This was seen live.
4. If they do not match, the server probably creates a new unverified outlet. This was not seen live.

A changed address is a possible trigger.

## Local ID

The app gives outlets new local IDs at each sync. Outlet 443597 changed from 949 to 947, and 949 then belonged to 443631. The local ID is not safe for linking records.

## Evidence

- [ASM Visit request and response](../Evidence/API/TC-028_API_ASM_Visit_Request_Response.md)
- [Message fields from the app code](../Evidence/API/API_Message_Fields_From_App_Code.md)
- [Saved visit record](../Evidence/Logs/TC-033_ASM_Visit_Local_Record.json)
- [Floor Stock request and response](../Evidence/API/TC-037_API_Floor_Stock_Request_Response.md)
- [Saved Floor Stock record](../Evidence/Logs/TC-037_Floor_Stock_Local_Record.json)
