# Company call activity backend — 9 December 2026

This runnable milestone persists authenticated call-service events in the existing FastAPI database and renders them in both dashboards. It does not implement audio capture, telephony, a provider webhook, call recording, billing settlement or a production deployment.

## Run locally

From this directory:

```powershell
.\start-local.ps1 init
.\start-local.ps1 api
```

Run `node server.mjs` from the main project directory. The frontend proxies `/api/voice` to the loopback API. Development sessions require the configured browser origin, an HttpOnly session cookie and CSRF header for writes. Production requires configured JWT authentication and administrator authorization; do not expose development authentication publicly.

To exercise real HTTP persistence with synthetic events, run:

```powershell
.\.venv\Scripts\python.exe seed_call_activity_local.py
```

The script creates a new isolated local QA workspace, sends nine lifecycle events for three test calls, checks duplicate replay and verifies production history is empty. It prints the client preview URL. Turn off sample data, then select **Local test records**. It never contacts customers or writes production-mode call events.

## Screen-to-API map

| Screen / control | Implemented behavior |
|---|---|
| Client Overview | Uses scoped stored events when sample data is off; hours use Asia/Colombo; no invented credits, overdue schedules or CRM sales |
| Conversations / Call outcomes | History, environment and rolling 1/7/30/90-day filters, department scope, 100-row pages within the latest 1,000 records |
| View call | Summary, disposition, next action, duration; recording explicitly unavailable |
| Review note | Supervisor/admin write with optimistic revision; read-only viewers and administrator preview cannot edit |
| Reports & insights / Export report | Stored duration, response samples, supplied token counters and scoped CSV; explicit environment and bounded report scope |
| Super Admin → client → Connections & code → Server call history | Same API-backed records; platform-authorized review notes |

## API contract

Administrator base: `/v1/client-workspaces/{org_id}`. Member base: `/v1/client-portal/{org_id}`.

- `POST` administrator `/call-events`: operator-authorized adapter ingestion only. Requires `event_key`, `external_id`, consecutive `revision`, valid `department_id`, `mode`, `agent_name`, direction, language, state, timezone-qualified `started_at`. Ended/failed events require `ended_at`. Optional bounded summary, next action, outcome, lead flag, response sample and token counters.
- `GET` either base `/call-activity?mode=production&days=7&department=`: scoped list and metrics. Production is the default; local test events never join production totals. Maximum 1,000 latest records; response includes `has_more` and scope. This is a bounded operational report, not a complete historical warehouse.
- `GET` either base `/call-activity/{id}`: scoped detail and review note.
- `PUT` either base `/call-activity/{id}/note`: `{ "revision": 0, "text": "Reviewed by team" }` for first save; use returned revision on subsequent saves.

Duplicate event keys with identical content return the original receipt. Conflicting reuse, skipped revisions, changed call identity and backwards state changes are rejected. Ended/failed telemetry cannot be overwritten; team notes are separate. Event receipts retain digests and revisions, not a replayable full transition transcript. No raw audio is stored.

Response timing p95 is the nearest-rank percentile of **one supplied response sample per call**, not per-turn latency. Duration is start-to-end elapsed time, not measured speech time or billed minutes. Missing token counters keep totals unknown. Incoming summary/caller references must already be minimized/redacted by the trusted adapter; automated redaction and retention are not implemented here.

## Verification and remaining work

- 120 backend tests passed using an isolated SQLite database, including 12 new telemetry cases.
- 45 client frontend tests and 164 existing admin/root tests passed (329 total).
- Syntax/TypeScript checks and static build passed.
- Browser verified production/test separation, three persisted calls, detail read-only preview, reports showing 150-second average, 550-ms supplied-sample p95, 330 input / 135 output tokens, and the Super Admin server-history entry.
- Real provider audio, language-quality/latency measurements, audio recording storage/access/retention, carrier IVR/handover and customer charging remain unimplemented/unconnected. PostgreSQL concurrency and production identity/deployment require separate validation.
- Existing browser-local Super Admin overview/IVR/licence planning screens are not silently migrated by this milestone. Authoritative CRM outcomes remain in the customer's system.
