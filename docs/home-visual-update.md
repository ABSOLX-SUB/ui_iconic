# Homepage visual update — 7 December 2026

The existing plain JavaScript site keeps its Colombo hero, blue navigation, product overview, agent examples, and separate pricing page.

## Voice effect

`assets/editorial/voice-orb.js` adapts the supplied OrbBloop concept to the site's ES modules. The supplied React excerpt references a WGSL shader and helper modules that were not included. This implementation uses an original WebGL shader instead; it is not an exact integration of that component.

Four palettes: Warm (orange), Expressive (purple), Clear (yellow), Calm (green). The follow-up palette request replaces the cyan sphere with yellow and matches each card's controls and progress bar to its sphere. Existing MP3 greeting previews drive low, middle, and high frequency color and shape modulation through a Web Audio analyser. Playback requires a click; no microphone permission is requested. Loading, speaking, and ready states are visible.

GPU renderers initialize only for visible cards, render at approximately 30 fps, pause when hidden/offscreen or when motion is paused, and release resources on route cleanup. Reduced motion produces a static frame. CSS spheres remain the fallback if WebGL cannot initialize or loses its context.

## Homepage additions

`home-details.js` and `home-details.css` add a Creative notebook with three keyboard-accessible example tabs and an API introduction with JavaScript/Python examples and a working copy button. API examples follow the existing draft documentation and explicitly indicate that a backend connection is required.

The studio artwork was generated using the user-requested Higgsfield plugin, job `13fe8192-8179-4852-be22-fee37ed0cb0d`. It is a conceptual Colombo recording workspace, not a photograph of ICORENIC premises. The optimized local asset is `assets/editorial/creative-studio-higgsfield.webp` (1344 × 752). Homepage composition was informed by https://join.elevenlabs.io/ without copying its product capabilities or customer claims.

## Framework note

The current site does not use React, TypeScript, Tailwind, or shadcn. No framework migration or dependency installation was necessary for this update. Components and styles remain in `assets/editorial/` rather than introducing an unused `components/ui` directory. Exact reuse of the supplied TSX component would first require a React/TypeScript build, Tailwind/shadcn configuration with an `@` alias, its `vgpu` dependency, and all omitted `orb-bloop-utils` modules and shader source.

## Validation

Syntax checks, the existing 27 tests, and static build pass. Browser checks cover four GPU-rendered palettes, intentional audio playback with measured nonzero energy, motion pause/resume, Creative tabs, code language switching and copy, and mobile layouts at 390px without horizontal page overflow.

Pre-change files are saved in `work/before-rich-home-2026-12-07`.
