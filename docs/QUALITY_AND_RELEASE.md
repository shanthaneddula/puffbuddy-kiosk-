# Puffbuddy Kiosk — Quality, Security, and Release Checklist

## 1. Current verification status

- Kiosk shell source exists on `ui/no-scroll-kiosk-shell`.
- This feature branch adds a landscape-only presentation and PWA orientation request.
- Physical iPad 7 Safari/touch testing has not yet been performed.
- The age interaction remains self-attestation only; it is not production age verification.
- No deployment is authorized or performed by this change.

## 2. Dependency and supply-chain gate

Before deployment, review current advisories, pin patched versions intentionally, use `npm ci`, run `npm audit`, typecheck, lint, and production build. Avoid blind force upgrades.

## 3. Code quality gate

- TypeScript strict mode remains enabled.
- No unexplained `any` types.
- No secrets in source, client bundles, commits, or logs.
- Timers and event listeners are cleaned up.
- Interactive controls have accessible names and focus indicators.
- Reduced-motion preferences are respected.

## 4. Device and layout gate

Test on physical iPad 7 (MW742LL/A), preferably in current supported Safari:

- Landscape layout at the actual browser viewport.
- Portrait viewport displays only the rotate-device guard.
- No vertical document scroll or clipped primary controls.
- Touch targets usable at arm's length.
- Safe-area insets and browser chrome.
- Refresh, sleep/wake, and idle-reset behavior.
- Confirm whether the installed web-app manifest orientation is honored by the target iPadOS version.

A web manifest orientation request is not a guaranteed hardware orientation lock. For a managed retail device, configure orientation restriction through the kiosk/MDM or Single App Mode environment.

## 5. Age and product-content gate

The current age interaction is prototype self-attestation only. Before any real retail use, determine applicable age-verification obligations and have the selected process reviewed. Do not publish unsupported health, safety, cessation, therapeutic, or legal claims.

## 6. Release gate

- [ ] Dependency audit reviewed.
- [ ] Typecheck passes.
- [ ] Lint passes.
- [ ] Production build passes.
- [ ] Physical iPad 7 landscape test passes.
- [ ] Portrait guard tested.
- [ ] Age-verification requirements addressed.
- [ ] Preview deployment reviewed and explicitly approved.
- [ ] Production deployment explicitly authorized.
