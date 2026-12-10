# ICORENIC Super Admin

Standalone frontend for ICORENIC's enterprise operations team. Open `/Super%20Admin/index.html` on the main local server (port 5173).

## Implemented frontend workflows

- Platform overview with derived conversation metrics, outcomes, organization scopes, and attention queues.
- Organization creation and editing, starter departments from six sector playbooks, ownership, lifecycle status, and credit allowances.
- Department management and response targets.
- Agent configuration and department assignment, instructions, greetings, languages, service hours, handoff, readiness state.
- Searchable call activity, illustrative transcripts, outcomes, and linked enquiries.
- Enquiry status, priority, owner, notes, response targets, scoped exports.
- Knowledge draft editing, review state, version, plain-text import; no indexing is performed.
- Demo access code issuance (full value shown once), hash storage, expiration, revocation, organization suspension checks, department scope, viewer/manager client previews.
- Organization-level and department-level client views; viewer is read-only, manager can update enquiries.
- Usage planning, local audit history, preferences, light/dark appearance, responsive layouts.

All organizations and operational records are fictional. Data persists in browser local storage under `icorenic.super-admin.demo.v1`. This is a FRONTEND DEMO, not authentication or a secure tenant boundary. Anyone with browser access can inspect or alter local data and return to the admin demo. Do not use real customer data, real credentials, or publicly deploy this as an operational administration service.

## Code access demonstration

1. Open Organizations and select a client.
2. Issue an access code for the organization or one department; select Viewer or Manager and expiry.
3. Copy the displayed `DEMO-...` code. It cannot be displayed again after closing.
4. Open Client access → Open client entry, enter the code, and view the scoped workspace.
5. Return to the admin demo to revoke the code or change the organization lifecycle.

The preview is session-local; refreshing requires entering the demo code again. `Preview client` is an explicitly labeled administrator preview without code entry. Codes are not sent to anyone automatically.

## Production architecture / backend handoff

The production hierarchy is Platform → Organization → Department → Agent deployment → Call → Enquiry/case. Every operational resource must include `organization_id`; department-scoped resources also include `department_id`. Scope must come from a verified server session, never just a client selector or URL.

An organization code identifies the company or exchanges a short-lived invitation; it must not be a permanent shared password. Use an authenticated user account, invitation acceptance, expiring one-time exchange tokens, role/department grants, and server-side authorization. Super administrators require separate authentication and MFA. Production client access must not expose the admin shell, application data, or admin endpoints.

Suggested contract groups (to agree with backend owners):

- `/admin/organizations`, `/admin/organizations/:id/departments`, `/admin/deployments`
- `/admin/invitations` create/list/revoke; `/auth/invitations/exchange` (rate-limited, one-time, verified identity)
- `/workspace/me` with organization, department grants, roles, and capabilities
- `/workspace/calls`, `/workspace/calls/:id`, `/workspace/enquiries`, `/workspace/enquiries/:id/notes`
- `/workspace/knowledge`, version approval, indexing jobs, source references
- `/admin/usage`, `/admin/limits`, billing ledger and engine enforcement
- `/admin/audit-events`, append-only server history and controlled exports

Production permission layers: platform administrator, organization administrator, department supervisor, case agent, viewer. The demo's Viewer/Manager split demonstrates only the client read/update boundary. Backend checks must cover every read, export, write, audio URL, knowledge search, and websocket subscription. Avoid cross-tenant caching and enforce scoped foreign keys in the database.

## Sector configuration considerations

- Banking: department-specific approved rates with effective dates, product eligibility information, authenticated account access, escalations, customer disputes, approval boundaries.
- Insurance: policy versions, exclusions, claims intake, renewals, advisor handoff; no automated coverage or settlement promises.
- Healthcare: scheduling, administrative information, clinic-specific instructions, approved clinical/urgent escalation, restricted patient data.
- Delivery: verified order status, dispatch handoff, rescheduling requests, merchant accounts, failed delivery workflows.
- Corporate/PLC: business-unit hierarchy, brands, regional service rules, CRM/ERP integration, sales and service ownership.
- Government: department knowledge, public service information, multilingual access, application workflows, complaints and human review.

## Later operational modules

Phone numbers and IVR; live engine sessions; recordings with retention; queues and skill-based routing; human agent desktop; supervisor monitoring; outbound campaigns with calling rules and Do Not Call enforcement; CRM connectors; knowledge indexing; appointment/calendar integration; approved messaging follow-ups; quality review; incident management; service SLAs; SSO/MFA and SCIM; immutable audit logs; per-client deployment and backups; real-time service health; contractual reporting and billing.

These require backend services and acceptance checks. UI sample metrics are never production health or billing evidence.

## Validation

`node --test "Super Admin/model.test.mjs"`

