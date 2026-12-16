# icorenic API workspace

The API product is available at `#developer-hub` through the shared Creative / Agent / API switcher. Its layout was informed by the Developers overview inspected in the user's open Brave session. Content is specific to icorenic speech and transcription; no ElevenLabs CLI, MCP integrations, or unsupported media products are advertised.

## Views

- Overview: speech and transcription entry points, adapter example, setup steps, real local preview-key count, and disconnected service/usage states.
- API keys: existing local show-once preview-key creation and revocation, with searchable names and scopes. Existing storage and hashed-secret handling are preserved. The API module receives only public key metadata, never hashes or secret values.
- Request builder: Sinhala/English text, speech/transcription selection, JavaScript/cURL examples, copy, and links to working workspace tools. It sends no requests. Examples follow the existing README adapter contracts and require a backend URL.
- Usage and request log: honest empty states awaiting server-side metering and request events. Browser microphone previews are not treated as billed API traffic.
- API settings: configured/unconfigured adapter status; a configured URL is explicitly unverified. Billing links preserve the existing local billing preview.

The shared account-menu theme toggle persists dark/light preference across all three products. Responsive cards stack and navigation remains usable at narrow widths. Marketing/authentication styling stays independent.

## Validation

- Syntax / TypeScript checks, existing tests, focused API contract tests, and production build.
- Native Brave review of dark/light overview, request builder, API keys, preview-key dialog, cURL switch, transcription selection, copy-success feedback, and compact responsive layout via browser zoom. No key was created during UI verification and no external service was invoked.

Live authentication, real API-key issuance, request telemetry and billing still require backend connections. `config.js` remains unchanged.
