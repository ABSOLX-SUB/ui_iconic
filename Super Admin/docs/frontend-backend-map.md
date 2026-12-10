# Frontend → backend contract

Audit baseline: existing design and routes remain the integration contract. `source-controls.md` inventories literal and dynamic controls with source locations. A proposed endpoint is not an implemented endpoint. Existing local actions remain honestly labelled local previews; they are not silently migrated to production.

| Existing route / surface | Cards, tables, filters, forms and actions | Required API / events | Permission | Current integration |
|---|---|---|---|---|
| overview | organization counts, calls, outcomes, activity, scope | GET /v1/platform/overview; operational events | platform.read | Browser-local derived sample data |
| organizations, organization/:id/summary | client table, search/filter, profile create/edit | /v1/platform/tenants; /v1/workspace | tenant.manage / workspace.read | Local profiles; new voice slice has separate synthetic workspace |
| onboarding, setup/:id/:step | brief, departments, readiness, review, handover | tenant readiness + scoped setup revisions | tenant.manage | Local drafts |
| departments, teams | ownership, SLAs, agent assignment | /v1/departments | workspace.manage | Local drafts |
| agents, organization/:id/voices | agent cards/edit, languages, voice name, status | /v1/agents; versions; validate; publish | agent.read/write/publish | Existing config stays local; explicit browser-test import saves a server draft |
| agents: Browser test panel | connection, save draft, validate, publish, start/end, interrupt, transcript/history | /v1/dev/session; /v1/agents; /v1/voice/sessions; /v1/calls | agent.write/publish; call.start/read/end | Implemented and browser-tested, scripted text only; no audio transport |
| calls | call search/filter, transcripts, outcome/detail/export | /v1/calls; /events; /transcript; /recording-access | call.read; recording.read; export | Existing sample table retained; server history added separately with source label |
| inquiries, support, troubleshoot | case status, notes, assignments, tickets | /v1/cases; /v1/support/tickets | case.write / support.scoped | Local records |
| knowledge | draft guides, text upload, approval | /v1/knowledge; ingestion jobs | knowledge.write/review | Old guide forms local |
| organization/:id/data | upload, inspect, approve/archive, organize, search, connector test/sync/lookup | existing /api/client-data/workspaces/:id/* | local operator only | Genuine Node/SQLite API; not exposed to untrusted call tools |
| organization/:id/connections | gateway, endpoint/code, CRM/ERP/MCP settings | /v1/integrations; validation; secret references | integration.manage | Draft settings plus existing restricted JSON connectors |
| organization/:id/phones, ivr | number assignment, routes, language menus, call-flow preview | /v1/numbers; /v1/routes; /v1/ivr/versions | telephony.manage | Local simulations; no carrier |
| organization/:id/runtime | stage timings, scenarios, percentiles | /v1/analytics/latency; call events | telemetry.read | Existing timings synthetic; new test panel reports measured text-worker round trip only |
| organization/:id/security | caller verification, permissions, sensitive tools | caller identity verification; tool grants | security.manage | Local policy drafts, not identity proof |
| access, portal, licences | issue/revoke code, licence draft, client preview | invitations, memberships, sessions, licence lifecycle | identity.manage | Demo access does not authenticate backend |
| private, storage | hosting, trust boundary, storage/recording policies | deployments, retention, private recording access | deployment.manage / recording.manage | Local requirement forms |
| technical/*, service | models, health, servers, capacity, alerts, recovery | /health/ready; /v1/platform/health/providers/limits | platform.ops | Existing figures synthetic; new API health and worker heartbeat real |
| insights, usage | charts, date/scope filters, metrics, exports | /v1/analytics; /v1/usage | analytics.read | Existing sample aggregates |
| organization/:id/costs, credits | resource assumptions, packages, rates, campaign forecasts, CSV | usage meters, plans, wallet, rate versions | billing.read/manage | Illustrative calculator, no real charges |
| campaigns, organization/:id/outbound | contacts, suppression, schedules, start/pause, review | /v1/campaigns; consent checks; durable dispatch jobs | campaign.manage / outbound.execute | Local drafts; execution remains blocked |
| industry-specific education/salon/hospitality/etc. | catalogues, availability, booking/order/lead queues | typed business adapters and idempotent actions | scoped business permissions | Local catalogues; no external transaction success |
| templates | industry search/filter/select | playbook catalogue + tenant capabilities | tenant.manage | Local catalogue |
| audit | audit table/scope/export | /v1/platform/audit | audit.read/export | Old log local; new backend writes attributable audit rows |
| settings/profile/theme/notifications | appearance, search, menus, profile photo, preferences | appearance local; /v1/me/preferences; notifications | self / workspace.manage | Appearance intentionally local; alerts synthetic |

All connected controls need a loading state, disabled duplicate submission, visible recoverable error, scoped empty state and retry. New voice controls use these states and never interpret a network failure as success. Logout/end must release browser media. New server records are not merged into fictional sample metrics.

Missing surfaces: production SSO/MFA for Super Admin, owner invitation acceptance, actual operator queues/listening, recording consent collection, production deployment/provider credentials and financial approval. These are not solved by inventing a second dashboard.

## Parent application boundaries

| Existing surface | Required server behavior | Observed state |
|---|---|---|
| Public home, product/pricing/docs, Enterprise sales CTA | Public content; sales link; no inferred purchase | Existing static routes retained; sales email remains sales@icorenic.com |
| Parent account signup/sign-in/recovery | Supabase identity and owner memberships; verified session renewal | SDK and forms exist; empty public identity configuration; no production login tested |
| Agent overview/editor/preview | Tenant-scoped draft/version lifecycle, real call admission and history | Existing browser-local editor and preview preserved; new Python panel does not silently change these routes |
| API/MCP workspace, keys, integration examples | Server-held credentials, scoped key issuance/revocation, tool catalogue and audited execution | UI/examples only where no genuine API exists; production credentials must never be stored in frontend code |
| Shared account/settings/usage | Signed identity, self preferences, scoped authoritative usage | Appearance local; usage previews not converted into charges |

## Connected local panel control contract

All requests use the existing origin through `/api/voice`, an HttpOnly local-development session cookie and `X-Voice-CSRF`. The local seed has only `local-voice-lab` membership. These are not the existing client access codes.

| Control | Implemented request | Result / failure behavior |
|---|---|---|
| Connect local workspace | POST /v1/dev/session; GET /v1/me, /v1/providers, /v1/agents, /v1/calls | Shows API/worker status and server records; offline error is recoverable |
| Saved test agent | GET /v1/agents?tenant_id=local-voice-lab | Restores server revision; selection disabled during a test |
| Save test draft | POST /v1/agents or PUT /v1/agents/:id | Validated fields, membership and expected revision; stale edit returns 409 |
| Validate & publish | POST /v1/agents/:id/validate, /publish | Immutable configuration version; does not deploy a production agent |
| Start simulation | POST /v1/voice/sessions | Worker, permission, language, concurrency and idempotency checks; frozen revision |
| Microphone call | Disabled | Real mode returns 503; no provider/audio success implied |
| Send message | POST /v1/calls/:id/turns | One pending turn, bounded text, deduplicated key; no automatic external action |
| Interrupt | POST /v1/calls/:id/interrupt | Invalidates generation and cancels queued/running work |
| End test / close panel | POST /v1/calls/:id/end | Idempotent terminal state; close does not claim hang-up if API cannot confirm |
| Transcript polling | GET /v1/calls/:id/events?after=:cursor | Tenant/user authorization on every poll, ordered cursor, 200-event bound |
| Refresh history / Transcript / Resume | GET /v1/calls and /:id/events | Database records survive reload; terminal records read-only; active call can resume polling |

No generic catch-all success endpoints were introduced. Unconnected controls still follow their previous local behavior; the proposed route-level endpoints above are backlog contracts, not fabricated implementations.

## Client email invitations

Client access, organization profiles and onboarding handover now open a server-backed invitation manager. See [client-email-invitations.md](client-email-invitations.md) for implemented routes, permissions and verification. Local mode prepares explicitly unsent previews. Real email requires production identity, SMTP and the separately built client activation page. Existing local preview codes remain separate; invitations do not grant Super Admin access or activate licences.

## Implemented company call activity extension

See [CALL-ACTIVITY.md](../backend/CALL-ACTIVITY.md) for the current endpoint/control map. Client conversations, outcomes, reports, overview and CSV use scoped persisted events when sample mode is off. Super Admin exposes those records through **Connections & code → Server call history**. Existing global sample/planning screens remain separate. Telephony, recordings and billing are not implied by a stored event.
