# ICORENIC Client Dashboard

## 1919 government workspace theme

The local `org-gic` company configuration uses the supplied circular 1919 logo, orange `#ED7B13`, gold `#E9B713`, readable charcoal text and white cards. Its banner includes the supplied trilingual centre identity and shortcuts to six starter public-service teams aligned with the existing GIC planning profile. These are configurable workspace teams, not a verified government organizational chart. Open `http://localhost:5173/Client%20Dashboard/index.html?preview=org-gic#overview`.

The original user-supplied PNG is stored without alteration at `Main Web/assets/client-branding/gic-1919.png`. Profile logos can now reference this restricted same-origin managed PNG directory as well as bounded inline PNG uploads. External URLs, path traversal and SVG references are rejected. Managed brand files are public presentation assets; do not store private documents in that directory. AMW’s saved profile and colors are unchanged. No government systems or phone line have been connected by this visual setup.

## Company colors and overview banner

Super Admin → Clients → company → **Branding & access** now saves optional company colors, a company profile logo (PNG, up to 64 KB / 512 pixels), an overview banner, and its heading/message. The primary color is used for navigation, actions and selected charts; the accent appears in small brand details. Cards stay white. Foregrounds adapt to light or dark primary colors; status labels retain semantic colors. These fields default off for existing workspaces.

The AMW local workspace uses the supplied AMW logo, navy `#092B55` and red `#E31B3A`. Its three product departments are Fixed Deposits, Finance Leases and Auto Loan, based on https://www.capitalleasing.lk/. Product buttons filter the permitted department view. Existing IDs for those three departments were retained; unused customer-care/collections/outreach configuration was removed after checking that there were no members or saved records. The previous configuration is backed up in the backend private directory. This is workspace presentation/configuration, not a connection to AMW systems or approval of product terms. The older Super Admin browser-local planning records remain separate from the server-saved client workspace configuration.

Verified: branding save/reload, logo rendering, department shortcut filtering, white cards, no browser console errors, backend validation and access tests, frontend rendering tests and static build.

## Workspace assistant and sample activity

The bottom-right **Ask Soul** panel answers questions using the permitted company departments, service briefs and setup information. Local information lookup works without provider credentials and currently answers in English. It is explicitly labelled as local lookup; it is not a connected generative AI model. Questions about unsupported prices, account details or live systems receive an unavailable-information response. Chat history stays in page memory and resets when workspace, department or sample mode changes.

Local workspaces and platform-admin previews include a **Show sample data** switch, enabled initially. Fictional calls, enquiries, agents, usage and charts are generated per permitted department without writing operational records or debiting credits. Switch it off to inspect the actual disconnected state. Real client memberships cannot enable these samples through an API query. Sample calls have illustrative text only, with no recording audio.

For optional AI responses, configure server-only `WORKSPACE_CHAT_LLM_ENABLED=true`, `VOICE_LLM_BASE` (HTTPS API base, with `/chat/completions` appended), `VOICE_LLM_KEY` and `VOICE_LLM_MODEL`. Only permitted service/setup facts and labelled sample aggregates are supplied as context; member lists and support tickets are excluded. This external provider path is off by default and has not been tested with real credentials. Missing configuration or provider failure falls back to local lookup. The assistant is read-only and does not book, dial, charge or change configuration. Its in-process limit is 20 requests per user/workspace per minute; distributed production rate limiting remains deployment work.

Company-facing frontend beside Super Admin, with white cards, black actions, gray navigation and restrained status colors matching Super Admin. Uses the existing Node static/proxy server and Python/FastAPI backend. No separate builder or duplicate backend.

Open locally: http://localhost:5173/Client%20Dashboard/index.html

## Run

From the project root run `npm start`. In `Super Admin/backend`, run `./start-local.ps1 -Service init` for migrations, then `./start-local.ps1 -Service api`. The voice worker is not required for this portal milestone. Existing voice workflows still use it.

## Implemented

