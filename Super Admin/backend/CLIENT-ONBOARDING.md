# Client invitation and welcome flow

The invitation panel in Super Admin has a **View welcome screens** link. A company is required before sending or preparing an invitation. The UI-only review URL is `/Client%20Dashboard/index.html?welcome=1`; it creates no accounts, memberships, companies or records.

## Recipient journey

1. The platform administrator chooses the company, recipient email, role, department access and expiry.
2. The email contains a one-time invitation link and a separate 12-digit numeric activation code. Resending rotates both. Only hashes are stored; the raw key is not returned in invitation history, logs or browser storage.
3. The first screen greets the actual company by name: “[Company name], welcome to ICORENIC.” The recipient applies the 12-digit code before the account form appears, then creates an account with their invited email and password, verifies their email, reopens the original invitation and signs in. Existing accounts can sign in directly.
4. The API requires a verified matching email, valid unexpired invitation, and matching activation key before creating membership. Local invitation previews cannot create membership.
5. The client sets a name and workspace username, then completes all five product-tour steps in order. There is no skip option. The API rejects skipped steps and premature completion.
6. Progress is saved per member and organization. Returning members resume unfinished onboarding. Completed members enter the dashboard; the account menu offers replay.

The workspace username is a display handle, not a unique authentication identifier. Sign-in uses the verified email. Language preferences do not promise provider support or translate the UI. The activation key activates workspace membership only: it is not a production calling entitlement, billing plan, password or service credential.

## Configuration and deployment

Run `python -m alembic upgrade head` before starting the updated API. Migration `0008_client_onboarding` adds invitation activation hashes and per-member progress; `0009_activation_attempts` persists the code attempt limit (eight failures per invitation within 15 minutes). Existing invitations with old alphanumeric keys must be resent. Codes retain leading zeros, are bound to high-entropy invitation tokens, and are rechecked when accepting the invitation.

Configure the existing Supabase frontend public config and backend `VOICE_SUPABASE_URL`, `VOICE_SUPABASE_ANON_KEY`, and `VOICE_PLATFORM_ADMINS`. Turn on email confirmation in the identity service and allow the deployed Client Dashboard URL as its email redirect. Account passwords are handled by that identity provider, not the application database.

Set `CLIENT_INVITE_ACCEPT_URL` to the HTTPS URL of `Client Dashboard/index.html`, `CLIENT_INVITE_PORTAL_READY=true`, SMTP credentials (`INVITE_SMTP_HOST`, `INVITE_SMTP_PORT`, `INVITE_SMTP_USER`, `INVITE_SMTP_PASSWORD`, `INVITE_MAIL_FROM`), and `INVITE_EMAIL_ENABLED=true`. Production must use `VOICE_DEV_AUTH=false`. Serve the browser and `/api/voice` proxy on the same origin. Keep secrets server-side.

Email delivery and a real provider verification callback have not been exercised against live credentials. Automated tests use isolated temporary databases and mocked mail/identity responses. A successful SMTP handoff is not proof of inbox delivery. No real invitation was sent during implementation.