`npm run check` includes the Super Admin JS files. `npm run build` copies only runtime files to `dist/Super Admin`; this README and tests are not exposed by the dev server's static allowlist.

## Client onboarding workflow

The Home page is a graphical control room. The implementation team's queue is available under Client onboarding (#onboarding). Use **Onboard client**, enter organization/contact details, then continue in the client's setup plan:

1. Client brief: ICORENIC implementation owner, target handover date, service goal, acceptance criteria, planned channel, deployment requirements, and dependencies.
2. Organization and teams: customize departments, owners, and response targets.
3. Call agent setup: assign agents to departments and configure languages, greeting, instructions, hours, and human handoff.
4. Knowledge and rules: approve department-specific information.
5. Test and review: save a manual review outcome and evidence. This does not run live engine tests. Configuration changes invalidate the review.
6. Client handover: issue scoped demo access and preview the client's dashboard. Production activation and client acceptance are separate requirements.

Progress is derived from saved records. Existing sample calls or an Active organization label do not mark setup steps complete. Monitoring is available under Operations report; client-facing overview remains focused on their service operation.

## Technical operations and client support

Technical operations has eight sections: service overview, servers/capacity, voice model plans, token/audio consumption, latency/errors, integrations, security/recovery, and incidents/alert rules. It defaults to **Connection view**: no live telemetry is connected and readings are unknown. **Explore sample data** is an explicit, session-local illustrative mode; measurements are not inferred from credits. Token input/output, ASR seconds, and TTS characters stay separate. No currency cost is invented without a price contract.

Editable frontend workflows: model/version/fallback plans, organization service-limit drafts, alert thresholds and response owner, recovery/retention requirements, incident impact/status/visibility, scoped support tickets, client-visible replies and internal team notes. None deploy models, enforce limits, start monitoring, send notifications, create backups, or change retention.

Client workspaces include Service status, Support desk, and Troubleshooting. Clients only see tickets in their organization/department and incident updates explicitly marked client-visible. Support notes marked internal are omitted. Client replies reopen resolved/closed tickets. Support tickets concern service problems; caller enquiries remain a separate workflow. Browser checks inspect capability availability only, with no microphone capture or network probe. Diagnostic details are included in a ticket only after an explicit checkbox selection.

Tickets/messages are LOCAL DEMO records, not delivered requests. The UI provides the known ICORENIC contact email as a fallback. The production support backend must deliver tickets, notify assigned staff, and enforce tenant and role checks.

### Suggested backend contracts for engineering review

- Admin telemetry: service/component/instance identifiers, environment, health state, observation timestamp, staleness threshold, CPU/RAM/GPU/VRAM/disk, concurrency, queue depth, restarts, capacity, and availability window.
- Model deployments: role, provider/model identifier, version, environment, rollout state, language/voice capabilities, fallback, health probes, validation evidence, and rollback target.
- Usage events: unique request ID, organization/department/agent/model, UTC timestamp, input/output/cached tokens as separate units, ASR duration, TTS characters/audio, retry linkage, billable status, price version, currency, and ledger reference.
- Request traces: end-to-end latency, queue/transport overhead, per-stage timings, sanitized error code, retry attempts, request correlation ID; no default prompt/audio/secret exposure.
- Integration health: last success, error and retry counts, queue age, failed-job reference, credential/certificate expiry metadata; secret values stay server-side.
- Incidents: affected organizations/services, severity, timeline, public/internal update separation, owner, maintenance window, and acknowledged/resolved timestamps.
- Alerts: metric, evaluation window, sustained threshold, recovery threshold, deduplication, routing, acknowledgment, escalation, and delivery receipts.
- Support: scoped tickets/messages, authorship, internal/public visibility, ownership, priority, resolution, reopen, attachment scanning, diagnostic consent, notification delivery, response targets, and audit events.
- Recovery/security evidence: last backup and restore-test timestamps, RPO/RTO, retention enforcement, access/MFA/SSO status, audit integrity, encryption and data-location metadata. Client-visible service summaries must exclude infrastructure and other tenants.

These proposed contracts need backend-owner agreement. UI drafts are not operational security, monitoring, billing, or compliance guarantees.


## Monochrome visual dashboard

