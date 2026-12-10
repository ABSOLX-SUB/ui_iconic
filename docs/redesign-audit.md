# Icorenic public website redesign

Reviewed 2 December 2026. This updates the existing vanilla JavaScript, CSS and hash-router project in `D:\ICORENIC VOICE WEB`. It does not replace the application or implement a production call-center backend.

## Reference map

Browser inspection was performed on the rendered sites, with representative screenshots displayed during the working session. These screenshots are not bundled production assets.

| Reference inspected | Observed pattern | Icorenic implementation |
| --- | --- | --- |
| Primero English home | Sky-led opening; centered two-line message; restrained navigation; broad dropdown; editorial headings; product selectors beside a larger software window | Original mountain hero, shared navigation, capability introduction and product stories |
| Primero Ontology, Agents, Business Intelligence, Internal Apps | Product-specific introductions; supporting explanation and legible product windows | Creative, Agent and API detail pages |
| Primero financial services, retail, consumer packaged goods, insurance, manufacturing, governance, real estate | Industry context and structured use-case storytelling | Four fictional conversation scenarios; solutions page |
| Primero retail | Expandable FAQ inspected in its open state | Native details/summary FAQ |
| Primero About, Careers, Resources | Consistent editorial page shell and topic-specific sections | About, careers and resources routes in the shared public shell |
| Primero Sede customer story | A substantial story composition rather than a logo wall | Work page links to real local screens; no borrowed customer results |
| Primero contact | Contact panel and visible form fields | Existing local brief form retained with explicit non-submission message |
| ElevenLabs home | Five-voice selection, centered emphasis; next-voice interaction verified | Five gradient orbs, four audio demonstrations and one unavailable live preview |
| ElevenLabs text-to-speech | Clear text/input-to-voice relationship | Speech product window plus intentional audio playback |
| ElevenLabs agents | Scenario-led explanation | Scripted support, order confirmation, sales and reminder examples |
| ElevenLabs text-to-speech API | Developer-oriented product explanation | Conceptual integration flow and actual adapter notes |

Primero URLs used: `https://primero.com/?lang=en`; `/product/ontology`, `/product/agents`, `/product/bi`, `/product/internal-apps`; `/industries/financial-services`, `/industries/retail`, `/industries/consumer-packaged-goods`, `/industries/insurance`, `/industries/manufacturing`, `/industries/governance`, `/industries/real-estate`; `/about`, `/careers`, `/resources`, `/customers/sede` (English query where supported). ElevenLabs URLs: `/`, `/text-to-speech`, `/agents`, `/text-to-speech-api`.

Measured on Primero home at a 1280px viewport: 40px horizontal gutters, approximately 63.12px hero type with 59.33px line height, centered heading bounds approximately x=273px and width=718px, and approximately 42px section type. The product composition places the larger visual to the right. Measurements are observations at that viewport, not universal specifications. Icorenic scales the same hierarchy responsively and retains its existing Inter font and blue `#026dcc`.

Inspected interaction states include the desktop platform dropdown, product selection, an expanded retail FAQ, contact panel, mobile home/menu, and ElevenLabs next-voice selection. Not every hover, animation frame, contact submission or complete scroll state on every industry page was tested. The public sitemap request was inaccessible through the web tool; navigation supplied the page list. No competitor audio, copy, logos, screenshots or artwork is used in the website. The mountain animation is an original implementation, not an assertion about Primero's rendering engine.

## Document and repository evidence

All three supplied PDFs were extracted and read in full: Call-Center-Screens-and-Functions (9 pages), Call-Center-Design-and-Agent-Brain (8 pages), and Absolx-Voice-Platform-Dev-Spec (13 pages). Extracted text is retained in `work/redesign-audit/` for review. These documents describe requirements, not deployment evidence.

The application has no package dependencies, uses a local Node static server, and stores preview workspace records in browser localStorage. Existing source modules, routes, adapters, local draft persistence, forms, technical identifiers and workspace screens remain in place. The current `config.js` contains no configured production endpoints. No authentication, payment, production voice engine, CRM connection or cloud deployment has been verified.

## Internal capability matrix

| Capability | Evidence and current status | Public treatment |
| --- | --- | --- |
| Four greeting audio files | Existing synthesized MP3 assets; two underlying voices, four deliveries | Playable demonstrations, not a production voice catalogue |
| Fifth voice orb | No fifth audio asset or live session endpoint | Explicitly unavailable conversation preview |
| Sinhala, English, mixed Sinhala-English TTS | Documented scope; configurable generation adapter in the repository; endpoint empty | Product scope explained; production generation requires connection |
| Streaming/file generation | Specification and adapter concepts | No deployed streaming claim |
| Voice-to-voice | Live speech exchange in the specification; local microphone try page and scripted examples | Not a voice changer; no fake listening or generated response |
| Speech-to-text | Supporting adapter and transcription workspace | Supporting capability, not a separately launched public product |
| API, scoped sessions, keys, usage | Local preview screens and configurable adapters; broader contract unapproved | Conceptual flow; preview keys do not authenticate with a service |
| Agent editor and instructions | Existing local draft editor | Link to genuine local screen |
| Product sheets | Existing local editor, rate/date validation | Local preparation tool; no guaranteed production enforcement |
| Documents and knowledge | Existing local upload/draft flow and keyword source matching | Explain actual local search; no semantic-retrieval claim |
| Calls, tickets, leads and follow-up | Existing sample/local record screens | Real screen links with local/sample disclosure |
| Customer timelines | Not established as a complete connected feature | No invented customer-timeline showcase |
| Public demo | Existing fixed-reply text simulation, four fictional agents, five-message limit and result view | Explicitly scripted, non-recording; no phone call, financial action or real handoff |
| Contact | Existing save/download brief flow; contactEmail and bookingUrl not configured | Explicitly saves on device; does not send a message |
| Sign-in/sign-up/reset | Existing screens and configurable auth URL; service unconnected | Unavailable service disclosure retained |
| Balance, top-up, purchase requests | Local preview screens; billing service not connected | No charge or live purchase implied |
| Pricing | No approved production prices in supplied evidence | Public pricing replaced with scope/planning guidance; legacy workspace estimates preserved as existing local functionality |
| Outbound dialing, queues, human desktop, supervisor tools | Documents contain planned scope; frontend presence is not engine evidence | No production availability claim |
| Messaging, external CRM, on-premise | Not verified connected | Not marketed as available integrations |
| Response time and accuracy | Documents contain targets, not measurements of this deployment | No latency, accuracy or efficiency achievements published |
| Clients, funding, certifications, partnerships | No approved evidence/assets supplied | No invented logos, quotes, statistics or certifications |
| Cloning, dubbing, marketplace | Later scope | Not imported from competitors |

