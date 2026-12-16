# ICORENIC Voice Platform

The Colombo website was restored on 2 December 2026 from the pre-mountain-redesign backup. The mountain redesign and its notes remain inactive in the repository for recovery. The current public site uses home-experience.js and the original shared public shell; the workspace and its saved browser data are retained.

This is an interactive local frontend. Saved drafts, record editing, search, exports, campaign contact screening, and scripted conversation previews work. Production model services, telephony, authentication, payments, and external integrations are not connected.

## Run and verify

Requires Node.js 20 or later. No dependency installation is required.

```powershell
# from the project folder, one level up
npm run dev
npm run check
npm test
npm run build
```

Open http://localhost:5173/#website for the website or http://localhost:5173/#home for the workspace. The server binds to the local computer. `dist/` contains a static build with hash routes; nothing has been published.

## Existing workspace scope (local preview)

| Area | Local implementation | Production work remaining |
| --- | --- | --- |
| Model APIs | STT, TTS, Sinhala LLM product pages; developer workspace; access-request and usage-alert drafts | Authenticated APIs, metering, WebSocket streaming, SDKs, model hosting; LLM is V2 |
| Speech Studio | Script projects, speed/pitch/pause preferences, voice concepts, device preview, configured TTS adapter, MP3/WAV/PCM/mu-law preferences | Native ICORENIC synthesis, pronunciation enforcement, telephony encoding and streaming |
| Transcription | File validation, configured endpoint upload, transcript display/download | Streaming, timestamps, diarization, vocabulary enforcement and number formatting |
| Support and cold calling | Ticket, lead, callback and do-not-call records; agent/campaign links; empty live-call wall | Live helpdesk, CRM lookup, automatic ticket handling, lead qualification, handoff and call events |
| E-commerce and logistics | Order records, structured addresses, exceptions, rule drafts and derived local counts | Live COD calls, Shopify/WooCommerce, couriers, delivery/return automation and payments |
| Recruitment (V2) | Job, candidate, interview and manual review drafts | CV import/parsing, ATS, connected calendars, automated calls and screening assistance; decisions remain human |
| Finance (V3) | Collection, rule, masked verification and branch-handoff drafts | Identity verification, secure financial systems, collection execution, regulated retention and immutable audit |
| Agent builder | Templates, instructions, knowledge attachment, formal/casual tone, script style, previous-version snapshots, language preferences, guardrails and configuration export | Model execution, real-time STT-LLM-TTS pipeline, interruptions, warm transfer, deployment and runtime enforcement |
| Campaigns | CSV import/validation, calling hours, daily limits, retries, follow-up drafts, local DNC matching and filtered configuration export | Dialing, scheduling, runtime rate limits, messaging and enforced opt-out ingestion |
| Language tools | Pronunciation/custom-vocabulary records and NIC syntax checker | Model integration, speech normalization and identity verification; a valid NIC format is not proof of identity |
| Connections | SIP/carrier, WhatsApp/SMS/Viber and webhook configuration drafts; target integration catalog | Credentials, carrier provisioning, delivery, webhook signing/retries and actual connections |
| Analytics | Explicitly labeled samples and own scripted test transcripts; filtering/export; correction records | Real call ingestion, recordings, production metrics and correction pipelines |
| Governance | Deployment, team/role and reseller preference records; local change history | Authentication, RBAC, encryption, regulated audit/retention, in-country/on-prem hosting and certifications |
| Pricing/contact | LKR/USD API units, LKR solution subscription structure, saved usage/contact briefs and downloads | Approved rates, metering, checkout, PayHere, bank transfer reconciliation and contact delivery |

Target integrations listed on the website are not claims of existing partnerships. The status page distinguishes disconnected services from roadmap products. No compliance certification, uptime guarantee, live-call benchmark, or production customer claim is made.

## Roadmap and pricing

- MVP: STT/TTS, core voice pipeline, first SIP integration, agent builder and campaigns, support/cold calling and COD confirmation.
- V2: Sinhala LLM, recruitment, delivery/returns, helpdesk/CRM connectors, WhatsApp and expanded analytics.
- V3: finance, verification and audit, on-premises options, Tamil and reseller capabilities.

API pricing is usage-based: STT per audio minute, TTS per character, and LLM per token. Business solutions use monthly subscriptions plus call minutes. The finalized document specifies no exact amounts; rates are marked TBC, and the previous invented monthly tiers have been removed. Currency switching changes the requested quote currency, not an exchange-rate calculation.

