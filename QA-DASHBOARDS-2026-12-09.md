# Dashboard QA — 9 December 2026

## Customer Dashboard

Removed the separate requests/tasks, bookings, orders, tracking, calendar and follow-up management pages from client navigation, search and menu customization. Retired hashes resolve to Overview. Existing server records and the Super Admin work console remain intact.

Overview now emphasizes calls, recorded resolution, leads where applicable, callbacks, handovers, call duration, peak hours and credits. Saved layouts containing retired business metrics migrate to a complete call-focused set. Call disposition is explicitly separate from sale/booking completion.

Added a company-specific CRM/ERP workspace link. Configure it under CRM / ERP or Super Admin → client → Connections & code → Configure CRM connection. Workspace settings also links to this setup. Valid links open a new tab with noopener/noreferrer. Missing links show setup; no client destination is invented. Links are HTTPS-only, reject embedded credentials, query parameters and fragments, and do not create an API connection or shared sign-in.

Browser checked all 13 client menu destinations, overview customization, menu customization, sample-data on/off, the disconnected state, CRM configuration visibility and final desktop layout. No console errors were observed during this sweep. Preview remains read-only.

## ICORENIC Super Admin

Browser checked all 21 main navigation destinations, home layout, onboarding dialog and required-name validation, client CRM configuration and the new workspace-link field. No new organization was created during QA. No browser console errors were observed.

Earlier local connector verification exercised configuration save, health test, reviewed export, receipt persistence and status refresh with the in-process simulator. Exports remain disabled after that test. The simulator receipt is explicitly named as local test data, not a connection to Asiri.

## Automated coverage

- Customer Dashboard: 42 tests passed.
- Super Admin model: 54 tests passed.
- Main platform: 110 tests passed.
- Backend: 108 tests passed in the final full-suite run, including portal-link validation and persistence.
- Total: 314 passing automated tests across these four suites.
- Frontend syntax checks, TypeScript checks and production static build passed.
- Ruff passed for the changed connector and its tests.

Existing backend tests exercise tenant/department permissions, invitations, client operations, local voice workflows, knowledge boundaries, recovery and CRM idempotency. They use controlled local test services.

## Issues fixed during this pass

- Retired business screens could still be selected from personal menu customization.
- Saved healthcare/sales overview preferences could leave an incomplete KPI row.
- Shared legacy overview renderers could show empty or irrelevant sections after changing customization.
- CRM handover navigation needed a client call-history destination while preserving the Super Admin work-console link.
- CRM launch links required backend and frontend URL validation and separate configuration from API origins.

## Limits and remaining activation work

This is a local regression and desktop UI review, not a certification that every possible interaction is production-ready. Screens were reviewed in the current desktop browser; mobile was outside the requested scope. No external CRM/ERP URL, provider credential or production system was supplied.

Live inbound/outbound telephony, actual Sinhala/Tamil/English voice quality and latency, delivered email/WhatsApp invitations/reminders, real CRM/ERP acknowledgements, payment charging, infrastructure monitoring, load/soak tests, multi-browser compatibility and penetration testing were not verified against production services. Existing preview/sample labels remain because local examples are not live operations. No production data, real outbound calls or customer charges were made.
