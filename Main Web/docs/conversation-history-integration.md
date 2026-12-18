# Platform Conversation History Integration

## Overview

The Agent Space Call History interface retrieves actual voice
conversation records from the Icorenic Platform backend.

The generated frontend backend is not used for this feature.
Authentication uses the existing Better Auth integration.

## Local integration services

| Service | Address |
| --- | --- |
| Frontend | http://localhost:5173 |
| Platform | http://127.0.0.1:3005 |
| UI Engine Adapter | http://127.0.0.1:8011 |

The frontend communicates with Platform through its same-origin
/api/platform proxy.

## Integrated endpoints

- GET /api/platform/v1/conversations
- GET /api/platform/v1/conversations/{sessionId}

Requests use the authenticated browser session.

## Implementation files

- Main Web/app.js
- Main Web/assets/platform-ui/conversation-client.js
- Main Web/assets/platform-ui/agent-workspace.js
- Main Web/assets/platform-ui/live-call-binding.js
- server/platform-proxy.mjs

## Conversation history

- Retrieves real workspace conversation records.
- Refreshes history when navigating to Call History.
- Displays session metadata and available duration.
- Displays loading, empty and error states.
- Retrieves conversation details on demand.
- Displays recorded user and agent transcript messages.
- Displays raw LLM token usage when available.
- Exports conversation metadata as CSV.
- Exports individual conversation details as JSON.
- Does not substitute sample records for unavailable backend data.

## Live conversation integration

The existing browser voice runtime persists conversation turns
through Platform.

After a successfully completed conversation, the View conversation
action navigates to Call History.

The previous manual local transcript-saving action has been
removed from the live conversation workflow.

Existing legacy local records are not migrated or deleted by this
feature.

## Verification results - 2026-12-17

All 12 browser checks were reported passed:

1. Open Call History from Agent Space.
2. Display actual conversation records.
3. Open an existing completed conversation.
4. Verify transcript, duration, status and LLM token usage.
5. Select a previously saved voice agent.
6. Start a live Sinhala conversation.
7. Receive an AI-generated voice response.
8. End the conversation and select View conversation.
9. Find the newly completed conversation in history.
10. Open and verify recorded transcript messages.
11. Refresh and verify persistence.
12. Verify CSV and transcript export.

Frontend syntax and component TypeScript checks passed.

## Current limitations

- Displays up to 100 backend conversation records.
- No history pagination.
- No audio recording playback.
- No generated after-call summary.
- Initial spoken greeting is not included in stored turns.
- View conversation opens the history list rather than
  automatically opening a specific transcript.
- Raw LLM token usage is not a billing credit deduction.
- Production deployment and cross-device browser testing
  have not been verified.
