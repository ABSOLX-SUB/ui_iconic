# Repository audit — 9 December 2026

Inspected `D:\ICORENIC VOICE WEB\Super Admin` and its enclosing application root. The root is **not a Git working tree** (`git status` fails); no AGENTS.md was found in the active source. Existing files and browser-local data must be preserved. Backups under `work/` are not active application source.

## Actual implementation

* Vanilla JavaScript ES modules, HTML templates and shared CSS implement Super Admin. Routing is hash-based. React/TypeScript components and a bundled Supabase SDK exist in the parent site, but Super Admin is not a React application.
* `app.js`, `views.js`, `model.js`, `data.js`, and industry modules implement administration. Most mutations use `commit()` and browser localStorage `icorenic.super-admin.demo.v1`. Status changes, licence drafts, credit estimates, IVR simulations and client previews do not provision services.
* `server.mjs` is a loopback Node 24 HTTP server with an explicit static-file allowlist. Keep it as the existing frontend and document-service host.
* `server/client-data.mjs` and `server/data-router.mjs` implement genuine SQLite document persistence, extraction, approval, versioned keyword retrieval and allowlisted read-only JSON connectors. Preserve this database and its security checks. Existing extraction uses child processes; durable ingestion scheduling remains unfinished.
* Existing document API auth is a loopback-only operator cookie + CSRF guard, **not production tenant identity**. Super Admin access codes and licence keys are local demonstrations, not authentication. Parent-site Supabase sign-in is implemented but public configuration fields are empty. There is no configured production membership database.
* No Python backend, real-time worker, durable call records, live telephony, recording pipeline or real billing ledger existed at audit start. No usable Docker/Python command was on PATH; a bundled Python 3.12 runtime is available. PostgreSQL and LiveKit services have not been provisioned.
* No project `.env` or voice/LLM/LiveKit environment configuration was found. Secret values must not be displayed or copied into public files. The user explicitly chose **local testing, provider configuration later**.

## Voice evidence

The supplied Sinhala developer guide describes OpenAI-compatible `/v1/audio/transcriptions` and `/v1/audio/speech`, Sinhala only, one `default` voice, 24 kHz PCM output, and **non-streaming** processing. Its reported latency/accuracy are supplier documentation, not measurements made here. It does not establish Tamil, English, mixed speech, ten voices or low-latency streaming support. Do not silently map those advertised UI voices to a working provider.

## Integration decision

Add a FastAPI service and separate Python worker under `Super Admin/backend`. Use SQLAlchemy async with versioned migrations, PostgreSQL support and an explicitly local SQLite fallback for runnable offline tests. Preserve the independent Node knowledge database. Add a same-origin proxy and a small browser-test panel inside existing agent/call screens, without changing existing layouts or navigation. Reuse Supabase identity when configured; local development access must be visibly labelled, opt-in and loopback-restricted. No production auth claim is made for the local profile.

Provider-dependent calls remain unavailable until configured. Synthetic text/turn tests are never evidence of speech understanding, microphone recognition, voice quality or useful audible latency. Local synthetic records use a separate test workspace, not a claim that a named business has become a live customer.

## Deferred surfaces

Existing industry workflows, organization profiles, recordings, licences, numbers, IVR, private deployment, model management, credits and campaigns remain local drafts until their mapped API implementation is completed. No outbound call, message, payment, production write or deployment is authorized by this work. No n8n dependency is introduced.