Home (#overview) brings together client lifecycle distribution, period-filtered call activity, assigned agents, enquiries, onboarding progress, the voice pipeline and server workload. All client/call records in this preview are fictional; live infrastructure stays unknown until monitoring is connected. The optional sample workload toggle never represents real monitoring.

The How it works page has been removed; old links return to Home. Home, Private deployments, Reports, Current status, AI models and Servers have direct navigation links. The existing client setup flows and scoped client overview are preserved.

The interface uses white, black and neutral gray shades, including SVG charts, status badges and the optional dark theme. Status meaning is retained in text and border treatments, not color alone. Graphs include accessible descriptions; mobile layouts stack rather than overflowing.


## Client-controlled deployment and banking enquiries

Private deployments (#private or #private/<organization-id>) stores a per-client architecture DRAFT only. Options: client-owned servers, client-owned private cloud, and isolated client environments. Isolated mode rejects remote management, outbound telemetry and remote support. No endpoint, credentials, customer payload, actual connection or remote access is accepted by this planner. Changes invalidate the existing setup review snapshot.

The target private data plane includes telephony/audio ingress, ASR, conversation reasoning, TTS, retrieval, tool execution, recordings, logs, backups and fallbacks inside client-controlled infrastructure. A remote cloud model or fallback would break that boundary. The client owns keys, residency, retention, identity and audit controls. Operational telemetry defaults to none; optional aggregate sharing needs a client gateway with a strict allowlist and tests that exclude customer IDs, audio, transcripts, prompts, payloads, embeddings and unredacted logs. Counts and operational metadata also require client approval. This is an architecture proposal, not deployed isolation or regulatory certification.

The bank-owned tool gateway must validate a short-lived verification context bound to the customer, organization, session and allowed action on every request. Model instructions are not an authorization boundary. Use bank app/secure channel or bank staff for identity verification; do not pass passwords, PINs, CVVs or OTPs to the agent. ID/account numbers alone do not prove identity. Approved tools should expose narrow operations, not database queries. The bank retains credit eligibility and approval decisions. Failure, expiry and unavailability deny customer-specific operations and require re-verification or human handoff. No external data-processing fallback.

Example contract to agree with the bank/backend team: session-bound verification result (no raw identity proof), per-action permission check, public product information, minimal application-status response, bank-controlled application link, and human handoff. These operations run inside the client network. The ICORENIC central console receives no verification proofs, application details, customer-linked session IDs or personal transcripts. Existing sample call/client screens remain fictional demonstrations; production requires separate client-hosted storage/UI and server-enforced restrictions, not these frontend checks.

Support access is disabled by default. Any production support session requires a named identity, client approval, limited task/role, MFA, short expiry, client-owned audit and revocation through the client's gateway. The frontend only records a proposed access mode; it does not grant access. Isolated deployments use client-operated support and reviewed diagnostics. Reference: https://www.nist.gov/publications/zero-trust-architecture .

## Profile and notifications

The generic illustrated avatar can be replaced with a PNG/JPEG/WebP up to 2 MB through the profile editor. Images are cropped/resized locally and stored as a small raster data URL in local browser storage; no upload is sent. Profile changes do not change permissions. Success toasts and recent saves use green, warnings amber, and errors red. Notifications represent local records; server health alerts remain unconnected.

## Client database, storage and mandatory recording plan

Route: `#storage/<organization-id>`; **Data & recordings** in navigation and linked from Private deployments. Drafts are saved per organization as `org.storagePlan`; changes invalidate prior setup-review snapshots. Existing local demo data is preserved. This preview uses browser localStorage for configuration only: it is not a database/recorder integration. Do not put real customer records, endpoints, secrets or recordings into this demo.

The page contains database/audio-store planning, retention and backup targets, warning/critical thresholds, an audio-capacity estimate, recording scenarios, an explicitly fictional recording register and monitoring requirements. Recordings are mandatory in the proposed policy, with no off switch. A successful call outcome must never be taken as evidence that audio exists. The older platform recovery form no longer sets a competing global recording-retention period.

### Backend handoff: enforce within the client environment

- Operational database: client-owned PostgreSQL or a reviewed client database, isolated by client deployment. Store organizations, departments, users/roles, agent versions, calls, call legs, recording manifests, permitted inquiries, hold/retention events and playback audit records. Customer applications remain in bank systems and are reached only via narrow bank-authorized APIs. Central ICORENIC storage holds configuration/service metadata only, under the client's sharing policy.
- Object/file storage: keep encrypted caller/agent audio, transcripts and documents in the client environment. The database references private objects; it does not embed large audio blobs. Use client-managed encryption keys, authenticated storage access and separate permissions for recording, playback, export and deletion.
- Recording manifest contract (proposed, not an existing API): tenant/department/call/leg ID, agent version, segment sequence and timestamps, storage reference, codec/channels/combined bitrate, duration, checksum, coverage/gap markers, notice-policy version, status, retention expiry and hold references. Never store secrets in diagnostic text. Record states such as pending, capturing, protected, uploading, verified, incomplete, failed, held and expired with immutable audit events. Only the recorder plus storage-verification service may report verified status; human edits cannot fabricate recording evidence.
- Require recorder preflight before automated conversation. Cover inbound, outbound, browser and transferred legs. Capture the recording notice according to the client-approved policy. Log unsuccessful/no-answer calls without inventing an audio file. Reconcile connected calls and recording manifests to detect missing/partial recordings and handoff gaps.
- Route PIN/password/OTP/card-security-code entry through a separate client-controlled secure channel. Suppress sensitive audio/DTMF before it reaches recorder, transcription, model prompts, debug logs or temporary buffers. Keep timestamped protection markers, never secret values. Unexpected sensitive capture needs restricted incident handling and client-approved remediation; a privacy gap is not an uninterrupted recording.
- On recorder/key/disk failure, stop automated customer-specific work and use a client-approved recorded fallback, or safely terminate. Raise a critical client-side incident. Encrypted bounded local buffering and resumable/idempotent upload may recover available segments, but cannot justify silent unrecorded handling. Verify checksums, durations, segment sequence and durable upload before finalization; preserve incomplete status where gaps remain.
- Playback occurs in the client-hosted dashboard, with authenticated organization/department authorization checked for every request, short-lived object access and an audit reason. Downloads are a distinct privilege. Never grant ICORENIC super-admin default playback or copy customer-linked recording IDs into central telemetry.
- Retention is per client and approved before activation. Suggested numbers in this frontend are not legal requirements. Holds block expiry and have a custodian/review date. Deletion must reconcile audio, transcripts, embeddings, search indexes and replicas. Backups have separate approved expiry; restore procedures reapply deletion tombstones and holds so deleted records are not resurrected. Do not configure irreversible object locks from this preview.
- Backups and disaster recovery: encrypted copies in client-approved locations, database recovery logs where supported, recovery targets, restore-test evidence, key-recovery procedures and monitored failure alerts. A successful backup is not proof that restore works. Database recovery reference: https://www.postgresql.org/docs/current/continuous-archiving.html
- Monitoring contract: aggregate database reachability/connection pressure/slow queries/replication lag, storage available/used/failed writes, recorder coverage and upload backlog, key access failures, backup age and recovery lag, restore-test freshness, denied playback, hold counts and retention-job failures. Central transmission is disabled unless client-approved; raw records and customer-linked identifiers stay local.
- Capacity calculation uses decimal GB: `minutes/day × 60 × combined kbps × 1000 / 8 / 1e9 × retention days × stored copies`. Combined bitrate already includes all recorded channels. The estimate excludes database, transcripts, indexes, backup history, container overhead, encrypted buffers and spare capacity; engineering sizes these separately.

Payment-recording reference: https://www.pcisecuritystandards.org/faqs/1210/ — sensitive payment authentication data must be prevented from being recorded where technology supports it; this UI does not assert PCI compliance. Client policy and applicable requirements determine notices, permissions and retention.

## Detailed client profiles and industry catalog

Client profiles use `#organization/<organization-id>/<tab>` with summary, teams, knowledge, connections, outbound and readiness tabs. The Capital Leasing example is available from Clients or Client onboarding, and at `#organization/org-capital-example/summary` after creation. Creating it again opens the existing example without replacing edits. Profile, source, connection and campaign changes invalidate earlier setup reviews.

The industry catalog contains 156 searchable choices across 16 groups. Playbooks create suggested starting departments and use cases; they are not validated operating rules for every industry. Customize department names, responsibilities, policies and acceptance criteria with each client.

### Capital Leasing example

AMW Capital Leasing and Finance PLC public contact information and product categories were checked on 2026-12-09 at https://www.capitalleasing.lk/ and its public product pages. Public sources are linked in the profile. This example does not establish a customer relationship with ICORENIC. No internal system, customer dataset, contract, rate, eligibility rule or technical access has been verified.

The six departments, six draft agents, knowledge-source records, three tool plans and outreach campaign are proposed demonstration configuration. Internal owners remain to be assigned. The example imports no customers, call records or recordings and makes no external connection.

### Knowledge and customer-data boundaries

Knowledge-source drafts record department, source type, public URL, classification, version, content scope, owner, reviewer and review dates. Approved drafts require review evidence and valid dates; expired or future-effective sources are not ready for use. Approval does not crawl, upload, index or test a source. Private customer information belongs behind scoped client-owned tools rather than a general product-knowledge index.

Connection plans describe allowed operations, minimal returned fields, verification, failure handling, department ownership and contract reference. They never accept credentials or establish database access. Read-only database views cannot be configured for writes. Confirmation-required writes are proposals for narrowly scoped request operations, not unrestricted database mutation.

Production engineering must implement client-side ingestion, document parsing, source/version identity, tenant and department access checks before retrieval, citations, expiry/revocation propagation, deletion from embeddings and indexes, retrieval evaluation, conflict handling and prompt-injection defenses. Tool execution must independently enforce identity, session scope, operation permissions, minimal outputs, idempotency for writes, confirmation and auditable failure handling. The model and this frontend are not authorization boundaries.

### Cold calls and other outbound campaigns

Campaign drafts support cold outreach, requested callbacks, payment reminders, renewal reminders, appointment reminders and feedback. Each draft belongs to one organization and department with a matching assigned agent. Fields include owner, client-held audience reference, permission evidence, suppression-list reference, approval reference, timezone, calling window, attempts, retry delay, daily call cap, credit cap, introduction and human handoff. No phone list is imported into the central demo.

Recording, suppression checks and opt-out handling are mandatory planning requirements. Saving or reviewing a draft does not authorize calls. The illustrative scenarios show why a call is blocked or deferred; they do not evaluate a real recipient. Production activation requires client approval, verified agent configuration, permissions and suppression checks at dial time, local-time windows, attempt history, atomic spending reservations, carrier/recorder readiness and a stop mechanism. Opt-outs must cancel queued retries and propagate to future campaigns. All these controls require backend enforcement; this UI has no dialer.

Backend contracts should include campaign revisions and approvals, immutable audience references, eligibility decisions with reason codes, suppression freshness, local-time scheduling, per-recipient attempt history, spend reservations/reconciliation, recording manifests, outcomes, handoff and cancellation events. Keep recipient identifiers and call content inside the client deployment; share only client-approved operational metadata centrally.

## Client operations web workspace

The client directory now opens `#organization/<id>/dashboard`. Guided setup has a prominent **Open client dashboard** action. This is a desktop-oriented web application, not a packaged native application. The client profile includes Operations, Connections & code, Phone numbers, Response timing, Credits & billing, and Access & licence alongside the existing team, knowledge and campaign tools.

- **Operations:** clickable service pipeline, local configuration readiness, assigned agents and phone-route counts. Live calls, latency and credit balance remain unknown without a connected runtime. No fictional measurements are presented as live health.
- **Connections & code:** form and validated JSON editor for environment, HTTPS client gateway, health/verification/lookup paths, private DB adapter identifiers, client-secret-store reference, response mappings, timeouts, concurrency and read retries. Configuration export is a proposed `icorenic.client-runtime.draft.v1` contract. It contains infrastructure metadata, not secret values. Local validation is explicitly distinct from a live handshake. No SQL or arbitrary scripts execute in the browser.
- **Phone numbers:** E.164 validation, carrier/trunk references, client-owned department/agent assignment, direction and human fallback. Saving neither provisions a number nor routes carrier traffic. Recording cannot be switched off. Number ownership is a pending reference, not verified evidence.
- **Response timing:** configured target and unknown p50/p95 live readings. Four explicitly synthetic scenarios illustrate verified, unverified, timed-out and general-information calls, with labeled per-stage bars. Durations are fixed examples, not real measurements. Unverified callers never trigger the illustrative private lookup. Verification is a pre-existing context; human verification duration is outside the turn measure.
- **Credits:** no assumed prices. A versioned rate card calculates ASR minutes, TTS thousands of characters, input/output thousands of tokens and carrier minutes separately. Fractional units with six-decimal line rounding; total is the sum of rounded lines. An idempotent synthetic ledger preserves each entry's rate snapshot. Sandbox remaining = configured opening credits minus synthetic charges; sandbox cap remaining = configured cap minus charges. Reject insufficient budgets and invalid/negative quantities. Live wallet, live usage ingestion and reservations are not implemented. Budget and rate edits are local planning only.
- **Access & licence:** demo workspace entitlements scoped to organization, workspace reference, environment, seats, concurrency and expiry. A random demo key is shown once and only its hash is stored. Revocation affects the local register; production activation is not implemented. Keys do not replace authenticated users, SSO or role authorization.

### Backend contracts required to make the control console operational

These are proposed interfaces for agreement, not existing endpoints:

1. Configuration service: authenticated tenant-scoped revision CRUD, schema validation, redacted reads, approval, signed deployment bundles, apply/rollback job status and immutable audit. Secrets are submitted to a client-controlled vault through a dedicated secured flow, never localStorage or configuration JSON.
2. Connector execution: client-owned worker resolves references, validates TLS and service identity, checks scoped verified-caller context and row permissions, executes only approved read operations, strips disallowed response fields and returns sanitized health evidence. Connection tests run here, not from the browser; control destinations and egress to prevent SSRF. Client-local ASR, reasoning, RAG, TTS and recording preserve the private-data boundary.
3. Phone provisioning: verify carrier/number ownership; provision trunks, authenticated call events and approved caller ID; apply route revisions with test and rollback. Enforce recording preflight, limits, failover, permitted hours and opt-outs before dialing.
4. Telemetry stream: per-client aggregate observations with timestamps, window, sample counts, p50/p95/p99 and staleness. Client-local traces correlate speech endpointing, queueing, ASR, verification, retrieval, tool, model and TTS timing without leaking caller data to central monitoring.
5. Billing: server-issued event IDs and rate versions, authenticated usage intake, atomic credit reservations, incremental settlement, deduplication, refunds/adjustments and reconciliation. Server-side authorization and transaction locking enforce zero-balance/cap stops across concurrent calls. Separate platform allowance, wallet balance, reserved credits and spend limits. No synthetic ledger becomes a production invoice.
6. Licensing: server-signed workspace entitlements, subscription status, expiry and revocation checks, seat and concurrency enforcement. Platform entitlement is distinct from client entitlement. Authenticate people separately; a licence key alone cannot unlock another organization's data.

No private endpoint, real customer data, carrier routing or actual wallet was connected by these frontend changes. Existing client records are preserved. Configuration and phone-route edits invalidate old setup-review snapshots.

## IVR call-flow builder

Route: `#organization/<organization-id>/ivr` (**Call flows & IVR**). Create one inbound flow per client, bind multiple client-owned inbound numbers, and customize up to twenty menus with digits 0–9. The starter creates a language menu and Sinhala/Tamil/English service menus from existing departments and agents. Service labels and translated prompts must be reviewed by the client; default department labels may remain English until edited.

Menus support destinations to another menu, an organization-scoped agent, human assistance or ending the call. Configure exact spoken aliases (comma separated), menu wait, retry count, service days, timezone, same-day opening/closing hours, holiday dates, closed message/action, fallback queue reference and maximum queue wait. Recording remains required. `#` repeats the current menu and `*` returns to the prior menu. Retries are additional attempts after the first failure; two retries means the third invalid/timeout input follows the failure action. Back/repeat controls do not replace graph validation. The simulator caps interactions at fifty steps to avoid unbounded loops.

The interactive preview is a deterministic text state machine: it neither records, plays prompts, listens to a microphone, runs ASR, dials, checks a database nor charges credits. Keypad and typed speech inputs share the routing model. Spoken matching normalizes Unicode/case/whitespace and uses exact configured aliases, not fuzzy NLP. Scenarios cover forced open/closed/holiday, the current timezone schedule, unavailable agent, queue timeout and recorder failure. Recorder failure blocks the greeting. Private-record verification remains a separate mandatory agent/tool boundary after IVR routing. Caller language persists through service menus.

Configuration validation blocks missing/out-of-client destinations, ambiguous aliases, digit/control conflicts, missing language capability, cycles, unreachable menus and missing/unavailable inbound number assignments. The entry menu cannot be removed, and a linked menu must be unlinked before deletion. Empty drafts can be edited but cannot be published. Agent readiness and carrier provisioning are runtime checks, not inferred from configuration.

Publishing requires reviewer/evidence and saves an immutable local snapshot with a monotonically increasing version. Selecting a prior snapshot restores the draft and local selection after confirmation; newer history remains intact. A version is revalidated against current client references before restore or export. Draft edits invalidate the guided setup review. The JSON export (`icorenic.ivr.draft.v1`) and combined runtime export include only the selected local snapshot, not unpublished changes. They are proposed contracts, not carrier deployment requests.

### Runtime integration handoff

The client-owned telephony runtime must map authenticated inbound number events to the approved published IVR revision. For a number assigned to IVR, the flow takes precedence over its simple direct-agent route; do not route directly to that agent before language/service selection. Existing direct routing remains applicable to numbers not bound to IVR. Snapshot activation needs atomic version selection, rollback and deployment acknowledgments. Keep a pinned revision throughout each active call.

Implement DTMF collection, prompt playback/TTS in the selected language, optional client-local speech recognition with confidence and ambiguity handling, input timers, bounded retries, queues, live agent availability, transfer outcomes, closed schedules and recording preflight in the runtime. End safely if an approved recorded human fallback cannot be reached. The frontend's timeout buttons simulate elapsed events rather than measuring a timer. Timezone policy is explicit; overnight windows are not supported by this version.

Proposed event contract: client-local call/session reference, organization, flow revision, node, event sequence, timestamp, language, input kind, route result, sanitized error and disposition. Never send raw utterances, DTMF secrets, caller IDs or private transcripts to the central console by default. Reporting should aggregate menu selections, abandonment, no-input/invalid counts, transfer success and duration, with sample windows and freshness. Real reporting remains unconnected. Runtime consumes credit reservations and recording policy from the existing proposed services; menu text preview does not debit the sandbox ledger.

## Named AI agents and workspace provisioning

Each service agent can use one of ten catalog voice identities (five female and five male) with a separate caller-facing name. Defaults are Nethmi, Dinithi, Yasara, Anudi, Senuli, Sahan, Kavindu, Dinuka, Tharindu and Isuru. Voice descriptors are proposed copy, not measured acoustic characteristics. Real voice IDs, samples and supported languages remain unconnected. The runtime export carries scoped catalog IDs, names and mandatory AI identification; engineVoiceId remains null until the client-owned runtime is integrated. IVR preview identifies the assigned AI agent after service selection. Different agents can reuse a voice without sharing their custom names.

Super administrators configure identities under Agent voices. In client preview, Managers may change only voice and caller-facing name for agents within their organization and department; Viewers cannot save. This is local demo role behavior, not authenticated security. Production must validate role, tenant, department and exact fields server-side on every update and synchronize names with approved language-specific greetings.

New organization onboarding reserves a proposed unique local subdomain and prepares a random show-once demo application key. Existing organizations have a Prepare workspace & demo key action under Access & licence. Example: https://amwcapital.icorenic.com with a separate workspace reference. No DNS records, TLS certificates or real accounts are provisioned. Names are only unique among this browser's records; production requires an atomic global reservation service, reserved-name controls, verified domain ownership and protection against abandoned tenant-domain reuse.

Only the demo key hash persists. It is not a production signed entitlement and grants no data access. Reissue/revocation stays in the demo licence register. Server licensing must bind tenant/environment, expiry, seats and concurrency; support rotation, revocation and audit; and keep signing keys in managed server-side storage. Never place activation secrets in a workspace URL or localStorage.

Authorization gate shows separate administrator and caller boundaries. Local onboarding review binds organization identity, profile, workspace, automatic licence and connection/private-deployment configuration. It requires different typed requester/reviewer identities, evidence and a 24-hour window; changes to those fields mark the review stale. This review is not a general release approval for agent/IVR changes. Typed identities are not verified people. Local approval cannot activate production services. Production requires authenticated SSO, MFA for sensitive actions, server-derived tenant scope, least-privilege roles, independent reviewer checks, signed revision-bound decisions, expiry and tamper-resistant audit. Caller verification must be independently enforced at each private tool operation, tied to the caller session, customer, purpose and permitted fields; a licence, voice, phone number or ID number is not authentication.

## Company campaign ownership and demo-to-production handover

Company previews now have **Cold call campaigns** at `#campaigns`. The Super Admin client profile retains **Cold calls & campaigns** for oversight, with **Open company setup** to enter the clearly labeled local Manager preview. ICORENIC creates/maintains core agents; company Managers create and edit scoped campaigns, choose an already assigned agent, and provide campaign-specific knowledge. Viewers cannot mutate. Department Managers cannot access other departments or request organization-wide licences. The frontend role checks are demonstrative, not an authenticated security boundary.

Campaign setup supports:
- Existing purpose, company owner, department/agent, opening script, handoff, permission/suppression references, calling timezone/window, attempts, retry spacing, daily limit and credit cap.
- Up to 200 fictional manual contact numbers in international format, duplicate removal, or a company-owned database/CRM audience reference with contact/phone/permission/suppression field mapping. Database selection clears the demo list. No credentials, query execution or bulk customer-data transfer is implemented.
- Outgoing caller ID and company ownership/carrier reference. Saving does not verify number ownership or provision a carrier.
- Objective, product facts, objection responses, desired outcome, knowledge owner/version and approved tool reference. These fields never modify the agent's core instructions, permitted tools or readiness.
- A revision-aware setup checklist and local company review submission. Editing plan or briefing resets the review. Submission does not dial or approve production activation.
- Text rehearsals for interested callers, opt-outs, private-information requests and database failure. The displayed script and facts come from the saved campaign; outcomes are deterministic illustrative behavior. No LLM, ASR, TTS, customer lookup, call record or credit deduction is generated.

ICORENIC oversight hides the entered recipient numbers and caller ID, showing setup summaries. Company users can reopen their own number list. All data in this frontend still shares browser localStorage, so this is not physical tenant isolation. Never load actual customer contact lists here. Real lists belong in authenticated client-side storage with encryption, retention/deletion, purpose and row permissions. Approved operational aggregates, not customer-linked payloads, should feed the central console.

**Production licence handover:** an organization-wide company Manager references a current demo entitlement, pilot acceptance, contract, deployment and requested seats/concurrency/expiry. ICORENIC records a separate review with evidence. Requests bind workspace configuration and reject changed configurations, invalid/expired base licences or self-review labels. Review outcomes are Request changes or Ready for secure issuance. Neither creates a production key, changes a demo key, enables calls or activates the domain. Review identities are typed demo labels. A new company request is required after changes; prior records remain visible. A server must authenticate reviewers, enforce separation of duties and perform actual signing.

### Proposed backend handoff (not implemented endpoints)

- Tenant-scoped campaign draft/revision APIs, separate company edit and ICORENIC agent-maintenance permissions; compare-and-swap revision writes and immutable approved snapshots.
- Client-owned audience ingestion/query jobs with per-contact eligibility, row filtering, deduplication, current suppression checks, recipient timezone/calendar, retention and per-recipient attempt history. Raw numbers never enter the central monitoring API.
- Campaign briefing review/indexing in the client environment, source versions/expiry, retrieval checks and prompt-injection defenses. A tool reference must resolve only to already approved agent capabilities.
- Activation preflight: signed production entitlement, company approval, assigned agent revision, verified caller ID, healthy recorder/carrier, source readiness and atomic campaign/workspace credit reservations. Recheck at each dial; fail closed and provide pause/cancel controls that actually cancel pending attempts.
- Authenticated runtime events: tenant, campaign/revision, call/attempt reference, sequence, timestamp, status, sanitized outcome, latency and versioned usage quantities. Aggregate these for oversight; store recordings and individual-call details locally with access/audit controls. The current outcome tiles are unknown, never fake live counts.
- Licensing service: company request -> authenticated independent review -> server-signed tenant/environment-bound entitlement -> activation receipt. Verify configuration revisions and evidence, atomically reserve seats/concurrency, enforce expiry/revocation, audit issuance, expose safe status reads and show activation material once through a secured client delivery channel. Never put signing keys in browser code or reuse demo keys as production keys.

## Server-backed client data

The **Data & integrations** tab now connects to the Node backend for original document storage, extraction, review, keyword retrieval and configured read-only connectors. See [server setup and operating boundaries](../server/CLIENT-DATA.md). Other client configuration remains browser-local. A static deployment alone does not run the data service.

## Jetwing hospitality workspace

Open **Clients → Jetwing workspace → Hospitality & guests**. Onboarding preserves subsequent edits and creates eight department agents, multilingual IVR drafts, three verified public property references and eight hotel integration contracts. Property policies, guest follow-ups and rate-rule calculations are saved locally; there are no seeded guest transactions. Booking, POS order, payment, inventory and private stay operations remain disconnected until the hotel authorizes its integrations. A saved request or policy calculation is never a hotel confirmation.

The public references were checked on 2026-12-09: https://www.jetwinghotels.com/, /contact-us/, /faq/, /dining/, /special-offers/, /jetwingbeach/, /jetwinglighthouse/ and /jetwinglake/. Source references need client review before agent use. Live hotel prices, discounts and property-specific operating promises are deliberately unfilled.

## Naturals salon workspace

Open **Clients → Naturals workspace → Salon & appointments**. The idempotent setup creates seven agent departments, multilingual IVR drafts, the public branch directory, selected published service prices, and six integration contracts. The source is https://naturals.lk/ (services, locations and bridal pages), checked 2026-12-09. Preserve “from” prices and treatment variants. Public references start unapproved; no customer records or confirmed appointments are seeded.

Branch and service editors, scoped review/expiry checks, caller-guidance checks and appointment/callback requests save browser-local configuration. Live staff/resource availability, booking transactions, deposits, reminders and client authentication remain disconnected. A caller’s preferred date is not a reserved slot. Sensitive suitability questions go to salon specialists, and private consultation details remain in salon systems. The Data & integrations tab provides server-backed upload storage and read-only configured API connectivity.

## Industry service modules

The Industry playbooks page prioritizes ten outcome-focused services: admissions, vehicle sales/service, salons, clinics, e-commerce, couriers, hospitality, property, repairs and restaurants. The broader industry catalogue, including banking and government, remains available.

New-client onboarding recommends a module from the company industry, or lets an administrator choose a primary service and additional services. Existing clients use **Customize services**. The client Operations page reflects enabled services; shared call monitoring remains under **Call operations**. Education, salon and hotel catalogues retain their existing structures and routes. Disabling a module preserves its records and pauses agents generated by that module; re-enabling returns those agents to Draft.

The seven additional service desks include typed catalogue forms, approval windows, client-reference request queues, staff resolution tracking, editable follow-up/latency targets, agent instructions, workflow checks and disconnected API connection plans. Catalogue prices are references; no live stock, availability, totals or confirmed transactions are invented. Request status never constitutes a booking/order confirmation. Private lookups need verified client-system authorization; external writes need client confirmation, idempotency and authoritative acknowledgment.

These module configurations and queues persist in this browser's existing local workspace store. The separate server-backed Data & integrations service can hold source documents after registration; it does not yet execute these industry transactions. Production identity, role enforcement, vendor adapters, voice runtime and transaction webhooks are still required for live operation. No new client API credentials, phone lines or production licences are issued by module selection.

Shared status badges use the existing semantic colours with a solid dot, matching outline and neutral background in light and dark themes.

Validation: `node --test tests/industry-workspaces.test.mjs`, `node --test "Super Admin/model.test.mjs"`, `npm test`, `npm run check`, and `npm run build`.
