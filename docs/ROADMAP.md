# Puffbuddy Kiosk — Roadmap

Status labels: **Done**, **In progress**, **Planned**, **Blocked**, **Needs verification**.

## Milestone 0 — Repository and kiosk foundation

Status: **In progress — dependency/build checks passed; device verification pending**

- [x] Create private repository and preserve `main`.
- [x] Establish `ui/no-scroll-kiosk-shell` feature branch.
- [x] Add Next.js App Router + TypeScript foundation.
- [x] Add isolated `/kiosk` route and root redirect.
- [x] Add initial idle, age-attestation, and welcome states.
- [x] Add viewport lock, safe-area support, and portrait fallback.
- [x] Add centralized brand configuration and inactivity-reset foundation.
- [x] Pin patched Next.js 15.5.29 and React/React DOM 19.3.1.
- [x] Generate and commit npm lockfile.
- [x] Pass clean install, dependency audit (0 vulnerabilities), typecheck, lint, and production build.
- [ ] Test layout and touch interactions on physical iPad 7.
- [ ] Review age-verification requirements for the business jurisdiction.

## Milestone 1 — Catalog foundation

Status: **Planned**

- [ ] Define typed catalog/product data model.
- [ ] Add business-verified initial product data.
- [ ] Add brand/category navigation.
- [ ] Add search and useful filters.
- [ ] Build responsive, touch-first product cards.
- [ ] Validate no vertical document scrolling on iPad 7.
- [ ] Add empty, loading, and no-results states.

## Milestone 2 — Product details

Status: **Planned**

- [ ] Add product detail screen.
- [ ] Add product image gallery with optimized assets.
- [ ] Add compact product information disclosures.
- [ ] Ensure all displayed facts are sourced and business-approved.
- [ ] Add clear return-to-catalog behavior.

## Milestone 3 — Comparison

Status: **Planned**

- [ ] Add selection tray.
- [ ] Support comparing 2–4 products.
- [ ] Design readable comparison layout for 4:3 landscape.
- [ ] Handle remove, replace, and clear actions.
- [ ] Reset comparison state on inactivity.

## Milestone 4 — Counter handoff

Status: **Planned**

- [ ] Define customer request payload without unnecessary personal data.
- [ ] Design counter selection / handoff flow.
- [ ] Decide whether QR handoff or staff request inbox is appropriate.
- [ ] Define persistence and staff workflow before choosing backend.
- [ ] Add confirmation and recovery states.
- [ ] Keep payment and checkout out of scope.

## Milestone 5 — Shopkeeper tools

Status: **Planned**

- [ ] Define staff authentication boundary.
- [ ] Add stock controls backed by trusted persistence.
- [ ] Add request list and request status workflow.
- [ ] Add safe empty/error states.
- [ ] Confirm admin access is not protected only by frontend UI.

## Milestone 6 — Production readiness

Status: **Blocked pending age-verification and security decisions**

- [ ] Implement legally appropriate age-verification process.
- [ ] Complete dependency patching and lockfile review.
- [ ] Pass clean production build and security audit.
- [ ] Test Safari behavior on physical iPad 7.
- [ ] Test long-running kiosk and idle reset behavior.
- [ ] Confirm recovery after refresh, sleep/wake, and network loss.
- [ ] Confirm admin access and data handling boundaries.
- [ ] Confirm Vercel project, environment, and domain with explicit owner approval.
- [ ] Deploy to a separate preview/project before any production cutover.
- [ ] Obtain explicit approval before merging to `main` or promoting production.

## Definition of done for a milestone

A milestone is complete only when:

1. Its acceptance criteria are implemented.
2. Relevant typecheck/lint/build checks pass.
3. Relevant interactions and responsive states are tested.
4. Known limitations are documented.
5. The roadmap and architecture docs are updated.
6. The work is committed on its intended feature branch.
