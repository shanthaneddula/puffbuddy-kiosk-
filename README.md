# Puffbuddy Kiosk

An iPad-first, touch-friendly in-store kiosk shell built with Next.js, React, TypeScript, and Tailwind CSS.

## Target hardware

Primary target: **Apple iPad (7th generation), model MW742LL/A**.

- 10.2-inch Retina display, 4:3 aspect ratio.
- Landscape-only kiosk experience.
- The interface responds to the available browser viewport, not hard-coded native pixels.
- Portrait view is blocked with a clear rotate-device screen.

## Visual reference

`docs/IMG_0123.jpg` contains the supplied Apple website screenshots. Use them as visual guidance for restrained typography, white/neutral surfaces, rounded editorial cards, horizontal product rails, compact navigation, and disclosure layouts. Treat this as design inspiration, not a pixel-for-pixel copy.

## Run locally

Requirements: Node.js 20.9+ and npm.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The root route redirects to `/kiosk`.

Production checks:

```bash
npm run typecheck
npm run lint
npm run build
npm start
```

## Dependency baseline

- Next.js 15.5.29 and React/React DOM 19.3.1 are pinned.
- PostCSS 8.5.23 is pinned and overridden across the dependency tree.
- `package-lock.json` is committed; use `npm ci` for reproducible installs.
- GitHub Actions on the feature branch runs dependency audit, typecheck, lint, and production build.

## Current implementation

- Isolated `/kiosk` route.
- Full-viewport shell with hidden page overflow and safe-area padding.
- Landscape-only presentation with a portrait rotate-device guard.
- PWA manifest requests landscape orientation when the browser/installed web-app environment honors it.
- Touch-friendly prototype age-attestation flow.
- Configurable brand name and 45-second idle-reset duration.
- Reduced-motion support and keyboard focus styling.

The browser manifest is a request, not a guaranteed device-level orientation lock. For a managed retail iPad, configure orientation restrictions through the kiosk/MDM or Single App Mode setup. The age prompt remains self-attestation only and is not production age verification.

## Product and safety boundary

This repository currently contains only the kiosk shell. It does not contain a product catalog, product recommendations, purchase flow, or checkout. Do not add promotional nicotine content or product-selection/purchase handoff functionality.

## Performance notes

The target device uses an older A10 Fusion platform. Keep client-side state local and lightweight, avoid unnecessary animation loops, prefer appropriately sized assets, and test on the physical iPad before release.
