# Puffbuddy Kiosk — Roadmap

Status labels: **Done**, **In progress**, **Planned**, **Blocked**, **Needs verification**.

## Milestone 0 — Repository and kiosk foundation

Status: **In progress — shell and orientation guard implemented; physical-device verification pending**

- [x] Create private repository and preserve `main`.
- [x] Establish `ui/no-scroll-kiosk-shell` feature branch.
- [x] Add Next.js App Router + TypeScript foundation.
- [x] Add isolated `/kiosk` route and root redirect.
- [x] Add initial idle, age-attestation, and welcome states.
- [x] Add viewport lock and safe-area support.
- [x] Add centralized brand configuration and inactivity-reset foundation.
- [x] Add portrait rotate-device guard.
- [x] Add PWA manifest requesting landscape orientation.
- [ ] Test layout and touch interactions on physical iPad 7.
- [ ] Configure managed-device orientation lock if hardware enforcement is required.
- [ ] Review age-verification requirements for the business jurisdiction.

## Milestone 1 — Kiosk information architecture

Status: **Not started**

Define permitted neutral informational scope and content governance before adding further customer-facing screens.

## Milestone 2 — Staff and operational tools

Status: **Not started**

Define authentication, data ownership, and persistence boundaries before implementing staff-only functionality.

## Milestone 3 — Production readiness

Status: **Blocked pending device, age-verification, and security decisions**

- [ ] Review dependency patch status and lockfile.
- [ ] Pass clean production build and security audit.
- [ ] Test Safari behavior on physical iPad 7.
- [ ] Test long-running kiosk and idle reset behavior.
- [ ] Confirm recovery after refresh, sleep/wake, and network loss.
- [ ] Confirm admin access and data handling boundaries if added.
- [ ] Confirm separate Vercel project, environment, and domain with explicit owner approval.
- [ ] Deploy to a separate preview/project before any production cutover.
- [ ] Obtain explicit approval before merging to `main` or promoting production.

## Definition of done

A milestone is complete only when its acceptance criteria are implemented, relevant checks pass, responsive states are tested, documentation is updated, and the work is committed on its intended feature branch.
