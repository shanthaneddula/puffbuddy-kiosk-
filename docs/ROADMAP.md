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
Branch: `ui/no-scroll-kiosk-shell`. Data layer from owner catalog
(disposables; flavorType + draft sweetness/coolness for owner review),
chapter strip, filter pills, 3-card carousel, search, Request Item,
Start Over, floating dock (Compare / Selected for Counter).
Acceptance: 100dvh no-scroll, arm's-length targets, instant filters.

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
Branch: `feat/admin-stock-toggle`. PIN gate, In/Out-of-stock toggles
by Brand -> Model, requests list, on-device persistence (sync phase
later on owner's word).

## Definition of done
Acceptance criteria implemented; typecheck/lint/build/audit pass;
responsive states tested; docs updated; committed on milestone branch;
preview link reviewed by owner on iPad.
