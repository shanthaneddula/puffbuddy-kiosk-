# Puffbuddy Kiosk — Product Specification

## 1. Product summary

Owner's smoke-shop iPad kiosk MVP (working name: Puffbuddy). A
landscape-only, no-scroll, touch-first in-store experience that helps
customers explore the shop's disposable-vape catalog, compare options,
and hand a selection to staff. UI/UX and operability first: visual
craft, touch ergonomics at arm's length, effortless operation.
The owner states the business operates in legal compliance; the 21+
gate is part of the design.

## 2. Device and operating context

- iPad 7th generation (MW742LL/A), 10.2-inch 4:3 Retina, landscape only.
- Portrait: full-screen rotate-device instruction; kiosk not rendered.
- Touch-first, arm's length, retail environment. Layout responds to
  viewport, never hard-coded native pixels.

## 3. Scope

Disposable vapes only (MVP): Geek Bar, Lost Mary, Foger, Fifty Bar,
0% Zero Nicotine, 2% Low Nicotine, Fifty Bar Nixodine, Hookah DTL
(Starbuzz, Olit 100K, Olit 60K). No user accounts, login/profiles,
payment/checkout.

## 4. Layered architecture

- **Data layer:** catalog items (brand, model, flavor, flavorType,
  strength/formula, puffCount modes, battery/coil specs, sweetness
  1-5, coolness/ice 1-5, taste profile, product images, `is_active`
  stock flag) + `unmet_requests` store. Never fabricate specs, prices,
  or stock; draft taste ratings are marked drafts for owner review.
- **State/logic layer:** instant client-side filtering, 2-4 item
  comparison selection, counter selection list, 45-second inactivity
  timer clearing session state back to Layer 0.
- **UI view layer:** 100dvh no-scroll views, app-style transitions.

### Layer 0 — Idle attract + 21+ gate (implemented, merged 2026-12-14)
Circular cover-flow carousel of the five brand lineups — Geek Bar,
Lost Mary, Foger, Fifty Bar, Hookah DTL (Olit Hookalit 60K; not
HOPO) — with uniform-height embedded transparent product images
(hardcoded in `config/attract-images.ts`; retailer hotlinks rejected
after hotlink blocking broke the Olit image), ground shadows, gentle
staggered float, and a brand-color halo on the centered item;
neighbors/edges scale down and dim. Defaults (owner-approved
2026-12-14): center rest 5.2s, glide 2.4s, full circle 26s, float
5px over 6s, highlight strength 70%. Floating frosted-glass
"21+ Tap to Explore" pill, discreet lock icon top-right opening
admin attract settings. Tap pill opens/confirms the 21+ gate.
iPad 7 fixed landscape, 100dvh, zero scroll.

### Layer 1 — Catalog deck (100dvh)
Top chapter strip (Apple iPad/Watch style): All, Geek Bar, Lost Mary,
Foger, Fifty Bar, 0% / 2%, Nixodine, Hookah DTL; persistent Start
Over, search trigger, Request Item. Filter pills: Strength/Formula
(All, 5%, 2%, 0%, Nixodine, Hookah DTL) and Flavor Vibe (All, Fruity,
Mint & Ice, Sweet/Candy, Dessert/Bakery, Sour). 3-card horizontal
carousel (arrows, swipe, dots): product visual, brand & model, flavor,
puff count, Sweetness 1-5 and Coolness/Ice 1-5 meters, taste note,
+ Compare, View details.

### Layer 2 — Floating action dock
Sticky bottom dock: Compare (2-4) active at 2-4 selected;
Selected for Counter (N).

### Layer 3 — Detail stage and overlays (100dvh)
Split product detail: left 3-4 single-open accordion tiles
(1 Taste Profile & meters; 2 Puffs, Modes & Hardware;
3 Strength/Formula & Nixodine vs traditional nicotine, for Nixodine;
4 Store Availability & Similar Picks — out-of-stock badge + 3 similar
in-stock flavors). Right: animated image stage cross-fading/scaling
per tile. Select for Counter, Back.
Comparison matrix overlay: 2-4 columns (visual/model, taste note,
sweetness, coolness, puffs, strength/formula, Pick This One).
Counter handoff / QR overlay: high-contrast "Show to Staff", client
QR (`qrcode.react`) encoding selected item IDs into a mobile wishlist
URL under the kiosk route space; Request a Product modal.

### Layer 4 — Admin
Implemented now (2026-12-14): lock-tap attract-screen settings —
mode switch (Circle carousel / Flat row highlight / Still row),
direction, and sliders for center rest time, glide time, float
height, float speed, highlight strength, and full-circle time —
persisted on-device in localStorage
(`puffbuddy.attractSettings.v1`), live preview, reset to defaults.
Admin photo-choosing is explicitly out of scope; attract images are
hardcoded/embedded. PIN is deferred by owner decision (convenient
for owner testing; add before customer-facing use). Still planned
(Milestone 4): PIN-protected shopkeeper view with 1-tap In Stock /
Out of Stock toggles (`is_active`) grouped Brand -> Model and the
submitted product requests list. Client PIN is a convenience gate,
not secure authentication.

## 5. Guardrails

- Brand/title in one config object; kiosk routes isolated under
  `/kiosk`, never interfering with business-card routes.
- One focused branch per milestone; owner approves scope, merges,
  production promotion. Preview deploy per milestone.
- Lightweight for A10 Fusion; reduced-motion respected.
- Manifest requests landscape; device-level lock needs managed-device
  or Single App Mode configuration.

## 6. Acceptance criteria (per milestone)

Fits 100dvh landscape with no vertical scroll; portrait shows only
rotate guard; touch targets arm's-length usable; 45s reset verified;
typecheck/lint/build pass; owner iPad review of preview.

## Product details table (Reddy, 2026-12-13)

Source: Reddy's Google AI Mode session 2026-12-13 (share.google/aimode/0CuidnYGDEavX9rCS), adopted as the product-details reference. UI benchmark remains the Apple website (chapter strip, lineup cards, split accordion + image stage) per docs/IMG_0123.jpg.

Fields per SKU: brand, series, flavor_name, format (one_piece/pod_kit/pod_refill/hookah_head), draw_style (MTL/DTL/MTL-DTL), nicotine_pct + nicotine_mg_ml (pct x10), liquid_ml, battery_mah, coil_ohm, max_puffs, flavor_family (Fruit, Candy/Sour, Mint/Menthol, Slush/Beverage, Dessert/Cereal/Cream, Tobacco, Shisha/Herbal, Clear), secondary_note, cooling_level 0-3, cooling_type (none/ws23/mint_menthol/mixed), sweetness_level 0-3, sourness_level 0-3, profile_source (official_brand/review_consensus/name_rule/staff_override), in_stock, shelf_slot, price (future), is_active, images.

Meters are 0-3 (supersedes earlier 1-5). Populate profiles: official brand guides first, keyword rules on flavour names second, manual overrides for slang/shisha names, profile_source flag on every row; drafts never presented as official.

Tabs derive from data: DTL Hookah (draw DTL or MTL/DTL), 0%, 2%, 5%. Hookah strengths: Olit 0.35%, Starbuzz 0.6%.

Detail view: three panels - Flavor & Cooling / Nicotine & Tank / Shelf & Notice - fixed no-scroll frame.

Price and in-stock display are FUTURE: fields exist, admin show/hide toggles control customer visibility (default hidden). Shelf slot rides the same toggle family.

Specs from AI/retailer sources must be verified against manufacturer/wholesaler data before display; known inconsistencies (Olit Hookalit 40K battery, Mega puff count) flagged, never shown unverified.
