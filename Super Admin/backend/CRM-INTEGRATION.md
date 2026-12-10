# Custom CRM connection

Configure each organization in **Super Admin → Client profile → Connections & code → Configure CRM connection**. The same connector is available to organization-wide workspace administrators in Client Dashboard → Connections. Department-limited users cannot configure or export records.

## Local verification

Run the existing `start-local.ps1 init` migration command and start the API and frontend normally. Select **Local CRM simulator**, save, test, then review and send a saved customer-work record. The simulator persists receipts locally; it never contacts the named client's systems. It is disabled outside development authentication mode.

The workflow covers saved requests, bookings, orders and follow-ups. Sample/example cards cannot be exported. A CRM acknowledgement does not complete the local booking, sale or request.

## Open the company CRM or ERP

Set **CRM / ERP workspace link** in the connection form. It is a separate HTTPS browser destination, not the API origin. The client overview and Workspace settings show an Open CRM / ERP button once configured; otherwise they show a setup link. The URL cannot contain credentials, query parameters or fragments. Opening it uses the client's own sign-in and does not activate API synchronization.

## Connect a real REST API

The dashboard stores endpoint settings and field mappings, not API secrets. The server operator must approve the destination independently. Set `ICORENIC_CRM_TARGETS_FILE` to a protected JSON file outside the public frontend:

```json
{
  "org-example": {
    "base_url": "https://crm.example.com",
    "health_path": "/health",
    "records_path": "/records",
    "token_env": "EXAMPLE_CRM_TOKEN",
    "allow_writes": false,
    "idempotency_supported": false
  }
}
```

Provide the bearer token through the named environment variable using the deployment's secret-management process. Never put tokens in frontend files, URLs, source control or dashboard fields. Configure network egress to the approved CRM destination. The origin and paths entered in the dashboard must match the server registry exactly. Use a sandbox first. Enable writes only after authorization and verification of the CRM's idempotency behavior.

### Required CRM contract

- `GET /health`: read-only connectivity check, successful HTTP response with a JSON object.
- `POST /records`: flat JSON object using the selected field mapping; includes the stable ICORENIC record ID (default `external_id`). Headers include `Authorization: Bearer …` and `Idempotency-Key`.
- Successful create/upsert response: `{"id":"CRM-123","status":"accepted"}`. Reference/status field names are configurable. Reference values must contain only letters, digits, underscores or hyphens, up to 120 characters.
- `GET /records/CRM-123`: return the same reference plus current status.
- Recognized statuses: `requested`, `accepted`, `confirmed`, `completed`, `cancelled`, `pending`; other values display as `acknowledged`.

For retries, persist idempotency keys and return the original receipt without repeating a side effect. Keep keys for the full reconciliation/retry lifetime. For later revisions, upsert by the mapped stable ICORENIC ID instead of creating another business record. If the CRM cannot provide this contract directly, implement an adapter inside the client's approved environment.

HTTPS certificate checks stay enabled. Redirects are rejected. Responses must be JSON objects under 64 KiB. Requests have bounded timeouts. Raw CRM errors and credentials are not displayed.

## Review and reconciliation

Save → test → select a saved request → review the exact mapped payload → send. Changes to the record or connection invalidate the reviewed payload. Delivery history records attempts, record/configuration revisions and the CRM reference. Repeated sends of the same revision reuse its receipt or idempotency key. An uncertain response appears as **Needs review**, not successful completion. Reconcile unresolved attempts before sending a newer revision. Status refresh updates the CRM receipt only.

Free-text fields can contain personal information even though raw customer details and transcripts are excluded by default. Select only the fields approved for that destination and review the payload.

## Scope and validation

This is a manual REST connector milestone. It does not perform bulk database ingestion, scheduled synchronization, webhooks, automatic voice-agent tool calls or two-way business-state reconciliation. No real CRM has been connected or production data modified. Provider-specific contracts, production network policy and deployment concurrency still require validation before activation.

Backend coverage is in `tests/test_crm_connector.py`: local round trip, idempotency, stale review, target validation, uncertain responses, role/department access and tenant isolation. Local UI verification covers Super Admin configuration, testing, reviewed export and receipt refresh.
