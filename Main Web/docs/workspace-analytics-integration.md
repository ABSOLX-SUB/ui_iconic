# Platform Workspace Analytics Integration

## Overview

Connects the existing frontend dashboards to authenticated Platform workspace analytics.
Dashboard metrics are retrieved from the existing Platform backend rather than generated sample data.

## Data flow

Browser -> Same-origin frontend proxy -> Platform analytics endpoint -> PostgreSQL.

- Browser endpoint: /api/platform/v1/analytics/overview
- Platform endpoint: /v1/analytics/overview
- Authentication: existing Better Auth session.
- No separate generated backend or Supabase service is required.

## Connected dashboards

| Page | Connected functionality |
| --- | --- |
| Agent Overview | Saved agents, conversations, knowledge sources and conversation activity. |
| Call Analytics | Lifetime metrics, duration, token usage coverage and 30-day UTC activity. |
| Developer Overview | Recorded LLM tokens, billable tokens, wallet balance and recent deduction count. |
| API Usage | Shared workspace token metrics. |
| Token Usage History | Existing Platform billing records and corrected navigation label. |

## Navigation

The existing product routing architecture is preserved.
The retired Home route redirects to Agent Overview.
A separate legacy Home analytics dashboard has not been reactivated.

## Implementation files

- Main Web/app.js
- Main Web/assets/platform-ui/analytics-client.js
- Main Web/assets/platform-ui/agent-workspace.js
- Main Web/assets/platform-ui/api-workspace.js
- Main Web/assets/platform-ui/developer-overview.js
- Main Web/assets/platform-ui/workspace-layout.js
- server/platform-proxy.mjs

## Data handling

- Analytics responses are validated before use.
- Loading and unavailable values are displayed explicitly.
- Missing LLM usage is not represented as zero.
- Saved Platform agents are distinguished from local drafts.
- Dashboard totals are independent of the limited conversation history list.
- Analytics refreshes when entering supported dashboard routes.
- Call Analytics includes a manual refresh action.

## Local integration services

- Frontend: http://localhost:5173
- Platform: http://127.0.0.1:3005
- Existing engine adapters on ports 8000 and 8011 remain unchanged.
- The integration environment uses the isolated local test database.

## Verification

- Frontend JavaScript syntax checks passed.
- Frontend TypeScript checks passed.
- Authenticated HTTP verification: 16/16 passed.
- Final browser verification: 6/6 passed.
- Empty workspace API behavior verified.
- Populated workspace dashboard rendering verified.
- Manual analytics refresh verified.
- Existing Home redirect verified.
- Token Usage History breadcrumb verified.
- No application JavaScript console errors reported during final browser verification.

## Known limitations

- Telephone calling is not connected.
- API request logging is not available.
- Monetary spending and lifetime per-product totals are not available.
- Live billing deductions remain disabled.
- Empty-workspace browser rendering was not separately verified.
- Automatic updates following creation of new conversations were not separately verified.
- Browser workspace identity was not independently reconciled with the HTTP test account.
- No production deployment is included in this milestone.
