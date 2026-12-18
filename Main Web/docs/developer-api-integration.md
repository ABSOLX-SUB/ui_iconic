# Developer API integration

The Developer workspace uses the existing ICORENIC Platform
backend rather than the generated frontend backend.

## Integrated functionality

- Better Auth workspace sessions.
- API key management.
- API documentation and quick-start examples.
- JavaScript, Python and cURL request examples.
- Live Sinhala text-to-speech request builder.
- Live Sinhala speech-to-text request builder.
- WAV playback and download.
- Transcription display and copying.
- Request cancellation and input validation.
- Workspace analytics and recorded token metrics.
- Authenticated speech API request logs.

## Development endpoints

Frontend: http://localhost:5173

Platform: http://127.0.0.1:3005

Same-origin frontend proxy: /api/platform

Public speech API:
- POST /v1/text-to-speech
- POST /v1/speech-to-text

Workspace request logs:
- GET /v1/api-logs

## Speech constraints

- Sinhala language.
- Default voice.
- Maximum 1,000 text characters.
- Maximum 5 MiB decoded WAV upload.
- API key held in memory for Request Builder.

## Request Log

Displays up to 100 recent authenticated speech API requests
for the current workspace.

Includes request ID, service, method, endpoint, HTTP status,
duration, error classification and local timestamp.

Supports loading, empty, error and populated states,
with manual refresh and automatic loading on navigation.

Only owners and administrators can retrieve records.

No API secrets or speech request content are displayed.

## Verification

22 dedicated frontend client and rendering tests passed.
Syntax and TypeScript validation passed.

Browser verification confirmed successful TTS and STT
requests, an invalid-language HTTP 400 response,
persisted request records, refresh and overview navigation.

## Remaining limitations

API key scopes, test/live separation, configurable quotas,
commercial billing, payments and MCP connectivity are
not implemented by this integration.

Request logs are best-effort metadata, not billing records.
Production endpoints and deployment are not configured.

The generated backend is retained for reference but is
not used by the integration runtime.
