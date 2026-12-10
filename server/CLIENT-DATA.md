# Client data service

Implemented for the local Super Admin operator. Start with Node 24+ and `npm run dev`.
Open a client, choose **Data & integrations**, and enable its data workspace. Existing client profile configuration remains browser-local; this module stores documents, department metadata, connector definitions and processing history on the server.

## What works

- SQLite migration v1, WAL and parameterized SQL. Data is in `server/private/client-data.sqlite`, which is excluded from static serving and Git.
- Original files are retained as BLOBs. PDF and DOCX extraction runs in isolated child processes with time and JavaScript heap limits. TXT/MD, CSV and JSON are supported. Scanned PDFs require OCR before upload.
- Duplicate detection, immutable source versions, text sections, reviewer/date requirements, archiving and superseding prior approved versions. Uploading a new version does not automatically approve it.
- Real keyword retrieval with source, version and section citations. Queries require an organization, department and language. Unapproved, expired, archived and superseded sources are excluded. Public-only retrieval is the default; the administrator may include internal guidance explicitly. This is not semantic/vector search or a caller authorization service.
- Read-only HTTPS JSON connectors for CRM/ERP/stock/knowledge services. Exact-host allowlist, DNS/IP checks, certificate verification, no redirects, response size/time limits, server-held bearer credentials and explicit field mapping. Requests, success times, failures and measured latency are recorded. `MCP gateway` means an approved JSON adapter, not a native MCP client.
- Knowledge endpoints can be synchronized manually. The mapped response becomes a source awaiting review. Unchanged content does not create another version. Live endpoints are never bulk-imported. Private lookups are blocked until caller authorization exists; a public lookup is supported.
- Optional LLM organization produces a summary, topics, suggested questions and review issues. It requires explicit per-document permission to send text to the displayed endpoint. The model cannot edit the original, publish content, approve sources or execute tools. Keyword retrieval continues to use reviewed original text.

## Configure endpoints and AI

Copy `server/client-data.env.example` to `.env` at the repository root, configure values, then restart the server. `.env` is read on startup. Never commit it.

`ICORENIC_CONNECTOR_HOSTS` must contain exact permitted hostnames. Connector endpoint URLs must use HTTPS port 443, with no query string or credentials. The dashboard accepts a JSON records path (such as `data.items`) and comma-separated scalar field paths (such as `service.name,service.description`). Root arrays use an empty records path. Only mapped fields can appear in lookup results or synchronized knowledge. Configure a suitably filtered endpoint; field mapping is not permission to fetch an unrestricted customer database.

Credentials are looked up from variables such as `ICORENIC_SECRET_ERP`. The dashboard stores only that variable name. Private IPv4 endpoints are denied by default; client-owned network deployment may explicitly opt in with `ICORENIC_ALLOW_PRIVATE_CONNECTORS=true`. Exact-host allowlisting still applies. IPv6 connectors are not yet supported.

LLM settings are `ICORENIC_LLM_URL` (a Chat Completions-compatible endpoint), `ICORENIC_LLM_MODEL`, and optional `ICORENIC_LLM_KEY`. Hosted endpoints require HTTPS. A local model may use HTTP on localhost. Structured JSON output support is required. No model or paid provider is preselected. A selected document is sent only by the AI organize action. Review all generated proposals. Provider retention and hosting policy must be agreed separately; `store:false` is a request, not a guarantee for every compatible provider.

## API

All routes use `/api/client-data`. Obtain an operator session from `GET /session` with `X-ICORENIC-Client: super-admin`; subsequent requests need its HttpOnly session cookie and returned `X-ICORENIC-CSRF` token. POSTs require same-origin `Origin` and JSON. No CORS is enabled. The service rejects non-loopback peers and unrecognized Host values. These are local operator controls, not production SSO or client RBAC.

- `POST /workspaces/:org` registers name and departments; GET returns scoped sources, connections, activity and capabilities.
- `POST /workspaces/:org/documents` accepts filename, base64 bytes, department, language, Public/Internal classification and owner.
- `GET /workspaces/:org/documents/:id` reads extracted text and source metadata.
- `POST /workspaces/:org/documents/:id/review` changes review state with reviewer, validity dates and confirmation.
- `POST /workspaces/:org/documents/:id/organize` explicitly requests the configured LLM draft.
- `POST /workspaces/:org/search` searches approved sources with department, language and question.
- `POST /workspaces/:org/connectors[/:id]` creates or updates a scoped connection.
- `POST /workspaces/:org/connectors/:id/test|sync|lookup` checks, synchronizes or performs a public lookup.

Errors use `{ "error": { "code": "...", "message": "..." } }`. Values/credentials from upstream failures are not included in errors.

## Operating bounds and production work remaining

This is a single-machine operator service. Do not expose it as a bank/government production API or load private customer records into it. Client SSO/MFA, role checks, caller identity/ownership proofs, signed agent credentials, production tenant authorization, managed secret storage, encrypted storage, backups/restores, audit immutability, retention/deletion policy and malware scanning still need deployment infrastructure. SQLite does not encrypt records at rest. Existing main-app demo login codes do not authenticate this service.

Limits: 2 MB/file, 500,000 extracted characters, 10,000 CSV rows, 1,000 files/100 MB per workspace, four concurrent API operations, 20-second extraction timeout; connector responses up to 2 MB/2,000 records; AI organization up to 60,000 characters. Large government datasets should use partitioned sources and scoped client-owned APIs; a durable background queue, object storage, resumable imports, OCR, embedding search and scheduled incremental synchronization are not implemented. No direct SQL writes, native CRM-vendor OAuth adapters or action/booking endpoints are enabled.

Deploying only `dist/` serves the frontend; keep the Node backend and database separately. Build never includes source documents, credentials or SQLite files.

Validation: `npm run test:data`, `node --test "Super Admin/model.test.mjs"`, `npm run check`, `npm run build`.
