# Implementation status

Master: user-supplied ICORENIC_Voice_Full_System_Build_Prompt.md. Explicit current scope: audit and first runnable browser-call milestone; user chose local tests and provider configuration later.

## Company call activity milestone — 9 December 2026

Implemented durable company call telemetry, scoped history/detail/review notes, duration and token reports, and connections to Client Dashboard and Super Admin. Database migration `0007_call_activity` applied locally. Verified 329 automated tests and the browser workflow. See [implementation and runbook](../backend/CALL-ACTIVITY.md) for the screen map, API contract and exact limits. This does not complete the real-audio or production milestones below.

## Milestone 1
- [x] Audit existing repository, Node document backend and local frontend.
- [x] Route/screen API map; source control inventory generated alongside this file.
- [x] Python management API, opt-in loopback development auth and server membership boundary.
- [x] Durable agent draft/validation/published revisions, optimistic edits and frozen call configuration.
- [x] Separate scripted text worker, durable session/turn/event history and independent timeout recovery.
- [x] Existing frontend browser-test integration, recoverable errors, unsaved-change and duplicate-submit guards.
- [x] Local end-to-end, isolation, cancellation, worker lease recovery and browser reload/history checks.
- [x] Local SQLite backup and restore to a new path, including Unicode row preservation and integrity check.
- [ ] Real browser audio — LiveKit transport/worker integration is NOT implemented; provider configuration and acceptance tests are also required.
- [ ] Real language and latency evaluation — NOT MEASURED.

## Later milestones
Knowledge ingestion is already partly implemented by Node and is preserved. Secure agent retrieval, authoritative business actions, telephony/handover, full administration APIs, notifications, dataset evaluations, recording retention, PostgreSQL concurrency, production identity and billing settlement remain open. Existing local demos are not backend implementations. Do not declare the entire platform finished on the strength of the local voice slice.

## Verified on 9 December 2026

- Backend: **28 tests passed** on an isolated SQLite database. Covers complete text workflow, immutable revision, stale-edit conflict, auth/CSRF/origin checks, tenant and role boundaries, call ownership, expiry, duplicate admission/turns, concurrent capacity admission, interruption/hang-up, test callback deduplication, Unicode language fixtures, membership/agent/workspace revocation, duration/lease recovery, logout, JWT signature/issuer/audience/expiry rejection, and backup/restore.
- Existing root regression suite: **106 passed**. Super Admin model suite: **54 passed**.
- `npm run check` passed, including all existing UI module syntax checks and TypeScript components.
- `npm run build` passed; the static bundle includes the test panel and excludes backend code, databases and credentials.
- New Python lint checks and installed dependency compatibility passed.
- Browser: explicitly saved/published a local test agent, started a session, received a cautious scripted loan answer, confirmed a synthetic callback, ended the session, reloaded the browser and retrieved its transcript through server history. No customer was contacted.
- Source inventory: 693 control occurrences across 12 active Super Admin JavaScript modules. Dynamic expressions and form inheritance are retained explicitly.

## Known limits and next runnable milestone

This is the **local software-workflow portion** of milestone 1. It is not a completed real-voice milestone. The worker is scripted; instructions are saved but not interpreted by an LLM. No microphone is captured and no audio recording is created. Provider calls are deliberately rejected even if environment variables are populated.

Next: implement the LiveKit room/token lifecycle and browser media cleanup/reconnect, wrap the actual Sinhala batch provider behind speech interfaces, configure a supported LLM, connect approved knowledge/tools, and measure real audio in Sinhala/Tamil/English/mixed test sets separately. The supplied guide supports only Sinhala and one default voice; the other audio capabilities are **NOT TESTED**. The master specification's low-latency targets remain unverified.

PostgreSQL paths, Docker deployment, production Supabase login/SSO/MFA and tenant provisioning, real session revocation, secret management, recording storage/consent/retention, private client connectors and tenant-isolated runtime knowledge access remain release gates. Server-side development tests are not proof of banking production readiness. No real outbound calls, messages, charges, production mutations or deployments were performed.

Run instructions: `../backend/README.md`. Existing Node knowledge storage and browser-local client configuration were preserved. The API, voice worker and maintenance worker use a new isolated local database under `backend/private`.

## Follow-up QA — 9 December 2026

See [QA report](qa-report-2026-12-09.md). Fixed stale per-call timing and a delayed event-poll race after hang-up. The root suite now has 108 passing tests (190 total including 54 Admin and 28 backend tests). Completed 48 browser route/tab checks and repeated the local scripted call workflow. Project checks and build passed after the fixes. Production and real-voice release gates above remain open.

## Client email invitation addition — 9 December 2026

Added server-backed invitation preparation, email preview/SMTP delivery adapter, expiry, resend rotation, revocation, verified-recipient acceptance and separate client memberships. Integrated invitation controls with client profiles, Client access and onboarding handover. Local mode does not send email or grant account access; the separate client activation/dashboard UI is deferred as requested. See [invitation workflow and configuration](client-email-invitations.md). Latest combined regression total: 207 passing tests (108 root, 54 Admin, 45 backend). No real invitation email was sent.

## Separate Client Dashboard — 9 December 2026

The client dashboard and activation UI now exist in `Client Dashboard/`, superseding the UI deferral above. White cards, black typography and blue accents; 11 company-facing routes. Server membership checks isolate workspaces; support requests and campaign briefs persist. Super Admin's Support desk now opens the server inbox and can reply/resolve requests; clients can read replies. Invitation acceptance and password flows reuse the identity provider but still require configured-provider testing. See [Client Dashboard implementation and release gates](../../Client%20Dashboard/README.md). No production activation, customer calls, external email, or real billing was performed. Live call/agent/knowledge/usage mappings remain unimplemented and display unavailable states.
