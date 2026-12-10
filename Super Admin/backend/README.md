# Local voice workflow

## Client workspace information chat

`workspace_chat.py` provides authenticated `/v1/client-portal/{org_id}/assistant` and administrator-only `/v1/client-workspaces/{org_id}/assistant-preview` POST routes. Each request rechecks membership, suspension and department scope. Local lookup is available without credentials. Optional generative answers require explicit `WORKSPACE_CHAT_LLM_ENABLED=true` plus server-only `VOICE_LLM_BASE`, `VOICE_LLM_KEY` and `VOICE_LLM_MODEL`; the base must use HTTPS and `/chat/completions` is appended. This does not activate voice calls. Real-provider answers and language quality remain unverified.

`workspace_samples.py` generates clearly labelled fictional activity only for local workspaces/admin previews when `sample=true`. Actual runtime metrics remain separate and unavailable. No fixture calls, enquiries or credits are persisted. See the Client Dashboard README for UI behavior and limitations.

This milestone adds a real management API, database-backed agent revisions and call history, and a separate **scripted text worker** to the existing dashboard. It does not yet implement microphone audio, ASR, LLM inference, TTS, LiveKit rooms, telephony or recordings. All test records live in a separate `local-voice-lab` tenant. Client databases and real wallets are untouched.

## Start on Windows

From this directory, using Python 3.12:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\start-local.ps1 -Service init
```

The `.venv` is already installed on this machine. If `py` is absent, supply the path to an installed Python 3.12 executable. The Python runtime bundled with Codex was used for this checkout. The pinned requirements include LiveKit SDKs for the proposed later media worker; their presence does not enable live voice.

Run these in three terminals; Ctrl+C stops each service:

```powershell
.\start-local.ps1 -Service api
.\start-local.ps1 -Service voice
.\start-local.ps1 -Service maintenance
```

Run `npm start` from `D:\ICORENIC VOICE WEB` in a fourth terminal. The existing server proxies `/api/voice/*` to the fixed loopback API at port 8010. The frontend remains at `http://localhost:5173/Super%20Admin/index.html#agents`.

Use **Browser test → Connect local workspace → Save test draft → Validate & publish → Start simulation**. Type a message. To test a persisted action, ask for a callback, then type `confirm synthetic callback`. No person is contacted. **Interrupt** cancels the current worker generation; **End test** ends the session. History is available in this panel and **Call activity → Server test history**. Reload and reconnect to inspect earlier transcripts.

The local session uses an HttpOnly SameSite cookie and an in-memory CSRF token. It is available only with `VOICE_DEV_AUTH=true`, a loopback peer/host and the configured same-origin browser. It is an operator development mode, not a production login. It grants access only to the seeded synthetic workspace. Do not expose these local services on a public interface.

## Storage and concurrency

`private/voice.sqlite` contains memberships, agent drafts, immutable versions, calls, durable jobs, events, callback test records, audit rows and hashed development sessions. It is excluded from static serving and static builds. Alembic creates the new voice tables only; it never migrates the existing Node knowledge database. No browser localStorage profiles are silently migrated.

SQLite WAL and immediate write transactions provide deterministic local admission and cancellation. PostgreSQL can be selected with `VOICE_DATABASE_URL=postgresql+asyncpg://…`; PostgreSQL row locking and SKIP LOCKED code paths are present but have **not** been tested against a running PostgreSQL instance. SQLite test results are not PostgreSQL concurrency evidence.

Calls use immutable published configuration, a 3-minute maximum, workspace concurrency limits and per-request idempotency. Pending turn work is capped at one per call. Two worker tasks run concurrently. A cancelled generation cannot commit later transcript chunks. Expired worker leases fail the call rather than replaying an uncertain business action. The maintenance worker expires calls even when the voice worker stops.

## Verification

```powershell
.\start-local.ps1 -Service test
.\.venv\Scripts\python.exe -m ruff check .
.\.venv\Scripts\python.exe -m pip check
```

Tests create their own temporary database and do not modify `private/voice.sqlite`. Scripted Sinhala/Tamil/mixed text fixtures only prove Unicode transport and lifecycle behavior. Queue/first-text/worker timings are measured, but an artificial streaming delay is used for cancellation tests. They are **not useful audible latency measurements**.

## Backup and restore

Run `python backup.py backup <destination.sqlite>` through the venv to make a consistent SQLite snapshot using the SQLite backup API. It includes test transcripts and configuration; treat the backup as private. To restore, stop the API and both workers, then run `python backup.py restore <backup.sqlite> <new-private-destination.sqlite>`. Restore only creates a new file and verifies integrity; it never replaces an existing database. Point `VOICE_DATABASE_URL` to that new file and restart. Copying a live `.sqlite` file alone can miss WAL data. Node knowledge storage requires its own independent backup.

## Provider and production gates

`.env.example` lists server-only configuration names; no secrets are supplied or loaded automatically. Production auth defaults closed. A configured Supabase issuer is checked through its JWKS, signature, expiry, issuer and audience, followed by server-side membership/capability checks. Production SSO/MFA, account lifecycle, revocation integration and a tenant provisioning flow are still required and not acceptance-tested.

The supplied speech guide documents only batch Sinhala ASR/TTS and one default voice. Tamil, English, mixed audio, streaming, other voices and actual latency are unverified. `/v1/providers` reports these limits. `mode=real` always returns `PROVIDER_NOT_READY`; setting credentials alone cannot activate calls. The next media milestone must add LiveKit room admission/tokens, browser microphone cleanup/reconnect, the provider adapters, recording/consent controls and credentialed language/latency tests. Keep microphone and real outbound actions disabled until that work passes.

No production migration, customer charge, real outbound call, message or deployment was performed. TLS, secret management, production tenant onboarding, private recording storage, data retention, rate limits, load tests, backup drills, observability and billing settlement remain release gates. See `../docs/implementation-status.md`.

## Client agent workspace

In Super Admin, open a client's **Organization settings → Agents & knowledge**.
Save departments first, then add agent briefs and reviewed knowledge sources.
Clients see the saved briefs under **AI agents** and current source metadata under
**Knowledge**. The knowledge question form retrieves approved source passages;
it does not generate an LLM answer or query private customer records. Data Hub
uploads are not automatically published into this client-facing collection.
An expired review date, Draft or Withdrawn state excludes a source from retrieval.

The configurations use the existing client workspace records table, with
department authorization, platform-admin-only writes, audit events and optimistic
revision checks. No new migration is required. Voice-lab tenants are never
implicitly mapped to customer companies. Publishing a brief does not deploy it
to a voice provider or activate a phone line.

Authorized call-event adapters can include `agent_id`, `campaign_id`, and
`reported_credits`. Links are verified against the same organization and
department. Campaign monitoring aggregates production outbound events linked by
campaign ID within the loaded call period (up to 1,000 records). Missing credit
counters remain unknown. These values do not debit the billing ledger.
Audience sizes, retry schedules, line-health checks and real dialer controls
still require the runtime integration.

Overview attention items are derived from failed calls, recorded follow-up
outcomes, failed CRM deliveries, missing phone assignments and knowledge review
state. Follow-up outcomes do not assert that a CRM task remains open.