### Unresolved product decisions

- **Recording:** Screens and Functions specifies demo recording off; the development specification describes recording with notice. The unconnected public preview remains non-recording. Production behavior and privacy wording need explicit approval.
- **Permissions:** The screens document describes four roles; the agent-brain document expands to eight; the development specification describes six including owner/developer. These are not silently merged into a deployed authorization model. Backend ownership must settle the role matrix.
- **Sensitive actions:** Verification, approved sources and human review remain boundaries in the public examples. No actual payment, order mutation or identity-verification outcome is simulated as completed.
- **Technical naming:** Existing Absolx identifiers are retained where technical compatibility may depend on them. Public branding is Icorenic.

## Design implementation and assets

The hero is an explicitly documented **2.5D fallback**, not real-time terrain geometry. No suitable terrain mesh, foliage asset set or existing mountain renderer was available. A generated original landscape poster supplies depth; separate transparent grass, clouds, mist and two small butterflies provide restrained motion. Native HTML carries all copy and controls. Desktop pointer movement is limited to a few pixels. Motion pauses outside the viewport, in a hidden tab, on user pause and with reduced-motion preference. Audio never starts on page load.

Generated artwork is in `assets/editorial/mountain/`. User images were visual references; their pixels, watermarks and promotional overlays are not production assets. Four generation passes produced: (1) a wide five-peak Knuckles-inspired scene, (2) a portrait composition preserving five peaks, (3) a transparent foreground grass fringe, and (4) a wider-sky hero revision. The common art direction requested natural standing eye height, unequal green/rocky peaks, atmospheric valley depth, blue sky, tiny wildflowers, soft sunlight, naturalistic 3D-style rendering, and no people, hands, furniture, flags, buildings or embedded text. Production files are compressed WebP exports. No runtime image-generation dependency exists.

Main modules:

- `mountain-scene.js`: layered environment and lifecycle management.
- `voice-orbs.js`: selection, intentional playback, Web Audio analyser, transcript and media states.
- `product-stories.js`: product tabs, fictional scenario tabs and knowledge explanation.
- `mountain-home.js`: complete homepage composition and native section navigation.
- `public-redesign.js`: consistent product, capabilities, solutions, pricing, resources, docs, quick-start, work, about and careers pages.
- `site-chrome.js`, `site-shell.js`, `redesign.css`: shared public navigation, footer, account presentation and responsive system.

The existing contact, legal, auth, purchase and demo routes retain their working form behavior within the shared shell. The existing workspace is preserved. Old unused editorial files remain in the repository to avoid deleting unrelated work; further bundle pruning can be a separate measured optimization.

## Validation

Preview: `npm run dev` → `http://localhost:5173/#website`.

The first visual pass covered 1920×1080, 1440×900, 1024×768, 768×1024, 390×844 and 320×740. Screenshots exposed a missing mobile word space, desktop CTA/ridgeline overlap, a tablet toggle with unstyled bars and a 1024px outer-peak crop; these were corrected. No horizontal document overflow was measured at those widths. Product, capability, footer, contact and account layouts were also inspected. This is a Chromium/in-app-browser check, not a cross-browser certification.

Browser interaction checks: voice play/pause/resume/stop, unavailable fifth orb, product selection, payment-reminder scenario, FAQ expansion, mobile menu/Escape, native section scrolling, required contact field validation, sign-in unavailable disclosure, scripted demo answer, unsupported-question fallback and result screen. No real message or payment was sent. No microphone permission was requested.

Automated regression checks cover existing CSV, language, validation, exports, records, pricing-preview and microphone cleanup behavior. Added voice-orb tests cover no autoplay, play/pause/resume/stop, unavailable state, rejected media/retry, rapid-selection race and hidden-page/pending-play cleanup. See `tests/voice-orbs.test.mjs`. A late completion from a previous sample no longer pauses a newly selected sample.

The final validation results and local asset measurements are recorded in `redesign-validation.md`. Local-server timings are not production Core Web Vitals. Reduced-motion rules and lifecycle cleanup are implemented and source-reviewed; OS-level reduced-motion and Safari/Firefox require a separate device/browser pass.

## Remaining requirements before production

Provide approved service URLs, authentication, billing and voice contracts; approved prices and policy decisions; production contact delivery; and any real customer stories or recruitment openings. The artwork is an original visual interpretation of the Knuckles landscape, not a surveyed reconstruction. A future genuine 3D version requires a suitable terrain/foliage asset pipeline and device-performance budget. The existing hash router has client-rendered metadata; crawlable per-route server rendering is outside this presentation redesign.
