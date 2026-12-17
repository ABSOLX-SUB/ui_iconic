# Super Admin Platform Integration

## Architecture

The active Super Admin dashboard connects directly to the existing
Platform backend through the same-origin frontend proxy.

Browser
  -> /api/platform/v1/admin/*
  -> Platform backend
  -> PostgreSQL

Authentication uses the existing Better Auth session cookie.

The generated frontend backend and Supabase are not required.

## Dashboard

Development URL:

http://localhost:5173/Super%20Admin/

Implemented files:

- Super Admin/index.html
- Super Admin/platform-app.js
- Super Admin/platform-admin.css
- Main Web/assets/platform-ui/platform-admin-client.js
- server/platform-proxy.mjs
- server/site-files.mjs

## Connected sections

- Platform overview
- Organizations
- Users
- Voice agents
- Conversations
- Knowledge sources
- API request logs
- Token usage and wallet balances

All connected reporting sections use actual Platform API responses.

## Access control

The dashboard requires a valid authenticated session and an active
platform administrator permission.

Anonymous requests are rejected with HTTP 401.
Authenticated standard users are rejected with HTTP 403.

The backend is the authority for administrator access.

## Browser verification

All 12 browser checks passed, covering reporting sections, refresh,
sign-out, sign-in, unavailable operations and console errors.

## Limitations

The active dashboard is a read-only replacement layout.
Original frontend implementation files remain available for reference.

Unsupported operations are marked unavailable rather than simulated.

Administrative mutations, invitations, CRM, telephony, licensing,
payment management and other unsupported operations remain pending.

Reporting lists are limited to 100 records.

Development billing remains disabled.
