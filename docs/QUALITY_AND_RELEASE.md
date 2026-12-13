# Puffbuddy Kiosk — Quality, Security, and Release Checklist

## 1. Current verification status

- The kiosk shell source exists on `ui/no-scroll-kiosk-shell`.
- Next.js is pinned to **15.5.29**; React and React DOM are pinned to **19.3.1**.
- PostCSS is pinned to **8.5.23** and globally overridden across the dependency tree.
- ESLint is pinned to **9.39.5** with the Next.js 15.5.29 configuration.
- `package-lock.json` is committed and matches `package.json`.
- Latest GitHub Actions verification run **passed**:
  - `npm ci` — passed.
  - `npm audit --audit-level=high` — **0 vulnerabilities**.
  - TypeScript — passed.
  - ESLint — passed.
  - Optimized production build — passed.
- The lint command emits a non-blocking ESLint 9 legacy-config deprecation warning. Migrate to flat config when moving to a compatible Next.js/config version.
- The build emits a non-blocking Tailwind warning because the current shell uses bespoke CSS classes rather than Tailwind utility classes.
- Physical iPad 7 Safari/touch testing has not yet been performed.
- The current age interaction is self-attestation only; it is not production age verification.
- No deployment of this repository has been authorized or performed.

Recheck official Next.js security advisories after the announced December 15, 2026 security release before deployment.

## 2. Dependency and supply-chain gate

Before deployment:

1. Review current Next.js security advisories and identify a patched release compatible with the selected major version.
2. Pin the chosen version intentionally.
3. Generate and commit `package-lock.json`.
4. Use `npm ci` for reproducible installation.
5. Run `npm audit` and inspect direct and transitive findings.
6. Review dependency install scripts and approve only necessary packages.
7. Avoid `npm audit fix --force` and avoid blind major-version upgrades.
8. Re-run typecheck, lint, and production build after dependency changes.

Suggested commands:

```bash
npm ci
npm audit
npm run typecheck
npm run lint
npm run build
```

If a script is unsupported by the selected Next.js version, update the script deliberately and document the reason. Do not hide or skip a failing check.

## 3. Code quality gate

- TypeScript strict mode remains enabled.
- No unexplained `any` types.
- No secrets in source, client bundles, commits, or logs.
- Timers and event listeners are cleaned up.
- Interactive controls have accessible names and focus indicators.
- Essential actions work without hover.
- Empty, error, and reset states are handled.
- No unbounded data or unnecessary client-side polling.
- Documentation accurately reflects implementation.

## 4. Device and layout gate

Test on physical iPad 7 (MW742LL/A), preferably in current supported Safari:

- Landscape primary layout.
- Portrait fallback.
- Browser viewport and safe-area insets.
- No vertical document scroll.
- No clipped primary controls.
- Touch targets usable at arm's length.
- Search/filter controls usable with the on-screen keyboard.
- Horizontal carousels do not create document-level overflow.
- Reduced-motion setting.
- Refresh and return-to-idle behavior.
- 45-second inactivity reset and timer cleanup.
- Long-running kiosk session and sleep/wake recovery.

Desktop responsive emulation is useful but does not replace physical-device testing.

## 5. Age and product-content gate

The current age gate is a prototype self-attestation only.

Before real retail use:

- Determine the applicable age-verification obligations for the business location.
- Select and implement an appropriate process.
- Do not expose restricted catalog content before the required gate.
- Do not claim self-attestation verifies age or identity.
- Have the business review all product information.
- Do not publish unsupported health, safety, or legal claims.
- Confirm all product imagery and text may lawfully be displayed.

This checklist is an engineering release gate, not legal advice.

## 6. Admin and data gate

- A client-side PIN is not production authentication.
- Do not store real admin credentials in frontend code.
- Use a trusted server-side authorization boundary before real stock or request data is exposed.
- Define who can update stock and how changes are audited.
- Minimize collected data; avoid collecting customer identity.
- Define retention and access controls before storing requests.
- No payment or checkout is part of this MVP.

## 7. Vercel deployment gate

- Keep Puffbuddy kiosk in a separate Vercel project from unrelated production projects unless explicitly decided otherwise.
- Confirm repository, branch, root directory, build command, output settings, Node.js version, environment variable names, and domain before connecting.
- Never copy secrets into chat or documentation.
- Deploy a preview first.
- Verify preview on target hardware.
- Obtain explicit approval before production promotion, domain reassignment, or rollback.
- Preserve existing live deployments until the replacement is verified and approved.

## 8. Release sign-off

A production release requires all of the following:

- [ ] Patched dependency versions selected and locked.
- [ ] `npm ci` succeeds.
- [ ] Dependency audit reviewed with no unaccepted critical/high findings.
- [ ] Typecheck passes.
- [ ] Lint passes.
- [ ] Production build passes.
- [ ] Physical iPad 7 test passes.
- [ ] Age-verification requirements addressed.
- [ ] Product content reviewed by the business.
- [ ] Admin/data security reviewed if those features are enabled.
- [ ] Preview deployment approved.
- [ ] Production deployment explicitly authorized.


## Dependency stabilization update — December 13, 2026

- Next.js pinned to 15.5.29.
- React and React DOM pinned to 19.3.1.
- ESLint 8 and `eslint-config-next` 15.5.29 added, with Next.js Core Web Vitals and TypeScript rules.
- A feature-branch GitHub Actions workflow now generates and commits `package-lock.json`, then runs `npm ci`, `npm audit --audit-level=high`, typecheck, lint, and production build.
- **Verification is pending:** the workflow has been committed, but its run results and generated lockfile must be inspected before any check is marked passed.
- Recheck official Next.js advisories after the announced December 15, 2026 security release. Next.js 15 Maintenance LTS security support is currently extended through January 31, 2027.
