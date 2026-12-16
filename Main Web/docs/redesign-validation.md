# Redesign validation — 2 December 2026

## Automated checks

- `npm run check`: passed.
- `npm test`: 27 passed, 0 failed, 0 skipped.
- `npm run build`: passed; static output in `dist/`.
- No dependencies were added.

## Browser checks

In-app Chromium preview at `http://localhost:5173/#website`:

| Viewport | Observed result |
| --- | --- |
| 1920 × 1080 | Five peaks readable, copy and actions in sky; no horizontal overflow |
| 1440 × 900 | Desktop hero, capabilities, product detail and footer inspected; no horizontal overflow |
| 1024 × 768 | Outer-peak crop corrected; desktop dropdown inspected and Escape restored focus |
| 768 × 1024 | Tablet toggle corrected; menu opens and Escape closes with focus restoration |
| 390 × 844 | Mobile hero, contact, account, API and voice-player layouts checked |
| 320 × 740 | Hero minimum height adjusted to 790px to separate CTAs from the ridgeline; no horizontal overflow |

The narrow hero is deliberately taller than the smallest viewport; its lower motion control is reached with ordinary scrolling. The portrait image keeps all five peaks instead of cropping most of the scene away.

Additional 390px route checks: quickstart, products, capabilities, pricing, solutions, work, about, careers, resources, call-center, terms, privacy, acceptable-use, buy-call-center. All rendered a heading, exactly one footer and no horizontal document overflow. Speech, Agent, API and voice-samples pages were inspected separately. The obsolete injected Agent-page subnav was removed from the new page composition and verified absent. The legacy STT URL now explains transcription as a supporting capability and links to the existing transcription workspace.

Interaction observations:

- Hero native-scroll actions work. Pause changes the scene class and computed butterfly animation state to paused; resume works.
- Desktop dropdown and mobile menu open; Escape closes and returns focus to their controls.
- Product tabs and payment-reminder scenario update their associated panels.
- FAQ disclosure opens with the intended live-conversation explanation.
- Audio play, pause, resume and stop work. Mobile next selection and arrow-key selection work. Fifth orb explicitly reports an unconnected live preview.
- Contact required-name validation blocks an empty field. Existing draft field was restored; no external message was sent.
- Sign-in shows an unconnected-service notice and native required-field validation. No account was created.
- Scripted demo returns the expected opening-hours answer; an unrelated question produces the fallback. Result screen reports that no real handoff occurred.
- Final captured browser error log was empty.

Media failure/retry, stale asynchronous playback and pending-play cleanup are covered by the new automated tests. No network-failure simulation, production backend call, microphone permission acceptance, payment, real authentication or cross-browser/device certification was performed. Reduced-motion CSS and lifecycle logic were source-reviewed; OS preference emulation was not part of the browser pass.

## Local asset measurements

All requests returned HTTP 200 with the intended MIME type after restarting the local server.

| Asset | Bytes | One local fetch, including body |
| --- | ---: | ---: |
| Wide hero poster | 197,412 | 51.2 ms |
| Portrait hero poster | 226,682 | 4.1 ms |
| Transparent foreground | 495,822 | 3.9 ms |
| Product landscape | 333,830 | 2.4 ms |
| Redesign CSS | 35,626 | 2.2 ms |
| Voice-orb module | 7,522 | 1.7 ms |

Hero plus foreground transfer is approximately 677 KiB on desktop or 706 KiB on mobile, excluding fonts, other page artwork, styles and scripts. The first request includes connection startup. These are local-server observations, not Lighthouse scores, rendering measurements, mobile-network benchmarks or production Core Web Vitals. Raw results: `work/redesign-audit/local-asset-measurements.json`.

The hero poster loads immediately at high priority. Audio uses `preload=none`. The scene and analyser suspend offscreen/in hidden tabs; their listeners and resources are cleaned up on route change. No large animation or 3D library was added. Existing legacy assets remain in the build, so further bundle pruning is still possible.

## Handoff

Run `npm run dev` from the existing project. Preview is local, not published. See `redesign-audit.md` for capability status, the reference map and recording/permission-model conflicts. Production voice, auth, billing and contact delivery still require approved backend configuration. The hero is layered 2.5D artwork rather than a live terrain renderer.
