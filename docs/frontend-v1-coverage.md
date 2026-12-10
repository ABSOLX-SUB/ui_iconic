# Frontend delivery and v1 speech contract

Updated 8 December 2026. Scope: three product frontends; backend implementation is deferred by user instruction.

## Current contract

The supplied Sinhala ASR/TTS v1 Developer Guide (4 December 2026) defines:
- POST /v1/audio/speech: model sinhala-tts-1, input, voice default, response_format, speed. 1,000 characters, Sinhala only, 0.5–2.0 speed, MP3/WAV/FLAC/24 kHz signed 16-bit PCM.
- POST /v1/audio/transcriptions: multipart file, model sinhala-asr-1, language si, response_format. 25 MB and 10 minutes maximum; no streaming.
- GET /v1/models; GET /v1/usage (key quota, not wallet balance). The complete response schemas are not specified in the supplied guide.
- Default limits: 20 requests/minute, 2 concurrent requests, 60 audio minutes per UTC day. Administrators may vary these.
- Errors: {error:{message,type,code}}; 400, 401, 413, 429, 503. Retry-After applies to 429/503.

No real credential is embedded in this repository. Configured frontend adapters must proxy requests from a backend that owns the service key. No live service request or credit-spending test was performed.

## Frontend coverage

| Requested screen / flow | Route | Current behavior / backend dependency |
| --- | --- | --- |
| Dashboard shell and navigation | home, agent-home, developer-hub | Shared shell, light by default, optional consistent dark theme; product navigation and context |
| API keys | api-keys | Create, show once, list, search, revoke local preview keys; live issuance/scopes/modes need backend |
| Balance and top-up | balance | Amount validation and review; PayHere and real balance unavailable |
| Usage | api-usage, usage | Disconnected API usage state; real local microphone-preview history is separate |
| Try voice-to-voice | try-voice | Start/end microphone, optional browser transcript, 60-second limit, permission/device errors and teardown; v1 is batch-only, engine requires a separate contract |
| API reference and quick starts | docs, quickstart/tts, quickstart/stt | Supplied v1 endpoints, limits and errors; Node.js, Python and cURL server examples |
| Call-center page/plans | call-center | Plans and scope; prices require confirmation |
| Demo/widget/result/fallback | call-demo, demo-result, website | Scripted examples, four fictional agents, five-turn cap, fallback and result; no live engine call |
| Buy call center / buyers | buy-call-center, buyers | Review/save a local draft, search local requests; no purchase or administrator API |
| Website sign-in | sign-in/agent | Shared Supabase login/Google/reset UI; project configuration remains required |
| Product sheets | product-sheets | Editor, rates/date validation, local persistence |
| Documents | documents | Plain text/Markdown uploads with size checks; PDF processing/indexing require backend |
| Knowledge test | knowledge-test | Source-excerpt search, clearly labeled keyword matching |
| Agents / calls | agents, agent-call, analytics | Shared styles, management, scripted test, transcripts, filters and exports |
| Tickets / leads | records/tickets, records/leads | Shared shell and existing local record CRUD/search/export |
| MCP | api-mcp | Integration preparation only; no MCP server is specified by v1 |

## Deferred backend contracts

Account/workspace authorization, public key lifecycle and scopes, test/live mode, session tokens, browser engine sessions, wallet/credit deductions, payment confirmation, webhooks, purchases, call-center usage intake, roles, indexing and deployment are not implemented or simulated as production services. The speech guide alone cannot define these contracts. Existing UI previews preserve data locally.

Later features from the supplied list remain outside this work: cloning, phone lines, routing/queues, human-agent desktop, supervision, outbound dialer, WhatsApp/SMS, verification, quality reporting, per-buyer setup, dubbing, full voice studio and marketplace. Existing draft tools are not evidence of production support.

## Original visual direction

The icorenic developer dashboard uses an asymmetric service map, numbered integration path, contract-limit panel and activity summary. It does not reproduce the ElevenLabs assistant-card/spend-chart composition. White/ash surfaces and black typography are default. Dark mode uses theme tokens throughout legacy analytics widgets.

The shared shell now places Creative, Agent and API in a persistent three-product selector beneath the logo. Repeated page navigation tabs and the bottom floating product menu were removed. Each overview has its own task-focused composition while keeping consistent spacing and controls.

## Expanded product catalog

The approved inventory now includes all 56 functions from Sellable-Functions.pdf through `#product-catalog` and `#product-roadmap`. Both are available from every product sidebar and retain the originating workspace. Filters cover keyword, product owner, category, proposed phase and current coverage. Each function expands to show dependencies and any related existing frontend.

The inventory preserves 12 requested functions, 4 already-planned core functions and 40 additional suggestions. The brief's five suggested delivery phases are proposals, not release commitments. Items absent from its suggested sequence are explicitly unsequenced. API-contract coverage and local frontend previews are not presented as connected production services. No new backend, price, licence, external integration or payment flow was activated by this catalog work.

Validation: syntax and TypeScript checks, 52 tests and static production build passed. Live visual review of the catalog was unavailable through the current browser connection.
