# Creator workspace implementation

Reference: ElevenLabs creator workspace, inspected in the user's signed-in Brave browser on 8 December 2026. Reference screenshots were captured in the chat during review. No reference account settings, projects, or credits were changed.

Inspected screens: Home, Voices Explore, account menu, Text to Speech, Studio, Flows, Producer, Apps, Assets, Voice Creation, Sound Effects, Image & Video, Voice Isolator, Voice Changer, Music, Speech to Text, Dubbing onboarding, Audiobooks.

## Implemented

- Shared dark creator shell, compact tool navigation, search, account dropdown, and mobile sidebar.
- Home and My projects use the existing local speech-script model. Navigation focuses on text to speech, transcription, voice samples, saved files, and planning.
- Voices Explore / My voices, text search, language and category filters, sorting, saved voices, curated collections, and bundled audio previews. Sinhala recordings are samples, not synthesized user text.
- Speech editor retains working device preview / configured TTS endpoint support; advanced controls collapse to keep the editor focused. Switching language preserves entered text.
- Assets stores supported files in IndexedDB on this browser; search, media/text preview, download, and reload persistence. Maximum 25 MB per file. No remote upload.
- Audiobook scripts use the speech editor with an audiobook kind and appear on the bookshelf after saving.
- Script planner and Voice direction provide local notes that can be saved, reopened, edited, and used to start a script. They do not claim AI generation or voice cloning. Sinhala voiceover templates cover videos, ads/client work, and book explainers using icorenic imagery and sample scripts. Unsupported Sound Effects, Image & Video, Voice Isolator, Music, Voice Changer, and Dubbing pages are removed; their old routes redirect to Home. Existing saved data is preserved.

## Data

Existing workspace JSON remains `icorenic.workspace.v2`. Additive arrays: `creatorVoices` (sample IDs), `creatorBriefs` (local direction drafts). Assets use the `icorenic-creative-assets` IndexedDB database, `files` object store. Workspace JSON export does not include asset blobs; download those individually from Assets. Clearing browser data removes these local records.

## Validation

- Syntax checks and TypeScript checks passed.
- 35 tests passed, including combined voice filters, non-mutating sort, bundled audio existence, and file validation boundaries.
- Production build passed.
- Brave UI checks: sample audio reached its duration, save/unsave and My voices, account dropdown, brief save and reload persistence, file upload and reload persistence, desktop layout, 390px responsive layout and mobile navigation.
- Starter brief and bundled greeting sample were added to the local Brave workspace during verification.

Supabase credentials, production voice generation, billing, and cloud sync remain configuration/backend work. Video/music generation, sound effects, isolation, cloning, and dubbing are outside this creator workspace scope. This is an interactive creator frontend, not an implementation of ElevenLabs' model services.

## Product scope correction — 8 December 2026

ElevenLabs is layout inspiration, not the icorenic product catalog. The unsupported tools were removed and the sidebar, Home shortcuts, route directory, and template workflow now reflect icorenic Creative. Syntax checks and the production build passed after this change. Fresh browser verification was interrupted by active user input in Brave; the UI checks above refer to the earlier implementation.


## Light and dark themes — 8 December 2026

- A labeled Light mode / Dark mode control in the creator header changes the entire Creative shell without rerendering the editor or losing unsaved text. Preference is stored separately as `icorenic.creative.theme`; blocked storage still allows in-session switching.
- Shared neutral color roles cover sidebar, editor, voice library, local files, planner, templates, account menu, and dialogs. Photographs and decorative hero artwork retain their colors.
- Speech Studio now has an explicit Save project action, a focused editor, grouped preview/download controls, readable helper text and character count, and quieter project deletion controls that retain the existing confirmation.
- Pronunciation dictionary access moves into Advanced settings. The oversized telephony promotion panel is removed only from Creative Studio.
- Production build, syntax/TypeScript checks, and all 35 existing tests passed. Preference persistence, invalid preference, and unavailable-storage checks passed. Muted text against raised surfaces measures 5.02:1 in light and 6.74:1 in dark.
- Live visual verification remains incomplete: native Brave control was blocked by active-user-input protection. Desktop/mobile layout rules have been implemented but were not screenshot-verified in this change.
