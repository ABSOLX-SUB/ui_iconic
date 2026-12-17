# Platform Knowledge Management Integration

## Overview

The Main Web knowledge library and document upload interface
are connected to the existing Icorenic Platform backend.

Authentication uses Better Auth through the same-origin Platform
proxy. The generated standalone backend and Supabase authentication
are not required for this integration.

## Integrated functionality

- Create, retrieve, edit and delete knowledge sources.
- Upload TXT and Markdown documents.
- Restore saved sources after browser refresh.
- Attach knowledge sources to agents.
- Retrieve current source content before saving agents.
- Validate agent runtime knowledge limits.
- Use saved knowledge snapshots in live Sinhala conversations.

## Implementation files

- Main Web/app.js
- Main Web/assets/platform-ui/knowledge-client.js
- Main Web/assets/platform-ui/knowledge-persistence.js
- Main Web/assets/platform-ui/agent-persistence.js
- Main Web/assets/platform-ui/agent-mapping.js
- Main Web/assets/platform-ui/suite.js
- server/platform-proxy.mjs

## API connection

Browser endpoint: /api/platform/v1/knowledge

The same-origin proxy forwards allowed knowledge requests to
Platform using the existing authenticated session.

Platform credentials are not embedded in frontend source code.

## Storage and synchronization

Platform sources are stored in PostgreSQL.

The frontend maintains an account-scoped local cache and preserves
existing local drafts.

The library distinguishes Platform sources from local drafts.

Saving a local draft creates a new server record. Existing local
references are not automatically migrated.

Synchronization failures retain cached data and display an error.

Agent saving retrieves current selected Platform source content
instead of silently saving stale cached content.

## Agent runtime behavior

Library limit: 100000 characters per source.

Agent runtime limit: 20 entries of 2000 characters each.

Oversized attachments are rejected without silent truncation.

After editing a source, save the agent again to update its runtime
knowledge snapshot.

Deleting a source does not automatically modify existing saved
runtime snapshots.

## Document uploads

Supported formats: TXT and Markdown.

Individual file limit: 400 KB, subject to source content validation.

Uploads create Platform knowledge sources.

PDF extraction, OCR, Word parsing, URL ingestion and semantic
document indexing are not implemented.

## Integration environment

- Frontend: http://localhost:5173
- Platform: http://127.0.0.1:3005
- Database: icorenic_acc01_voice_test
- Voice billing: disabled for integration testing.

## Verification

- Mocked backend API tests: 24/24.
- Database integration checks: 22/22.
- Authenticated HTTP checks: 17/17.
- Manual browser checks: 15/15.
- Total reported successful checks: 78/78.

Browser verification included CRUD, refresh persistence, document
upload, agent attachments and a live Sinhala conversation using
an updated synthetic reference code.

Frontend syntax and component TypeScript checks passed.

## Known limitations

- Knowledge search is not semantic retrieval.
- No vector database or RAG pipeline.
- Large-library synchronization may encounter rate limits.
- API list limited to 100 source summaries.
- Source content is cached in browser storage.
- Deleted attachment reconciliation is incomplete.
- Persistent cross-device source relationships are pending.
- Unsupported runtime settings may remain local editor data.
- Production deployment has not been verified.
