# Puffbuddy Kiosk — Decision Log

This file records durable decisions and the reasoning behind them. Update it when a lasting decision changes.

## D-001 — iPad 7 is the primary hardware target

**Status:** Accepted

Target Apple iPad (7th generation), model MW742LL/A, with landscape as the primary orientation and portrait as a fallback. This anchors typography, layout density, touch targets, and performance budgets.

## D-002 — Kiosk screens are viewport-contained

**Status:** Accepted

Customer-facing kiosk screens should fit within the available viewport and avoid vertical document scrolling. Use viewport-relative sizing and safe-area support rather than hard-coded native pixel dimensions.

## D-003 — Kiosk route is isolated

**Status:** Accepted

The customer experience lives under `/kiosk`; the root route redirects there. Do not mix this route with unrelated business-card routes or assume another repository's architecture applies.

## D-004 — MVP is browse-and-handoff, not e-commerce

**Status:** Accepted

No customer accounts, profiles, payment checkout, or direct-to-consumer purchase flow. Customers browse and request assistance from staff.

## D-005 — Brand configuration is centralized

**Status:** Accepted

Brand-level values such as display name, idle timeout, and kiosk path belong in `config/brand.ts`, not scattered across UI components.

## D-006 — Idle reset target is 45 seconds

**Status:** Accepted for current prototype

The current shell uses a 45-second inactivity reset. Reset should clear transient session state. Revisit only if real in-store usability testing justifies a change.

## D-007 — Current age gate is not production verification

**Status:** Accepted limitation / production blocker

The current button is a prototype self-attestation. It does not verify identity or legal age. Production age verification must be selected based on the business jurisdiction and reviewed before release.

## D-008 — Preserve existing Vercel projects and production domains

**Status:** Accepted

The new `puffbuddy-kiosk-` repository should be evaluated independently. Do not connect it to, overwrite, or promote over `vapor-index` or `puffbuddy-source` without explicit approval.

## D-009 — Resolve dependency security before deployment

**Status:** Accepted

The repository's Next.js range and missing lockfile require a deliberate patched-version selection and reproducible dependency install before deployment. Do not use blind force upgrades.

## D-010 — Keep implementation lightweight for A10 Fusion

**Status:** Accepted

Prefer local state, small components, compressed images, CSS transitions, and minimal dependencies. Avoid unnecessary animation loops and expensive visual effects. Verify on the physical target device.

## D-011 — Generate and verify the npm lockfile on the feature branch

**Status:** Accepted

A GitHub Actions workflow on `ui/no-scroll-kiosk-shell` generates and commits `package-lock.json`, then runs `npm ci`, dependency audit, TypeScript, ESLint, and production build checks. This workflow does not deploy the app or modify `main`.

## D-012 — Override vulnerable PostCSS and replace legacy ESLint dependency tree

**Status:** Accepted

Pin PostCSS to 8.5.23 and override PostCSS across the dependency tree, including Next.js's nested dependency. Upgrade ESLint to 9.39.5, which is supported by the matching Next.js 15.5.29 lint configuration, to remove the outdated glob/rimraf dependency chain. Verify the resulting lockfile and audit rather than using `npm audit fix --force`.

## Open decisions

- Which age-verification method and provider, if any, satisfies the actual retail jurisdiction and workflow?
- Should product catalog data remain a local typed file for the MVP, or does a real staff inventory workflow require a backend?
- Should customer handoff use a QR code, a staff-facing request inbox, or both?
- What staff authentication and persistence are required for the admin experience?
- Recheck Next.js and React security advisories after the announced December 15, 2026 release.
- Which separate Vercel project, domain, and deployment workflow will be used for the kiosk?
