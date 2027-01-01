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
- Admin settings persistence: on-device only vs sync (Supabase) phase.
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

- **D-015 Screen transitions + Apple-style tiles (owner,
  2026-12-14):** agreed on the saved design board first
  (`design-board-screen-transitions.html`), then built to Preview
  and owner-approved for merge to `main`. Slower/softer motion:
  screen enter 0.9s, background melt white -> Apple gray
  `#f5f5f7` over 1s. Age-gate tile is white, 400px wide, radius
  28, owner-approved soft shadow
  `0 4px 24px rgba(0,0,0,.08), 0 1px 3px rgba(0,0,0,.04)`;
  Yes uses the same frosted pill as screen 1, No is an outline
  pill. Deck cards are white tiles on gray with gray circle
  arrows. Uniform type sizes and spacing gaps across screens.

- **D-016 Admin email-code sign-in (owner, 2026-12-30):** the lock icon
  opens a Supabase email + one-time 6-digit code sign-in. Replaces the
  on-device PIN and its on/off setting, and supersedes the PIN parts of
  D-013. Only active emails in `admin_users` get in, and the database
  enforces it: `is_kiosk_admin()` is required to add `admin_reviews`
  rows; `admin_users` and `import_batches` are closed to anon. One
  neutral message covers wrong codes and unapproved emails. The session
  is in memory only and ends after 5 idle minutes in admin, on reload,
  and immediately when the kiosk leaves admin for any other screen
  (Explore included), so the lock always asks for email + code.

- **D-017 English/Spanish customer screens (owner, 2026-12-30):** an
  EN | ES switch sits beside the lock on welcome, age and explore, and
  every session reset returns to English. Admin stays English. Tiles keep
  the English flavor name because that is what the box says; Spanish mode
  adds a helper line built only from known words (`lib/flavor-es.ts`), so
  invented names get none. The nicotine warning always shows in English,
  with Spanish added. Spanish copy is a draft until a native speaker
  reviews it.
- **D-018 Voice search uses Safari speech (owner, 2026-12-30):** free, no
  account or key, verified on the kiosk iPad 7 in Safari with a test page.
  It needs iPad Dictation on and internet, and Apple may process the audio.
  Spoken text goes into the normal search; sound-alikes ("gig bar") are
  mapped to real brands and the screen says what was heard. If speech is
  blocked the mic hides until the next session and typing still works.
  Groq Whisper is the fallback if Safari speech stops working.

- **D-019 Local business ads (owner, 2026-12-30):** ads are for local
  businesses only, never vape products; free for a limited time at first.
  A rotating picture or muted video sits on top of the welcome screen, and
  one picture tile labeled "Local favorite" holds the bottom-right cell of
  each results page. Tapping it opens the offer and QR in place. Every ad
  has start and end dates and drops out by itself. Made-up sample ads show
  on previews only, never in production. Managed in admin,
  see D-021.
- **D-020 Welcome and age pages have one job each (owner, 2026-12-30):**
  welcome = local ad, products, "Tap to start"; age page = the 21+
  question and ID reminder. Both keep the nicotine warning. With no active
  ad the welcome screen uses the larger headline and carousel.

- **D-021 Admin Local ads page (owner, 2026-12-30):** ads live in Supabase
  (`local_ads`, `local_ad_daily`, `local-ads` bucket); only allowlisted
  admins write. Each ad picks one of three layouts (side panel, full
  picture, framed), the side for its words and one of seven dark colors.
  Live QR codes open `/kiosk/go/<id>`, which counts the scan and forwards
  to the business. Counts hold no customer data, run on the live kiosk
  only, and are a guide, not a billing record: the counting function is
  callable with the public key. New dependency: `qrcode-generator` (MIT,
  no dependencies), because codes are made from each ad's link.

- **D-022 Ad templates (owner, 2026-12-30):** New ad opens a picker with
  four ready-made neighbor ads (from flyers and cards the owner
  photographed) and eight reusable templates, `config/ad-templates.ts`.
  Any saved ad can also be copied. Template offers are examples and must be
  replaced before saving. Pictures are original art; logos come from the
  business. No personal names, emails or phone numbers go in this file.
- **D-023 Filter window, search and Settings (owner, 2026-12-31):** filters
  open in a small, slightly see-through panel; the Filters
  button and page arrows share the bottom-right corner on every browse
  screen, near the right thumb, and a sideways swipe changes page. The
  kiosk stays visible around it and is never darkened. One group at a time,
  always two rows, so every button fits. The filter icon, a tap outside or
  Escape closes it and keeps the choices. Options show no counts and never move; one with no
  match is greyed out. Going back undoes only what was tapped: clearing the
  search keeps every filter, "Clear filters" keeps the search, "Clear all"
  clears both. Home returns when nothing is left. Filters in use stay visible
  above the results. Spanish flavor chips find the same products as English.
  Settings are grouped: Browsing, Kiosk, Prices, then Welcome animation. The
  45-second idle choice now works (it was ignored); unset still means 90.
- **D-024 Say things once (owner, 2026-12-31):** no "All {brand}" chip; tap a
  chosen series again to leave it. "Clear all" needs two filters. With a brand
  picked, tiles show the series only. A strength missing from the catalog reads
  "Nicotine: ask staff". Tiles are checked from 680px high (Safari, two tabs)
  in both languages; the photo shrinks before the Add button is ever cut.

## D-009 Product details schema (2026-12-13)
Adopt Google AI Mode session schema (see PRODUCT_SPEC). Meters 0-3 + sourness, superseding 1-5. Price/stock fields exist with admin show/hide toggles, default hidden (future display). Apple website remains UI benchmark. TYN chapter pending Reddy confirmation.
