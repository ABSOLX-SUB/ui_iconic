# AI ORB — saved animation reference

Saved at the user's request on 2026-12-08 for reuse where an agent activity indicator is needed.

- Original supplied component: [ai-orb.tsx](./ai-orb.tsx)
- State gallery and scripted demo: [demo.tsx](./demo.tsx)
- Complete original attachment: [original-request.txt](./original-request.txt)

## Status

Integrated in the live website through `components/ui/ai-orb.tsx`, `components/activity-orb.tsx` and the lazy native-module adapter `assets/editorial/activity-orb.js`. The build produces `assets/vendor/activity-orb.js`. The original supplied source and demo remain here unchanged.

## Intended use

Use this as the preferred reference when a future chat, voice agent, or tool workflow needs an animated activity orb. Connect each state to the actual activity; do not imply a microphone is listening when it is inactive. Do not replace existing artwork without a relevant design request.

States: idle, listening, thinking, reasoning, tool-call, tool-result, streaming, waiting-approval, error, done.
Sizes: 20, 32 and 64 pixels. Supports theme colors, accessible labels, decorative mode, reduced motion and resting-state settling.

## Integration notes

For a React surface, place the component at components/ui/ai-orb.tsx and connect its state prop or orbStateFor helper. Dependencies from the supplied source: react, react-dom, motion, thinking-orbs, clsx, tailwind-merge, TypeScript and Tailwind. The gallery additionally imports lucide-react. Verify compatible package versions when integrating.

For the current plain JavaScript site, adapt the renderer and lifecycle deliberately before use. Retain all state labels, reduced-motion behavior, cleanup and the 5-second resting-state settle behavior. Inspect the thinking-orbs package's supported API and license at integration time. No independent license was supplied for this pasted wrapper.

## Current placements

The voice-chat launcher and panel use the saved orb. Listening and speaking follow the actual browser recognition and speech events; guided replies settle to done. The illustrative booking journey uses the idle state. Roots are unmounted on route cleanup, and reduced motion and resting-state settling are preserved.
