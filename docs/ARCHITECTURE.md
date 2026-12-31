# Puffbuddy Kiosk — Architecture

## 1. Technology baseline

Next.js App Router 15.5.29 (pinned), React/React DOM 19.3.1 (pinned),
TypeScript strict, Tailwind CSS, Lucide React icons, npm.
`@supabase/supabase-js` is used for admin sign-in only and loads when
the lock is tapped. Tests: Vitest, Testing Library, PGlite (SQL).
Planned addition when its milestone lands: `qrcode.react` (QR handoff).

## 2. Route boundaries

- `/` redirects to `/kiosk`. `/kiosk`: customer experience.
- Planned: `/kiosk/wishlist` (QR target), `/admin` (shopkeeper).
- `/manifest.webmanifest` from `app/manifest.ts` (standalone, landscape).
- Kiosk routes isolated from business-card routes on the same domain.

## 3. Layered structure

- **Data:** `data/` catalog (typed items: brand, model, flavor,
  flavorType, strength/formula, puffCount modes, battery/coil specs,
  sweetness 1-5, coolness 1-5, taste profile, images, `is_active`)
  + `unmet_requests`. Source catalog derives from the owner's
  inventory catalog; taste ratings start as marked drafts.
- **State/logic:** client filtering, compare selection (2-4), counter
  list, 45s inactivity reset to Layer 0. State local to its feature.
- **UI:** 100dvh no-scroll views (Layers 0-3), floating dock, overlays.
- `components/kiosk/FilterPanel.tsx`: draws the filter panel; the filters
  themselves stay in `KioskExperience.tsx`.
- `config/brand.ts`: brand name/title, age minimum, idle timeout,
  kiosk path — single rename point.
- `config/attract.ts` + `config/attract-images.ts`: attract carousel
  settings type/defaults (rest 5.2s, glide 2.4s, float 5px/6s,
  highlight 70%) and the five brand images embedded as transparent
  WebP data URIs (Geek Bar, Lost Mary, Foger, Fifty Bar, Olit
  Hookalit 60K). Embedded, not hotlinked: retailer hotlink
  protection broke external loading; no admin photo picker (out of
  scope). Image load failure falls back to a labelled illustration.
- `components/kiosk/`: kiosk components, incl.
  `AttractCarousel.tsx` (cover-flow slots, wrap item fades in at the
  far edge) and `AttractAdmin.tsx` (settings in four groups, D-023, with
  live preview). `app/globals.css`: viewport lock, safe-area,
  orientation presentation.

### Language and voice (D-017, D-018)
- `lib/i18n.ts` customer text, keyed by the English string. New customer
  text goes through `t()`; runtime values through `td()`.
- `lib/flavor-es.ts` Spanish helper line and Spanish query words. The same
  line is added to each group as `searchPhrases`, so what a customer reads
  is also what they can search.
- `lib/use-voice-search.ts` Safari speech session (8 s no-answer limit,
  finishes after a pause). `lib/voice-match.ts` turns heard text into a
  search; add new brand sound-alikes to `SOUNDS` there.

### Local ads (D-019)
- `config/local-ads.ts` ad shape, layouts, date rules, samples;
  `components/kiosk/LocalAds.tsx` welcome ad, tile and offer window.
- `lib/local-ads-data.ts` reads running ads and adds up views;
  `lib/local-ads-admin.ts` + `components/kiosk/AdsAdmin.tsx` admin page;
  `app/kiosk/go/[id]` counted QR link. Real ads replace the samples. If the
  table is missing or offline, the kiosk keeps its last list or shows none.
- `next.config.ts` sets `NEXT_PUBLIC_SAMPLE_ADS` on Vercel previews and
  local dev only. Sample and template media lives in `public/ads/`; saving an ad
  copies its picture to storage, so later template edits never change it. Uploads go to
  Supabase Storage: pictures shrink to 1600 px, video up to 20 s and 15 MB.

## 4. Orientation and viewport

Landscape only; portrait CSS hides kiosk, shows rotate-device screen.
Manifest requests `orientation: "landscape"`; guaranteed hardware
lock needs managed-device/MDM or Single App Mode. `100dvh` with
fallback, safe-area insets, locked page overflow, no hover-only
interactions, reduced-motion respected.

## 5. Performance (A10 Fusion)

Small component trees, local state, CSS transform/opacity transitions,
minimal dependencies, sized images, ambient media kept light
(low-bitrate muted loop or stills), sparing backdrop blur, no polling
or unnecessary timers; timer/listener cleanup.

## 6. Persistence and security boundaries

Attract settings persist on-device in localStorage
(`puffbuddy.attractSettings.v1`, parse-guarded and clamped; idle
reset paused while admin is open). MVP admin stock toggles +
requests will likewise persist on-device unless owner chooses sync
(e.g. existing Supabase base) in a later phase — state the choice
in DECISIONS when made. No secrets in client code. No customer
accounts or checkout.

Admin sign-in (D-016): `AdminSignIn.tsx` (email, then code) uses
`lib/admin-auth.ts` (send, verify, `is_kiosk_admin()` check, session in
memory); `lib/use-admin-idle.ts` ends it after 5 idle minutes and
`KioskExperience` ends it on any screen other than admin. The database is the
real gate. The one table the admin screen writes is `admin_reviews`,
where inserts need `is_kiosk_admin()`. Attract/explore settings and
bulk prices are localStorage only. Catalog reads, the review queue's
included, still use the anon key. SQL lives in `supabase/migrations`,
undo scripts in `supabase/rollbacks`; setup steps are in the README.

## Admin display toggles
Admin settings: showPrice, showStock, showShelfSlot (all default false). Customer views render those fields only when enabled. Data layer carries price/in_stock/shelf_slot regardless.
