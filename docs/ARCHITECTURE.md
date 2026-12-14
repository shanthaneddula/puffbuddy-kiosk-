# Puffbuddy Kiosk — Architecture

## 1. Technology baseline

Next.js App Router 15.5.29 (pinned), React/React DOM 19.3.1 (pinned),
TypeScript strict, Tailwind CSS, Lucide React icons, npm.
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
  far edge) and `AttractAdmin.tsx` (lock-tap settings panel with
  live preview). `app/globals.css`: viewport lock, safe-area,
  orientation presentation.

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
in DECISIONS when made. Admin currently opens on lock tap without a
PIN (owner decision 2026-12-14, for testing convenience); PIN gate
is Milestone 4, before customer-facing use. Client PIN is a
convenience gate, not secure authentication. No secrets in client
code. No accounts or checkout.

## Admin display toggles
Admin settings: showPrice, showStock, showShelfSlot (all default false). Customer views render those fields only when enabled. Data layer carries price/in_stock/shelf_slot regardless.
