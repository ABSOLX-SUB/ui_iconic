# React component islands

The main application uses JavaScript modules and CSS in `assets/platform-ui` and `assets/editorial`. The account testimonial panel now mounts a React island; other pages keep their existing renderer.

Reusable React primitives live in `components/ui`, with the requested marquee at `components/ui/3d-testimonails.tsx` (the supplied filename is preserved). This folder gives shadcn components a predictable home and keeps generated primitives separate from page-specific code. `components.json` configures these paths. `@/*` resolves to the project root through `tsconfig.json`.

- Page component: `components/account-testimonials.tsx`
- Tailwind 4 input and scoped panel styles: `components/styles/ui.css`
- Class helper: `lib/utils.ts`
- Existing page adapter and sample content: `assets/platform-ui/auth-testimonials.js`
- Generated browser assets: `assets/vendor/account-testimonials.js` and `.css`

## Setup and development

Run `npm install` to restore the installed React, TypeScript, Tailwind 4, Radix Avatar, clsx and tailwind-merge dependencies. No framework migration or separate shadcn initialization is needed; the manual project configuration and supplied Card/Avatar primitives are already installed.

Run `npm run build:components` after changing TSX or the component stylesheet, then refresh the local page. `npm run build` also rebuilds these assets before copying the site to `dist`. Run `npm run check` for JavaScript syntax and strict TypeScript checks, or `npm run check:components` for TypeScript alone.

Tailwind's global preflight reset is intentionally omitted to preserve the existing site. Only component source files are scanned. Additional shadcn components can be added to this configured project with `npx shadcn@latest add <component>`; review their theme requirements before using them.

The shared testimonials remain design placeholders. Replace them with approved customer quotes before publication. No unrelated stock avatars or performance claims from the supplied demo are used.

The account panel uses two horizontal rows based on the latest visual reference, with pure-white cards without side fades. The marquee uses three copies for seamless loops, alternating directions, hover/focus pause, offscreen/hidden-page pause, and a stacked scrollable reduced-motion layout. Cloned cards are inert and hidden from assistive technology. The React root is unmounted when the account route changes. The original reusable marquee remains in `3d-testimonails.tsx`; the account layout no longer applies a 3D tilt.

References: [Tailwind CLI](https://tailwindcss.com/docs/installation/tailwind-cli), [shadcn manual installation](https://ui.shadcn.com/docs/installation/manual).

## Saved activity orb

`components/activity-orb.tsx` mounts the saved `components/ui/ai-orb.tsx` as a small React island. `assets/editorial/activity-orb.js` lazy-loads it for the native site and exposes update/destroy lifecycle methods. The production build bundles it separately. Voice chat maps actual recognition and speech events to listening/streaming states; the booking illustration remains idle.
