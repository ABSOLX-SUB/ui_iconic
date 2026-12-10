# Dashboard reference refresh — 9 December 2026

## Reference and scope
Compared the supplied ElevenLabs Home, Voices, Text to Speech and MCP/API screenshots with the signed-in Home, Agents and MCP/API pages in Brave. Retained ICORENIC branding, supported features and actual service states.

Updated the shared shell, Creative home, voice library, speech editor, Agent overview and API overview. White is the default; dark mode remains available. The persistent credit indicator reports unavailable values honestly when billing is disconnected.

## Visual review
- Creative desktop: centered prompt, tool shortcuts, photographic banners, quickstarts and bottom product switcher.
- Creative narrow preview (approximately 535 px): content reflows without the desktop sidebar occupying the canvas.
- Agent desktop: overview, equal-width metrics, activity and setup cards.
- API desktop: tabs, copyable setup brief, assistant cards, equal-width metrics, activity and service list.
- API dark mode: surfaces and typography remain consistent; restored light mode after review.
- Voice library: compact voice rows and collections; Tamil filter returned 10 voices and Sinhala kids returned 5.
- Product switcher: navigated Creative → Agent → API → Creative.

## Validation
- npm run check: passed (syntax and TypeScript).
- npm test: 54 tests passed during this refresh.
- npm run build: passed after the final metric and link adjustments.

## Intentional differences and limits
The Agent overview remains an activity dashboard; ElevenLabs' current Home uses an Architect prompt. ICORENIC has no equivalent connected agent-authoring service. Unsupported products and fictional balances were not added. This is a frontend styling and layout refresh, not an exhaustive pixel-for-pixel reproduction of every ElevenLabs page. The banners use existing project artwork.

Native browser input lost window geometry at the end of review, so final filter reset and banner-dot interaction were not rechecked. The earlier navigation and filter checks completed successfully.

## Voice library and creator additions
- Replaced numbered labels with display names, including Sinhala-script names; stable catalog IDs are unchanged.
- Removed visible voice totals, shortlist totals and banner counts. The library renders six entries per page with Previous / Explore more controls.
- Added distinct brighter voice artwork colors. Verified the featured page and next page in the local browser.
- Added Voice Cloner and Audiobooks to Create navigation; verified both routes and Speech to Text. Voice Cloner supports local sample selection, playback, consent and draft storage; generation remains disconnected. Audiobooks opens the narration-script workspace.
- Added a neutral circular credit indicator around the profile initial. It does not imply a known usage percentage while billing is disconnected.
- Checked final voice library screenshot, cloner desktop layout and navigation. No live cloning request or billing action was performed.
- Existing 54 tests, syntax/TypeScript checks and production build passed during this update.


## 2026-12-09 — Agent/API product scope

User retired the Creative product in favor of real-time call agents, agent building, API and MCP. Active workspace and sign-in choices now contain only Agent and API. Legacy Creative bookmarks migrate to Agent overview; no saved user data is deleted. Removed Creative from public product menus, homepage sections, pricing and catalog. Speech synthesis/recognition remain developer API capabilities.

Verification: 56 automated tests passed, including scope migration and workspace ownership. Browser confirmed a legacy #voices URL redirects to #agent-home, the mobile sidebar shows Agent builder/Call agent/MCP/Developer API, and #api-mcp renders the API workspace. Live services remain explicitly disconnected.
