# Agent Instructions — Puffbuddy Kiosk

## Start every session here

Before planning or changing anything, read these files in order:

1. `README.md`
2. `AGENTS.md`
3. `docs/PRODUCT_SPEC.md`
4. `docs/ARCHITECTURE.md`
5. `docs/ROADMAP.md`
6. `docs/QUALITY_AND_RELEASE.md`
7. `docs/DECISIONS.md`

Treat the repository documentation as the project source of truth. If code and documentation disagree, identify the discrepancy before changing either. Do not silently invent product requirements.

## Project goal

Build Puffbuddy: a premium, touch-first, in-store product-discovery kiosk for a 10.2-inch, 7th-generation iPad, primarily in landscape orientation. The initial scope is a disposable-vape catalog and counter handoff experience. This is not an e-commerce checkout.

## Non-negotiable product constraints

- Design for iPad 7 (model MW742LL/A) first; retain a usable portrait fallback.
- Customer-facing screens must fit the viewport. No vertical page scrolling in kiosk mode.
- Use `100dvh` with safe-area support and robust fallbacks.
- Prioritize touch targets, readable type, clear state transitions, and recovery from inactivity.
- Keep the experience visually restrained and premium; avoid heavy animation and expensive visual effects.
- Keep kiosk routes isolated under `/kiosk`. Do not mix them with unrelated business-card routes.
- Keep brand-wide values centralized in `config/brand.ts`.
- No customer accounts, customer profiles, or payment checkout in this MVP.
- The age prompt currently in the prototype is self-attestation only. Never describe it as identity verification or production legal compliance.
- Do not fabricate inventory, product specifications, prices, availability, or legal claims.

## Change-control and Git workflow

- Work on a focused feature branch based on the current agreed branch.
- Never commit directly to `main`, merge, deploy, change Vercel settings, or connect a repository unless the user explicitly authorizes that action.
- Preserve existing production projects and domains.
- Do not perform broad dependency upgrades or use `npm audit fix --force`.
- Before editing, inspect the relevant files and explain the intended scope when it is not obvious.
- Keep changes small, focused, and reversible. Prefer one coherent milestone per commit.
- Do not add dependencies unless they solve a concrete requirement and their cost is justified.
- Never expose secrets, tokens, or decrypted environment values in logs, documentation, or commits.

## Engineering standards

- Use Next.js App Router, React, TypeScript, and Tailwind CSS as already established.
- Keep TypeScript strict; avoid `any` unless there is a documented reason.
- Keep state local to the feature that owns it. Avoid introducing global state without a demonstrated need.
- Use semantic elements, accessible labels, visible focus states, and keyboard support where relevant.
- Respect `prefers-reduced-motion`.
- Avoid polling, unnecessary timers, animation loops, oversized images, and avoidable client-side JavaScript.
- Handle timer cleanup and event-listener cleanup.
- Keep configuration and product data separate from presentation components.
- Do not put secrets or private customer information in client code.

## Required workflow for every implementation task

1. Read the documentation listed above.
2. Inspect the current branch, working tree, and relevant source files.
3. State the milestone and acceptance criteria.
4. Implement only the authorized scope.
5. Run the relevant type check, lint check, production build, and dependency audit when available.
6. Test responsive behavior and interaction states; call out anything that cannot be tested on a physical iPad.
7. Update the relevant documentation in the same change.
8. Summarize files changed, checks run, results, known limitations, and the commit/branch.

## Documentation maintenance

- Update `docs/ROADMAP.md` when milestone status changes.
- Update `docs/ARCHITECTURE.md` when routes, data flow, or major components change.
- Update `docs/DECISIONS.md` when a lasting product or technical decision is made.
- Update `docs/QUALITY_AND_RELEASE.md` when build, security, device, or release requirements change.
- Keep `README.md` concise and suitable for a new developer.
- Do not mark a task complete unless the implementation and its verification support that status.

## Current verified baseline

The feature branch contains the initial kiosk shell with `idle`, `age-check`, and `welcome` states. The product catalog, product detail, comparison, counter handoff, and admin tools are not yet implemented.

Dependency baseline is pinned to Next.js 15.5.29, React/React DOM 19.3.1, and PostCSS 8.5.23. The npm lockfile is committed. GitHub Actions on this feature branch has successfully completed `npm ci`, dependency audit (zero vulnerabilities), TypeScript, ESLint, and optimized production build.

The production build has been verified in CI, but physical iPad 7 Safari/touch testing has not been performed. The current age interaction remains self-attestation only and is not production age verification. Recheck official Next.js advisories after the announced December 15, 2026 security release.

When uncertain, ask one focused question rather than making a consequential assumption.
