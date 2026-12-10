# Client workspace email invitations

Implemented 9 December 2026. Entry points: **Client profile → Email invitations**, **Client access → Email invitations**, and **Client onboarding → Client handover → Email invitations**.

## Admin workflow

1. Select the organization and enter the recipient's name, business email and position (for example, CEO or Head of IT).
2. Choose a client role: workspace administrator, team supervisor or read-only viewer. The default is viewer. A job title does not automatically grant administrator access.
3. Set invitation validity to 24, 48, 72 hours or 7 days.
4. Prepare the email preview locally. When the production prerequisites are met, the same interface sends an email using the configured SMTP service.
5. Track prepared, preview-only, sending, sent-to-mail-server, unconfirmed-delivery, accepted, expired or revoked status. Resending rotates the key and invalidates the old link. Revoking stops future acceptance.

“Sent” means SMTP accepted the email; it does not prove inbox delivery. Uncertain delivery is not automatically retried. Existing invitations appear in server history; the invitation key is excluded from history responses and browser storage.

## Password and licence distinction

The invitation link contains a random, single-use setup token, **not a permanent password or application licence key**. The client verifies the invited email and chooses their own password on the separate Client Dashboard activation page. ICORENIC administrators do not type, email or retrieve that password. Later password changes belong to the client's account settings.

The separate client dashboard and activation/password UI are intentionally **not built in this change**, as requested. Local previews use the reserved `client-portal.example` placeholder and clearly state that the link is not a working activation page. Preview links cannot be accepted. No real invitation has been emailed during implementation.

## Implemented server behavior

- New tables: `client_invitations` and `client_workspace_memberships`, created by additive Alembic revision `0002_client_invitations` in the existing Python backend database. Existing client data and voice history are preserved.
- Platform administrators are separately authorized through the server's trusted `VOICE_PLATFORM_ADMINS` subject list. Ordinary voice workspace owners, operators and client users do not become platform administrators.
- Local development only permits the existing loopback local operator to manage previews. Existing cookie, CSRF, origin and request-size protections remain in force.
- Tokens contain 32 random bytes. Only the SHA-256 hash is persisted. Expiry, state, recipient email and single use are checked transactionally during acceptance. Tokens are carried in a URL fragment to avoid routine URL access logs.
- Roles are restricted to client workspace roles. Acceptance writes only a client membership; it grants no voice-lab membership, platform-admin role, production agent activation or licence entitlement.
- Acceptance verifies the signed account identity through the existing Supabase authentication boundary and checks the current Auth user has a confirmed email matching the invitation. Local operators cannot accept client invitations.
- Email delivery uses authenticated SMTP with certificate-verified STARTTLS. Provider failures return a sanitized, uncertain-delivery result; the system never reports confirmed inbox delivery.
- Audit events record preparation, preview/send requests, results, revocation and acceptance without logging keys or passwords. These server events are not yet displayed in the browser-local Audit trail screen.

## Endpoint contract

All management routes are under the existing same-origin `/api/voice` proxy.

| Action | Backend route | Authorization |
| --- | --- | --- |
| Read sending readiness | GET `/v1/client-invitations/capabilities` | Platform admin |
| Organization invitation history | GET `/v1/client-invitations?org_id=...` | Platform admin |
| Prepare invitation | POST `/v1/client-invitations` | Platform admin |
| Send / resend / local preview | POST `/v1/client-invitations/:id/deliver` | Platform admin |
| Revoke unaccepted invitation | POST `/v1/client-invitations/:id/revoke` | Platform admin |
| Consume invitation after verified account setup | POST `/v1/client-invitations/accept`, body `{token}` | Authenticated invited recipient |

Local mode always prepares a preview, even if mail credentials happen to exist. Accepted invitations cannot be revoked as invitations; removing an existing member requires a separate member-management workflow.

## Before real email is enabled

Set server configuration through the environment/secret store, never browser source:

- `VOICE_DEV_AUTH=false`
- `VOICE_SUPABASE_URL`, `VOICE_SUPABASE_ANON_KEY`, `VOICE_PLATFORM_ADMINS`
- `CLIENT_INVITE_ACCEPT_URL`: trusted HTTPS activation URL, with no query, fragment or embedded credentials
- `CLIENT_INVITE_PORTAL_READY=true` only after implementing and testing the client activation page
- `INVITE_SMTP_HOST`, `INVITE_SMTP_PORT` (default 587), `INVITE_SMTP_USER`, `INVITE_SMTP_PASSWORD`, `INVITE_MAIL_FROM`
- `INVITE_EMAIL_ENABLED=true` only after sender/domain configuration and delivery testing

Also configure the existing public Supabase settings for the administrator UI. The invitation UI reuses the existing Supabase client and sends its account token to the backend; the server checks the trusted administrator subject list.

The Client Dashboard activation page reads and immediately clear the fragment, verify/register the email account, set a password via the identity provider, then POST the token to `/accept` using that authenticated account. It must only enter the organization's dashboard after the server confirms acceptance, and every subsequent client API must authorize against server membership. Display-name/job-title fields are never authorization evidence. Use a same-origin client API proxy; the acceptance and client-portal routes permit the configured client portal origin in addition to the admin origin.

Existing reference APIs: [Supabase getUser](https://supabase.com/docs/reference/javascript/auth-getuser) and [Supabase updateUser](https://supabase.com/docs/reference/javascript/auth-updateuser). Production Supabase/MFA, SMTP delivery and the deployed client portal still require end-to-end acceptance tests. Multi-instance PostgreSQL invitation races and deployment/load testing are not certified by the local SQLite tests.

## Verification

Isolated tests cover preview/no-mail behavior, token hashing, server history, duplicate prevention, invalid input and roles, cooldown, rotation, revocation, expiration, administrator boundaries, SMTP-offline gating, sanitized uncertain delivery, recipient binding and single-use acceptance. SMTP and verified-account calls are mocked in lifecycle tests; no external recipient is contacted.

Browser verification: a synthetic recipient under the existing Example project produced a local email preview, appeared in history, was revoked, and remained revoked after reopening. The AMW profile opens the dialog with AMW preselected. White surfaces and existing layout styling are retained; no console errors or dialog overflow were observed.

Final checks: **45 Python backend tests passed** (17 invitation cases plus 28 existing tests), **108 root JavaScript tests passed**, **54 Super Admin model tests passed**. Project syntax/TypeScript checks, Python lint and static build passed. Source inventory now covers 705 controls across 13 modules. These local checks do not certify live email delivery or the future client activation experience.
