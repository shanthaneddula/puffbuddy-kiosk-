# Puffbuddy Kiosk — Roadmap

Status: **Done**, **In progress**, **Planned**, **Blocked**,
**Needs verification**. One branch per milestone; preview deploy +
owner iPad review before merge; owner approves production promotion.

## Milestone 0 — Foundation shell
Status: **Done (device verification pending)** — branch
`feat/landscape-only-kiosk-shell`, live at
https://puffbuddy-kiosk-new.vercel.app (owner-approved production
2026-12-13). Repo linked to Vercel project `puffbuddy-kiosk-new`.
- [x] Next.js + TypeScript + Tailwind foundation, isolated `/kiosk`.
- [x] Idle, 21+ attestation, welcome states; 100dvh viewport lock,
      safe-area, portrait rotate guard, PWA landscape manifest.
- [x] Brand config + 45s idle-reset foundation.
- [ ] Physical iPad 7 landscape/portrait/touch test by owner.

## Milestone 1 — Catalog deck (Layers 0-2)
Status: **Done — merged to `main`/production 2026-12-14** on owner
approval of the preview ("clean professional"). Branch
`ui/no-scroll-kiosk-shell`. Includes: data layer from owner catalog
(seed SKUs; meters 0-3), chapter strip, filter pills, search,
3-card deck, floating dock (Compare / Selected for Counter),
unified pill system, 21+ gate, PWA manifest, and the Layer 0
attract circular carousel with lock-tap admin motion settings
(Circle/Flat/Still, direction, rest/glide/float/highlight/
full-circle sliders, on-device persistence; defaults rest 5.2s,
glide 2.4s, full circle 26s, float 5px/6s, highlight 70%).
Brand images embedded transparent (Olit Hookalit 60K for Hookah
DTL); admin photo-choosing out of scope; PIN deferred (M4).
Still pending owner go: Prompt 2 (deck/dock refinement fixes) and
Prompt 3 (detail/compare/QR) from the owner's 3-prompt sequence.

## Milestone 2 — Product detail stage (Layer 3a)
Branch: `feat/product-animated-accordion`. Split single-open
accordion (taste/meters, puffs/hardware, Nixodine comparison,
availability/similar picks) + animated image stage, Select for
Counter, Back.

## Milestone 3 — Compare + QR handoff (Layer 3b)
Branch: `feat/compare-and-qr-handoff`. Comparison matrix (2-4),
counter "Show to Staff" screen, QR wishlist URL, request-a-product
modal + `unmet_requests`.

## Milestone 4 — Admin stock toggles (Layer 4)
Status: **Planned**. Branch: `feat/admin-stock-toggle`. Admin sign-in
(email code, D-016) is built and **Needs verification**: owner setup,
migration and iPad test. Still planned: In/Out-of-stock
toggles by Brand -> Model, requests list, on-device persistence
(sync phase later on owner's word).

## Milestone 5 — Spanish and voice search
Status: **Needs verification**. Branch: `feat/spanish-voice-search`.
EN | ES switch and mic in the search bar are built; iPad test and Spanish
review are open (see QUALITY_AND_RELEASE).

## Milestone 6 — Local business ads
Status: **Needs verification**. Branch: `feat/local-ads`, built on
`feat/spanish-voice-search`. Idle ad, browsing tile, offer window and the
simpler welcome and age pages are built with sample ads. Still planned:
admin Ads page, view and scan counts, real businesses.

## Definition of done
Acceptance criteria implemented; typecheck/lint/build/audit pass;
responsive states tested; docs updated; committed on milestone branch;
preview link reviewed by owner on iPad.
