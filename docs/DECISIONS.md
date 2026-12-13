# Puffbuddy Kiosk — Decision Log

- **D-001 Hardware:** iPad 7 (MW742LL/A), landscape only. Accepted.
- **D-002 Viewport:** customer views fit 100dvh, no vertical scroll,
  safe-area support. Accepted.
- **D-003 Routes:** kiosk isolated under `/kiosk`; root redirects
  there; never interfere with business-card routes. Accepted.
- **D-004 No e-commerce:** no accounts, profiles, payment checkout.
  Accepted (owner spec).
- **D-005 Brand config:** name/title, idle timeout, kiosk path in
  `config/brand.ts`. Accepted.
- **D-006 Idle reset:** 45 seconds, clears session to Layer 0. Accepted.
- **D-007 Product scope (owner, 2026-12-13):** disposable-vape catalog
  kiosk — chapter strip, filters, 3-card carousel, compare 2-4,
  counter selection, QR handoff, request-item, admin stock toggles.
  Supersedes earlier shell-only/neutral-informational boundary
  written during initial scaffolding. Owner states the business
  operates in legal compliance; 21+ gate is part of the design.
- **D-008 Deployment (owner, 2026-12-13):** repo
  `shanthaneddula/puffbuddy-kiosk-` linked to existing Vercel project
  `puffbuddy-kiosk-new`; landscape-shell build kept as production at
  https://puffbuddy-kiosk-new.vercel.app. Milestone previews for
  owner review; merges/promotion on owner approval.
- **D-009 Dependencies:** deliberate pinned versions, reproducible
  `npm ci`, no blind force upgrades. Accepted.
- **D-010 Performance:** lightweight for A10 Fusion — local state,
  CSS transitions, minimal dependencies. Accepted.
- **D-011 Landscape lock:** manifest requests landscape; guaranteed
  lock needs managed-device/Single App Mode. Accepted.

## Open decisions (owner)
- Taste ratings: approve/correct draft sweetness/coolness + flavorType.
- Detail-stage imagery: 1 photo with treatments vs sourcing 3 angles.
- Admin persistence: on-device only vs sync (Supabase) phase.
- Attract screen media: ambient video loop vs calm motion canvas.
- Final brand/title (config rename point ready).

## D-009 Product details schema (2026-12-13)
Adopt Google AI Mode session schema (see PRODUCT_SPEC). Meters 0-3 + sourness, superseding 1-5. Price/stock fields exist with admin show/hide toggles, default hidden (future display). Apple website remains UI benchmark. TYN chapter pending Reddy confirmation.
