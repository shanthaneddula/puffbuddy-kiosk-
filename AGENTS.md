# Agent Instructions — Puffbuddy Kiosk

## Start every session here

Read in order: `README.md`, `AGENTS.md`, `docs/PRODUCT_SPEC.md`,
`docs/ARCHITECTURE.md`, `docs/ROADMAP.md`, `docs/QUALITY_AND_RELEASE.md`,
`docs/DECISIONS.md`. Repository documentation is the project source of truth.
If code and documentation disagree, identify the discrepancy before changing either.

## Project goal

Build the owner's smoke-shop iPad kiosk MVP (working name: Puffbuddy):
a premium, touch-first, landscape-only customer experience on iPad 7
(10.2-inch, MW742LL/A) that helps in-store customers explore the shop's
disposable-vape catalog, compare options, and hand a selection to staff.
Visual direction: the owner's Apple-website reference screenshots in
`docs/IMG_0123.jpg` (chapter strip, lineup cards, card rails,
accordion + product-image split). Inspiration, not a pixel copy.
The owner states the business operates in legal compliance; the 21+ gate
is part of the product design.

## Product scope (owner's spec)

- Disposable vapes only for MVP: Geek Bar, Lost Mary, Foger, Fifty Bar,
  0% zero nicotine, 2% low nicotine, Fifty Bar Nixodine, Hookah DTL
  (Starbuzz, Olit 100K, Olit 60K).
- Layers: 0 idle attract + 21+ gate; 1 no-scroll catalog deck
  (chapter strip, filter pills, 3-card carousel); 2 floating action dock
  (Compare 2-4, Selected for Counter); 3 product detail split-accordion
  with animated image stage, comparison matrix, counter/QR handoff,
  request-item; 4 admin (attract settings + review queue behind an
  email-code sign-in, D-016; stock toggles + product requests in
  Milestone 4).
  Attract images embedded/hardcoded; admin photo-choosing out of scope.
- No customer accounts, login/profiles, or payment/checkout flows.
  The only sign-in is admin, behind the lock icon.
- Catalog data: brand, model, flavor, flavorType, strength/formula,
  puffCount modes, battery/coil specs, sweetness 0-3, coolness/ice 0-3,
  taste profile, product images, `is_active` stock flag; plus
  `unmet_requests` store. Do not fabricate specs, prices, or stock;
  draft ratings must be marked as drafts for owner review.

## Non-negotiable constraints

- Landscape only; portrait shows the rotate-device guard.
- Every customer view fits `100dvh`, `overflow-hidden`, no vertical
  page scrolling; app-style state transitions.
- Large touch targets for arm's-length use; no hover-only actions.
- Lightweight for A10 Fusion: local state, CSS transitions,
  transform/opacity animation, minimal dependencies, sized assets.
- Kiosk routes isolated under `/kiosk`; never interfere with
  business-card routes on the same domain.
- Brand name/title in one config object (`config/brand.ts`).
- 45-second inactivity timer clears session state, returns to Layer 0.
- Respect `prefers-reduced-motion`; semantic elements, accessible
  labels, visible focus states.
- A web manifest requests landscape; it does not guarantee a
  device-level lock (managed-device/Single App Mode for enforcement).
- Never put secrets in client code (no service-role key). Do not bring
  back a client-only PIN: admin access is the email-code sign-in.
- Every table the admin screen writes needs RLS with
  `public.is_kiosk_admin()` and no anon writes. Database changes go in
  `supabase/migrations` with a matching file in `supabase/rollbacks`;
  the owner applies them.

## Change control and Git workflow

- One focused branch per milestone off the agreed base branch
  (e.g. `ui/no-scroll-kiosk-shell`, `feat/product-animated-accordion`,
  `feat/compare-and-qr-handoff`, `feat/admin-stock-toggle`).
- Owner approves scope, merges to `main`, and production promotion.
  Preview deployments per milestone for owner iPad review.
- Keep changes small, focused, reversible. No broad dependency
  upgrades, no `npm audit fix --force`, no new dependency without a
  concrete requirement.

## Required workflow

1. Read all project documentation. 2. Inspect branch and source.
3. State milestone and acceptance criteria. 4. Implement authorized scope.
5. Run typecheck, lint, tests, production build, audit when available.
6. Test responsive/interaction states; call out anything not tested on
   physical iPad. 7. Update docs in the same change.
8. Summarize changed files, checks, limitations, branch, preview link.

## Documentation maintenance

Update ROADMAP on milestone change, ARCHITECTURE on route/data/component
change, DECISIONS for lasting decisions, QUALITY_AND_RELEASE for device
or release requirements. Keep README concise. Never mark a task complete
unless implementation and verification support it.
