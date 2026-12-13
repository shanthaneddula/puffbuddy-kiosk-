# Puffbuddy Kiosk

The owner's smoke-shop iPad kiosk MVP: a touch-first, landscape-only
in-store experience (Next.js + React + TypeScript + Tailwind CSS) that
helps customers explore the disposable-vape catalog, compare 2-4
options, and hand a selection to staff at the counter.

## Target hardware

Apple iPad 7th generation (MW742LL/A), 10.2-inch 4:3 Retina,
landscape only. Portrait shows a rotate-device screen. Layout responds
to the browser viewport; every customer view fits `100dvh` with no
vertical page scrolling.

## Visual reference

`docs/IMG_0123.jpg` — owner's Apple-website screenshots: chapter strip
with thumbnails, "Explore the lineup" cards, card rails with arrows,
accordion-left / product-image-right split. Design inspiration for
restrained typography, neutral surfaces, rounded cards, horizontal
rails — not a pixel-for-pixel copy.

## Experience layers

0. Idle attract screen + 21+ gate (frosted "21+ Tap to Explore" pill,
   discreet admin lock).
1. Catalog deck: brand/category chapter strip, strength + flavor-vibe
   filter pills, 3-card carousel (arrows, swipe, dots), search,
   Request Item, Start Over.
2. Floating dock: Compare (2-4), Selected for Counter (N).
3. Product detail split-accordion + animated image stage; comparison
   matrix; counter handoff / QR wishlist; request-a-product.
4. `/admin`: PIN shopkeeper stock toggles (In/Out of stock) by
   Brand -> Model, plus submitted product requests.

Scope: disposable vapes only (Geek Bar, Lost Mary, Foger, Fifty Bar,
0%/2%, Nixodine, Hookah DTL). No accounts, profiles, or checkout.
45-second inactivity reset returns to Layer 0.

## Run locally

Node.js 20.9+ and npm.

```bash
npm ci
npm run dev
```

Open http://localhost:3000 (root redirects to `/kiosk`).
Checks: `npm run typecheck`, `npm run lint`, `npm run build`.

## Deployment

Vercel project `puffbuddy-kiosk-new`, linked to this repository
(`shanthaneddula/puffbuddy-kiosk-`). Production:
https://puffbuddy-kiosk-new.vercel.app — owner-approved 2026-12-13.
Milestone branches get preview deployments for owner iPad review;
merges to `main` and production promotion need owner approval.

## Current implementation

Kiosk shell only: isolated `/kiosk` route, full-viewport 100dvh shell
with safe-area padding, portrait rotate guard, PWA manifest requesting
landscape, prototype 21+ attestation flow, centralized brand config,
45-second idle-reset foundation, reduced-motion + focus styling.
Catalog deck and later layers are the roadmap milestones.

## Performance

A10 Fusion target: local lightweight state, CSS transitions,
appropriately sized assets, no unnecessary animation loops; test on
the physical iPad before release.
