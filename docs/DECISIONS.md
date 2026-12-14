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
- Final brand/title (config rename point ready).

- **D-013 Attract carousel + admin settings (owner, 2026-12-14):**
  Layer 0 is a circular cover-flow carousel (five brands, uniform
  embedded transparent images, ground shadows, float, center halo;
  defaults rest 5.2s / glide 2.4s / full circle 26s / float 5px
  over 6s / highlight 70%). Owner approved the preview and directed
  merge to `main`/production 2026-12-14. Admin attract settings
  (Circle/Flat/Still, direction, six sliders) persist on-device;
  PIN deferred by owner for testing convenience, required before
  customer-facing admin (Milestone 4).
- **D-014 Embedded brand images; no photo picker (owner,
  2026-12-14):** attract images are hardcoded and embedded as
  transparent WebP data URIs (`config/attract-images.ts`) after
  retailer hotlink protection broke external loading (Olit).
  Hookah DTL image is Olit Hookalit 60K (not HOPO). Choosing photos
  in admin is explicitly out of current scope.

## D-009 Product details schema (2026-12-13)
Adopt Google AI Mode session schema (see PRODUCT_SPEC). Meters 0-3 + sourness, superseding 1-5. Price/stock fields exist with admin show/hide toggles, default hidden (future display). Apple website remains UI benchmark. TYN chapter pending Reddy confirmation.
