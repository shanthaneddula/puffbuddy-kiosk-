# Screen 3 / Design Board State — 2026-12-16

Owner-approved board state (Reddy, 2026-12-16: "Look perfect so far"), committed to a
branch for preservation. This is design-board state, **not yet kiosk code**.
Production (`main`) is unchanged by this branch.

## Git state at time of writing (verified live 2026-12-16)

- Repo: `shanthaneddula/puffbuddy-kiosk-`
- `main` HEAD: `5e4239c` — Merge PR #2, screen-transition polish (2026-12-14).
  Vercel production (`puffbuddy-kiosk-new.vercel.app`) tracks `main`.
- `ui/no-scroll-kiosk-shell` HEAD: `fdc04bd` — fully merged into `main` via PR #1/#2,
  0 commits ahead of `main`. Kept, not deleted.
- This branch (`docs/screen3-board-state-schema`) is docs-only off `main`:
  this file + `docs/PRODUCT_SCHEMA.md`. No app code changes, no production deploy
  change (branch deploys are Vercel Preview only).

## What is in `main` (production) today

- Layer 0 attract: circular cover-flow carousel, uniform real brand images, ground
  shadows, float, center hero + halo. Defaults: rest 5.2s, glide 2.4s, full circle
  26s, float 5px/6s, highlight 70%. Lock-tap admin: Circle/Flat/Still + sliders,
  saved on-device. PIN deferred by owner decision.
- Screen 1→2 polish: white → Apple-gray (#f5f5f7) melt, 400px white age tile with
  soft shadow, frosted Yes pill matching screen 1, outline No, deck white cards with
  gray circle arrows, 0.9s screen / 1s background transitions.
- M1 deck (Layers 0–2): chapter strip, filters, search, 3-card deck, dock, unified
  pills, 21+ gate, PWA standalone manifest (landscape, start `/kiosk`).

## Board-only state (approved look, NOT in kiosk code yet)

Design board Space `puffbuddy-design-board`: true 1024×768 iPad stage above,
running book below. Screens 1 Attract · 2 Age gate · 3 Explore · 4 Product.

### Screen 3 Explore (current direction, supersedes 2026-12-14 mock)
- Fixed base layer: logo + lock, plain background. Lock opens Settings/admin panel
  (attract controls, Explore rows, show-price toggle, idle reset Off/45s/90s,
  "Lock kiosk & end session" back to Attract). PIN gate stays for the real build.
- Top half: "What flavor are you in the mood for?" + search bar.
- Bottom half: 5 animated cards, switchable Mood (Extra Icy / Fruity /
  Sweet & Dessert / Light 0%/2% / Hookah DTL) ⇄ Brand (Geek Bar / Lost Mary /
  Foger / Fifty Bar / Olit).
- Search tap: bar animates up into the header between logo and lock, question
  melts away, tiles appear live per letter at fixed Explore size (181×304, never
  tall-stretched), choosable rows (1/2/3 rows, 3–6 per row) via Settings.
- Search bar final form (2026-12-16): magnifier + text + overflow count pill
  ("10 of 16", only on overflow) + **one X icon button** (clears text + filters
  and exits to Explore; the old X + "Cancel" word redundancy is consolidated) +
  **Filters as a pure icon button** (sliders glyph only, no word, blue dot when a
  filter is active). Tap empty space hides the keyboard.
- Search behavior: aliases (razz→raspberry, 50mg→5%, shisha→hookah, no nic→0%),
  forgiving spelling, ranking exact → starts-with → whole word → brand/series →
  tags, one tile per flavor with Brand · Series sublabel, honest count.
  Real-catalog stress test: "berry" 187/699, "ice" 83, "strawberry" 89.
- Strength filters show verified strengths only: 5% · 2% · 0% · Nixodine ·
  Nicotine-free · Hookah. No 4/3/1% (owner correction 2026-12-16).
- Rows/Per-row dock was removed from the customer search screen (duplicated
  Settings + the count label); layout remains choosable in Settings. Owner may
  restore the dock for design exploration.
- Leftover-code check 2026-12-16: clean — no unused code, nothing stray rendering
  on the main Explore screen.

### Screen 4 Product (board only, awaiting owner verdict for build)
- Apple-style split window: photo large right, information-tile accordion left
  (one open at a time), Select for Counter, Select to Compare persists across
  close/next product, search preserved. Specs/ratings labeled draft placeholders.

### Product schema
- `docs/PRODUCT_SCHEMA.md` (this branch): final v1 reference — 7 tables + search
  view, empty fill-in template, filled Geek Bar Pulse Berry Bliss example.
  Flavor = customer tile, variant = strength stocked. Verified strengths only,
  ratings/specs always carry a source, price/stock/shelf hidden by default,
  wholesale/inventory stays a separate system linked by barcode/SKU.

## Next steps (each needs owner go)

1. Build Screen 3 (Prompt 2 scope) in kiosk code on a branch → Preview → owner
   iPad test → merge to `main` only on owner tap.
2. Screen 4 build after owner verdict on the board version.
3. Load real catalog into the schema; verify strengths, series specs, photos
   (missing photos stay placeholders, never wrong photos).
4. PIN admin (Layer 4) when owner says go.
