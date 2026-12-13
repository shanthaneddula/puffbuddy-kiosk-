# Puffbuddy Kiosk

An iPad-first, touch-friendly in-store discovery kiosk built with Next.js, React, TypeScript, and Tailwind CSS.

## Target hardware

Primary target: **Apple iPad (7th generation), model MW742LL/A**.

- 10.2-inch Retina display
- 2160 × 1620 native resolution (4:3)
- Landscape is the primary operating orientation
- The interface uses the available browser viewport rather than assuming the panel's native pixel dimensions.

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
- GitHub Actions on `ui/no-scroll-kiosk-shell` runs dependency audit, typecheck, lint, and production build.

## Current milestone: kiosk shell

Implemented on `ui/no-scroll-kiosk-shell`:

- Next.js App Router + TypeScript foundation
- Isolated `/kiosk` route
- Full-viewport kiosk shell with hidden page overflow and safe-area padding
- Responsive 4:3 landscape-first idle screen
- Touch-friendly age-attestation flow
- Configurable brand name, minimum age, and idle-reset duration
- Reduced-motion support and keyboard focus styling

The age prompt is a **prototype self-attestation only**. It does not verify identity, inspect an ID, or establish legal compliance. A production deployment must use a legally appropriate age-verification process for its jurisdiction and business.

## Product principles

- Customer-facing kiosk screens stay within the viewport; avoid vertical page scrolling.
- Optimize first for the 10.2-inch iPad 7 in landscape, while retaining a usable portrait fallback.
- Keep the kiosk experience isolated under `/kiosk`; do not mix it with unrelated business-card routes.
- Keep brand-wide settings in `config/brand.ts`.
- Keep interactions touch-first, obvious, and recoverable after inactivity.
- Do not add customer accounts or payment checkout to this MVP.

## Planned milestones

1. Catalog data model, category navigation, search, and product cards.
2. Product details with compact, accessible disclosure panels.
3. Product comparison and counter-selection handoff.
4. Shopkeeper stock controls and customer request inbox.

## Performance notes

The target device uses an older A10 Fusion platform. Keep client-side state local and lightweight, avoid unnecessary animation loops, prefer appropriately sized product images, and test on the physical iPad before release.
