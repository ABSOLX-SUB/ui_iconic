# icorenic Agent workspace

Implemented 8 December 2026. The supplied ElevenLabs screenshot informed the product switcher and restrained workspace layout. The authenticated reference URL did not provide readable page content through browsing.

- `#agent-home`: original icorenic overview, actual local counts, starter templates, and recent agents.
- `#agents`: searchable saved agents, create/edit flows, and links to each agent's call preview.
- `#agent-call` or `#agent-call/<id>`: explicitly started text simulation, Sinhala/English greeting and language flow, end/restart controls, and optional local transcript saving.
- Existing agent editor, knowledge, workflows, campaigns, integration drafts, and call history remain connected to the same state.
- Bottom-left product switcher connects Creative, Agent, and the existing API workspace. Agent and Creative share light/dark mode and the account-menu theme control.

Calling limitations: no telephone number is dialed, no microphone is activated, and replies are prepared examples. Live runtime and telephony services are not configured. Saved previews are labeled Scripted test and appear in Call history under My test calls. Counts do not imply deployed agents or live activity.

Validation: production build and syntax/TypeScript checks passed. The 35 existing tests and four additional Agent tests passed, covering real local counts, escaped user content, preview lifecycle and listener cleanup, transcript snapshot deduplication, and failed-storage rollback. Visual verification is incomplete because the native browser inspection tool failed.
