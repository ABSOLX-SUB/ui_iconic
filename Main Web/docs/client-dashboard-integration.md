# Client Dashboard - Platform Integration

## Architecture

The Client Dashboard uses the existing ICORENIC Platform backend
through the same-origin /api/platform proxy.

Authentication is handled by Better Auth using HttpOnly session cookies.
The generated legacy backend and Supabase authentication are not used
by the active Client Dashboard.

The original dashboard source files are retained for reference.

## Connected functionality

- Authenticated account and workspace identity
- Workspace analytics and conversation activity
- Saved AI agents
- Conversation history and transcripts
- Knowledge sources and source details
- Token balance and usage
- Speech API request logs
- Refresh, sign-in and sign-out

## Platform endpoints

- GET /v1/account
- GET /v1/analytics/overview
- GET /v1/agents
- GET /v1/conversations
- GET /v1/conversations/{sessionId}
- GET /v1/knowledge
- GET /v1/knowledge/{id}
- GET /v1/tokens/balance
- GET /v1/tokens/usage
- GET /v1/api-logs
- POST /v1/auth/sign-in
- POST /v1/auth/sign-out

## Security

- Workspace identity is resolved by the Platform.
- Dashboard loading verifies account identity before and after requests.
- Private dashboard data is held in application memory.
- Refresh and sign-out clear the current dashboard snapshot.
- API response content is rendered using DOM textContent.
- Unauthorized and unavailable resources have separate display states.
- Platform administrator access requires separate authorization.

## Verification - 2026-12-17

- Frontend syntax and TypeScript validation passed.
- HTTP connectivity and unauthenticated access: 15/15.
- Authenticated browser verification: 15/15.
- Additional security and API verification: 15/15.
- Total Client Dashboard verification checks: 45/45.

Unknown resource IDs were rejected. These checks do not independently
establish isolation against known foreign-workspace resource IDs.

## Current limitations

- Simplified responsive read-only dashboard.
- Agent and knowledge management remain in Main Web.
- Enterprise onboarding, invitations and department management
  are not connected.
- CRM, ERP, campaigns, appointments, orders and support workflows
  require additional backend functionality.
- Telephony, IVR, licensing and external connections are not connected.
- Payments and token purchases remain pending billing work.
- List endpoints expose bounded results without pagination.
- Production deployment has not been verified.

## Local development

Frontend: http://localhost:5173/Client%20Dashboard/
Platform: http://127.0.0.1:3005

No new backend routes or database migrations were required
for this Client Dashboard integration.
