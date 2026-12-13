# Puffbuddy Kiosk — Decision Log

## D-001 — iPad 7 is the primary hardware target

**Status:** Accepted

Target Apple iPad (7th generation), model MW742LL/A, with landscape as the only supported kiosk orientation.

## D-002 — Kiosk screens are viewport-contained

**Status:** Accepted

Kiosk screens fit the available viewport and avoid vertical document scrolling. Use viewport-relative sizing and safe-area support.

## D-003 — Kiosk route is isolated

**Status:** Accepted

The customer-facing shell lives under `/kiosk`; the root route redirects there.

## D-004 — No e-commerce checkout

**Status:** Accepted

No customer accounts, profiles, payment checkout, or direct-to-consumer purchase flow.

## D-005 — Brand configuration is centralized

**Status:** Accepted

Brand-level values such as display name, idle timeout, and kiosk path belong in `config/brand.ts`.

## D-006 — Idle reset target is 45 seconds

**Status:** Accepted for current prototype

The shell uses a 45-second inactivity reset. Reset should clear transient session state.

## D-007 — Current age gate is not production verification

**Status:** Accepted limitation / production blocker

The current button is a prototype self-attestation. It does not verify identity or legal age.

## D-008 — Preserve existing Vercel projects and production domains

**Status:** Accepted

The new repository is evaluated independently. Do not overwrite or promote over unrelated projects without explicit approval.

## D-009 — Resolve dependency security before deployment

**Status:** Accepted

Use a deliberate patched-version selection and reproducible dependency install.

## D-010 — Keep implementation lightweight for A10 Fusion

**Status:** Accepted

Prefer local state, small components, CSS transitions, and minimal dependencies.

## D-011 — Landscape-only kiosk

**Status:** Accepted — December 13, 2026

Landscape is the sole supported kiosk orientation. Portrait view displays a rotate-device guard. The PWA manifest requests landscape, but managed-device configuration is required for a guaranteed hardware-level lock.

## Open decisions

- Which age-verification process satisfies the actual retail jurisdiction and workflow?
- What general informational kiosk functions are appropriate for this project?
- What staff authentication and persistence are required for any future admin interface?
- Which separate Vercel project, domain, and deployment workflow will be used?