- Overview, conversations, enquiries, AI agents, knowledge, campaigns, reports, credits, team, support and settings routes. Page search, keyboard shortcut, accessible dialogs and status export.
- Server checks client membership on every workspace request. Administrator, supervisor and viewer roles; only administrators see the member directory. Viewers can submit support requests but cannot create campaigns.
- Accepted email invitations identify the real organization and role. The local operator only accesses `local-client-workspace`, named “Your organization”; it cannot open real organizations by changing a URL or identifier.
- Campaign briefs save on the server as drafts. No audience contacts, dialling or external communications are performed.
- Support requests persist on the server. Super Admin → Support desk → Open server inbox can reply and change status. Client replies from ICORENIC are visible after a page reload. This register is separate from the older browser-local support tickets.
- Signup, verified invitation acceptance, sign-in, sign-out and reauthenticated password change UI use the existing Supabase client. No shared client passwords or application licence keys are used as authentication.

## Provider setup / release gates

Public Supabase configuration belongs in the existing `Main Web/config.js`; server identity settings belong in the backend environment. Set the Supabase allowed redirect URL to the deployed Client Dashboard index URL. Enable email verification. New invitees create their account and verify their email, then reopen the invitation and sign in. The invitation secret is removed from the URL immediately and kept only in page memory. It is not included in verification redirects, analytics or browser storage.

Configure `CLIENT_INVITE_ACCEPT_URL` to the deployed HTTPS index URL. Keep `CLIENT_INVITE_PORTAL_READY=false` and actual SMTP sending off until real signup, confirmation, invitation expiry, acceptance, sign-out and password change have passed end-to-end verification. No live provider credentials were configured for this milestone.

Use the same origin for each deployed UI and its API proxy. The existing development Node proxy is loopback-only. A separate production client host requires a production reverse proxy to the same FastAPI API. Only client portal and invitation acceptance paths additionally accept the configured client portal origin; platform support routes still require platform-admin authorization. Publicly serving a frontend does not authorize backend access.

Super Admin can now restrict invitation/member access by department and disable workspace access. SSO/MFA, a session-management UI, audit-review screens and production security/load testing remain release work. This implementation is not a claim of bank-grade production readiness.