The former 17-product catalog, standalone graph/workflow, browser-agent, MCP, CLI and monitoring sections have been removed from active navigation. Legacy saved records are retained instead of deleted. Future-phase workspace forms are previews, not deployed services.

## Adapter contracts

Public configuration lives in `config.js`. Keep credentials server-side. Integration forms save local notes and do not overwrite this configuration.

- `ttsEndpoint`: POST JSON with `text`, `language`, `voice`, `speed`, `pitch`, `style`, `pauseMs`, and `format`; return audio bytes with an audio content type. Formats include `mp3`, `wav`, `pcm`, `mulaw`. Raw PCM/mu-law output is downloaded rather than sent to the browser audio player. The service must implement requested encoding and sample rate. Timeout: 30 seconds.
- `sttEndpoint`: POST multipart `file` and `language` (`auto`, `si`, `en`, `mixed`); return JSON `{ "text": "..." }`. Maximum file size: 25 MB. Timeout: 60 seconds.
- `contactEmail`, `bookingUrl`, `docsUrl`, `callDemoUrl`: reserved public links, currently blank.
- `agentEndpoint`, `campaignEndpoint`, `streamingEndpoint`, `authUrl`, `billingUrl`: reserved production configuration; no backend is supplied.

TTS requests may include project metadata. Backends must validate input and authenticate provider requests. Cross-origin services need CORS. Device voice previews use installed browser voices, do not demonstrate ICORENIC model quality, and cannot be downloaded. The conversation tester uses fixed scripted responses and does not call an LLM.

## Storage and source files

`icorenic.workspace.v2` and `icorenic.platform.v1` in browser localStorage hold drafts. Existing agents, campaigns and records are preserved. There is no cloud sync or account isolation. Workspace export includes platform records. Local change history is editable browser data, not a regulatory audit trail. Avoid real sensitive data in this preview.

- `platform-data.js`: finalized catalog, roadmap and record schemas.
- `platform.js`: public pages, local operational forms, pricing, contact and navigation.
- `platform-core.js`: phone normalization, DNC filtering, draft validation, NIC syntax/masking and derived solution counts.
- `app.js` / `core.js`: speech studio, agent builder, campaign import, scripted testing and existing workspace functions.
- `docs/FEATURE-COVERAGE.html`: readable scope and production-dependency map.
- `work/before-finalized-plan/`: source backup from before this update; not served or built.

Google Fonts is the always-on external resource. Configured TTS/STT requests only run on an explicit action. The local workspace does not send emails, place calls, send messages, submit bookings or process payments.

## Validation

Eleven Node tests cover CSV import and escaping, language-switch rules, agent validation, analytics aggregation, finalized catalog/module consistency, DNC screening, NIC syntax/masking, operational form validation and derived record counts. Syntax checking and static build pass.

Browser checks covered all 15 navigation routes, record create/search/remove/reload, preservation of existing drafts, agent version history, DNC screening, invalid NIC feedback, pricing currency switching and responsive layouts at 390px. Temporary QA records were removed. Live providers and payments cannot be tested until connected.

## Orange motion design update

The user-selected Figma motion design informs the oversized live-text wordmark, hero figure, editorial spacing, staggered solution cards and cinematic interlude. Original Figma image assets are stored locally in `assets/figma/`; CSS shifts their yellow highlights toward the requested orange palette. The hero keeps a button for the scripted agent tester; the floating call-agent card has been removed to leave the artwork unobstructed. Inter typography follows the Figma layout. The responsive workspace shares the same brand tokens. No Figma source layers were modified.

Pre-update source is preserved in `work/before-orange-brand/`. The design is an adaptation for the voice platform, not a literal copy of the broader creative-business website.

## Public copy and internal-reference boundary

The uploaded feature plan is internal reference material. The public website uses original customer-facing copy about conversations, Sinhala content and business use cases. Internal phase labels, architecture, implementation requirements and roadmap details are not presented on public pages. Products are framed as AI voice agents, text to speech and voice API access. Recruitment, finance and Tamil carry simple coming-soon labels where appropriate. The old public roadmap/status links now show common questions. Customer-facing pricing uses tailored quotes rather than invented prices. Necessary demo and local-save labels remain at the relevant interaction.

The content hierarchy was informed by the Bolna multilingual voice-AI page; competitor statistics, testimonials, language counts and compliance claims have not been copied. The Figma motion layout and orange brand styling are retained.

## Saved UI animation references

- [AI ORB](design-library/ai-orb/README.md): user-selected agent activity animation, now mounted in voice chat and the illustrative booking journey. Original React/TypeScript source and demo are preserved.
