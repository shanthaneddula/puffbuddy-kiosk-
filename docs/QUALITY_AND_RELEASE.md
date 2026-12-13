# Puffbuddy Kiosk — Quality and Release Checklist

## Current status
Shell live in production (owner-approved 2026-12-13) at
https://puffbuddy-kiosk-new.vercel.app from
`feat/landscape-only-kiosk-shell` (49ded96). Physical iPad 7 test by
owner pending. Catalog layers are roadmap milestones.

## Code gate (every milestone)
TypeScript strict, no unexplained `any`; no secrets in source/bundle/
logs; timers/listeners cleaned up; accessible names + focus states;
reduced-motion respected; `npm ci`, audit reviewed, typecheck, lint,
production build pass. No `npm audit fix --force`.

## Device/layout gate (physical iPad 7, Safari)
Landscape fits 100dvh, no vertical scroll or clipped controls;
portrait shows only rotate guard; arm's-length touch targets;
safe-area/browser chrome; refresh, sleep/wake, 45s idle reset;
manifest orientation behavior on target iPadOS. Manifest request is
not a guaranteed hardware lock — managed-device/Single App Mode for
enforcement.

## Data gate
No fabricated specs, prices, stock, or ratings presented as fact;
draft taste ratings marked until owner-approved; out-of-stock state
honest in UI; similar-picks only from in-stock items.

## Release gate
Milestone branch -> preview deployment -> owner iPad review ->
owner-approved merge -> production promotion. Rollback = redeploy
previous production deployment in Vercel.