Reference contracts: [Supabase signup](https://supabase.com/docs/reference/javascript/auth-signup), [Supabase password update](https://supabase.com/docs/reference/javascript/auth-updateuser).

## Honest operational state

Call runtime, recordings, agents, customer enquiries, CRM/ERP, knowledge, phone lines and billing are **not mapped to company accounts yet**. Their pages clearly show unavailable / awaiting connection states. Only an explicit company-configuration save imports the selected organization’s identity and department names. Call, customer, agent and financial fixture records are never imported. No invented balances, activity or latency. Campaign launching, real notifications, support email delivery, uploads and billing charges are not implemented here.

Dashboard records currently show the latest 200 permitted support/campaign records together, with department filtering applied before the limit; pagination and archival need implementing before larger-scale use. The example credit plans in Super Admin are not a billing ledger and do not become spendable client credits.

## Checks

- `npm run check` from root includes the new frontend modules.
- `node --test "Client Dashboard/tests/*.test.mjs"` verifies rendering, escaping, roles, navigation, CSV handling and local-session recovery.
- `node --test "Super Admin/model.test.mjs"` preserves existing Admin behavior.
- `./start-local.ps1 -Service test` from backend tests membership isolation, rejected cross-company access, role checks, persisted records and the support reply round-trip.
- `npm run build` includes only runtime frontend files in `dist/Client Dashboard`.

Browser verification on 9 December 2026: white/black/blue overview, navigation and no horizontal overflow at the current desktop size; campaign draft and support request persisted after reload; support request opened and resolved from Super Admin; client saw the reply. Page search, account/notification dialogs and the status-export action were exercised. Two explicitly labelled QA records remain in the isolated local workspace. No real client was invited, called, emailed or charged.

## Company customization and department access (9 December 2026)

Super Admin → Clients → company profile → **Branding & access** manages server-persisted company name, display name, PNG logo or initials, welcome text, support text, departments, service briefs and handover destinations. Client settings are centrally managed; clients request changes through Support. The older browser-local department/playbook editors remain separate: their names are imported only when initially preparing an unconfigured client profile, not continuously synchronized.

**Email invitations** now selects either specific departments (default UI choice) or explicit organization-wide access. The same scope follows an invitation into membership. Branding & access → Access can update or disable a pending invitation/member scope. Existing legacy memberships without a scope retain their previous organization-wide permissions; review them before production. “All departments” includes future departments; selected scopes do not. Removing a department does not broaden access. Role checks continue to apply within department boundaries.

Scoped members only receive authorized department/service configurations and support/campaign records. Unassigned legacy records are visible only to company-wide members. Scoped administrators do not receive the whole-company roster. New scoped records require an allowed department; a selected service must belong to that department. This applies to the implemented support/campaign APIs, not future call/CRM endpoints: those must adopt the same checks before connection.

The AMW example has six configured departments and service briefs. Open:
http://localhost:5173/Client%20Dashboard/index.html?preview=org-capital-example#services

This is a platform-administrator-only read-only preview, not a membership or live customer integration. Preview access never grants client API access. No AMW employee was invited and no operational data or approved product pricing was added.

Apply migration 0004_workspace_config before starting the API. Company configuration lives in client_workspace_profiles; invitation/member scopes live in client_department_scopes. Config updates and access changes produce audit events. Configuration saves currently use last-write-wins; concurrent editing/version conflict UI is not implemented.

Verified: backend isolation, cross-department write rejection, self-escalation rejection, account suspension, removed departments, invalid service links, invitation scopes and preview authorization. Browser: AMW branding/service save, persisted reload, department filter, invitation department checklist, monochrome layout and no client console errors.

Soul is the workspace chat companion. Its original SVG cloud mascot uses company color tokens for the body while keeping its face readable. The same character appears in the launcher, header and welcome screen. Hover waving is disabled with reduced motion. The mascot does not change assistant permissions or provider connection status.


Soul executive briefings answer today's calls, new enquiries/leads, open follow-ups, and department follow-up questions. Counts come from the server-authorized sample records in local preview, with an Asia/Colombo date and explicit fictional labels. Government workspaces use citizen service request terminology. Live feeds are not connected: sample-off mode reports unknown, never zero. These briefings are deterministic local lookups; optional LLM configuration does not make sample data live. Context resets when organization, department, access or sample mode changes. Soul blinks, looks down while typing, tilts while a request is pending and waves on reply; reduced-motion preferences disable animation.


Customer outcomes and personal overview layouts
- Overview, reports and enquiries now distinguish commercial sales progress from government information-service outcomes. AMW uses calls → leads → qualification → applications → business-confirmed sales. Government workspaces show information resolutions, pending referrals, repeat enquiries and recorded guide checks.
- Outcome counts, conversion denominators, outreach results and follow-up queues are derived from the authorized fictional records. Every case links to a sample call summary with intent, outcome, next action, owner and evidence. No live sales attribution, CRM integration, reminders or outbound execution is claimed.
- Customize overview lets each authenticated person select headline metrics, show/hide six sections and reorder sections with accessible up/down controls. A visual preview accompanies the controls. Preferences are stored per subject and organization in client_overview_preferences. They do not change department permissions or other members' layouts.
- Personal preference endpoints: PUT /v1/client-portal/{org}/overview-preferences (active membership) and PUT /v1/client-workspaces/{org}/overview-preferences (administrator preview, personal only). Dashboard responses include overview_preferences. The separate preview endpoint never edits a client's own layout.
- Apply backend migration 0005_overview_preferences before starting the updated API. It creates only the personal-layout table. Applied locally; production has not been changed.
- Verified: 75 backend tests, 25 client dashboard tests, frontend checks/build, and browser checks for save/reload/reset, company-specific choices, scoped outcomes, call summaries, Soul sales/review briefings and sample-off unknown states.
