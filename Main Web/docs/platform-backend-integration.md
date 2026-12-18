# Platform Backend Integration

## Integration architecture

The Main Web frontend connects to the existing Icorenic Platform
backend through a restricted same-origin HTTP proxy.

The generated legacy backend is retained for reference but is not
started by the active frontend server.

Better Auth replaces the previous Supabase authentication integration
in the Main Web application.

## Local development services

| Service | Address |
|---|---|
| Frontend | http://localhost:5173 |
| Integration Platform | http://127.0.0.1:3005 |
| Integration Engine Adapter | http://127.0.0.1:8011 |

The frontend must explicitly use port 5173 when started from a
terminal previously used to start the Platform backend.

## Integrated functionality

| Feature | Status |
|---|---|
| Account registration | Verified |
| Sign in and sign out | Verified |
| Authenticated workspace access | Verified |
| API key creation, listing and revocation | Verified |
| Token balance and usage retrieval | Verified |
| Sinhala text-to-speech | Verified |
| Sinhala speech-to-text | Verified |
| Live browser voice conversations | Verified |
| Saved agent creation and updates | Verified |
| Agent duplication and deletion | Verified |
| Saved agent retrieval after refresh | Verified |
| Saved runtime configuration in live calls | Verified |
| Server-backed call history UI | Pending |
| Super Admin backend integration | Pending |
| Client Dashboard backend integration | Pending |
| Payment and automatic token deductions | Pending |

## Integration modules

Located in Main Web/assets/platform-ui:

- auth-client.js: Platform requests and authentication.
- auth-pages.js: authentication UI integration.
- agent-client.js: workspace agent REST API.
- agent-mapping.js: runtime settings mapping and validation.
- agent-persistence.js: agent CRUD and synchronization.
- billing-client.js: token balance and usage retrieval.
- speech-client.js: Sinhala speech API integration.
- voice-session-client.js: voice session and WebSocket connection.
- voice-audio-client.js: microphone capture and audio playback.
- voice-capture-worklet.js: PCM audio capture and resampling.
- live-call-binding.js: live conversation lifecycle.

The HTTP proxy is implemented in server/platform-proxy.mjs.

## Agent persistence

New agents begin as browser-local drafts.

Save changes creates or updates a workspace agent through Platform.

Authenticated startup retrieves saved agent runtime configurations.

Custom live calls require a saved agent. The latest runtime settings
are retrieved from Platform before creating the voice session.

Supported server-persisted settings:

- Agent name.
- Sinhala greeting.
- Instructions and guardrails combined.
- Runtime language.
- Selected knowledge text.

Additional editor settings and version history remain browser-local.

## Verification

Agent management verification completed on 2026-12-17:

- 22 backend integration checks.
- 9 authenticated HTTP checks.
- 10 browser functional checks.

All 41 reported checks passed.

Browser coverage includes creation, refresh persistence, updates,
duplication, deletion, custom greeting playback, Sinhala conversation
and conversation termination.

## Known limitations

- Cross-device synchronization has not been independently tested.
- Concurrent editing and conflict resolution are not implemented.
- Agent synchronization failures retain cached local configurations.
- Call transcript UI persistence is still browser-local.
- Speech tools currently require a temporary API key in memory.
- Live browser voice currently supports Sinhala only.
- The local WebSocket override is for integration testing only.
- Automatic billing and payments are not enabled.
- Super Admin and Client Dashboard page availability does not imply
  backend functionality.
- Legacy generated backend files and documentation remain in the
  repository for reference.
- Production deployment and security hardening remain pending.

## Backend dependency

Backend repository: ABSOLX-SUB/Icorenic-Web-

Backend integration branch:
tharukakaru/UI-platform-integration

Frontend integration branch:
tharukakaru/platform-backend-integration

The backend integration branch depends on the existing billing and
voice streaming implementation branches.
