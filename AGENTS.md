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

Treat repository documentation as the project source of truth. If code and documentation disagree, identify the discrepancy before changing either.

## Project goal

Build a premium, touch-first kiosk shell for a 10.2-inch, 7th-generation iPad, landscape only. Use the screenshots in `docs/IMG_0123.jpg` as visual direction for restrained Apple-style typography, neutral surfaces, rounded editorial cards, and horizontal content rails.

## Non-negotiable constraints

- Design for iPad 7 (model MW742LL/A).
- Landscape is the only supported kiosk orientation. In portrait, show the rotate-device guard.
- Customer-facing screens must fit the viewport; no vertical page scrolling.
- Use `100dvh` with a fallback and safe-area support.
- Prioritize touch targets, readable type, clear state transitions, and recovery from inactivity.
- Keep the experience lightweight for the A10 Fusion chip.
- Keep kiosk routes isolated under `/kiosk`.
- Keep brand-wide values centralized in `config/brand.ts`.
- Do not claim a web manifest enforces a physical device-level orientation lock.
- The age prompt is self-attestation only, not identity verification or production legal compliance.
- Do not fabricate product specifications, inventory, prices, availability, or legal claims.
- Keep customer accounts and payment checkout out of scope.

## Change control and Git workflow

- Work on a focused feature branch based on the current agreed branch.
- Never commit directly to `main`, merge, deploy, change Vercel settings, or connect a repository unless explicitly authorized.
- Preserve existing production projects and domains.
- Do not perform broad dependency upgrades or use `npm audit fix --force`.
- Keep changes small, focused, and reversible.
- Do not add dependencies without a concrete requirement.

## Engineering standards

- Use Next.js App Router, React, TypeScript, and Tailwind CSS as established.
- Keep TypeScript strict; avoid `any`.
- Keep state local to the feature that owns it.
- Use semantic elements, accessible labels, visible focus states, and keyboard support.
- Respect `prefers-reduced-motion`.
- Avoid polling, unnecessary timers, animation loops, and expensive effects.
- Handle timer and event-listener cleanup.
- Keep configuration and content separate from presentation.
- Never put secrets in client code.

## Required workflow

1. Read all project documentation.
2. Inspect current branch and relevant source files.
3. State the milestone and acceptance criteria.
4. Implement only the authorized scope.
5. Run typecheck, lint, production build, and audit when available.
6. Test responsive behavior and interaction states; call out anything not tested on physical iPad.
7. Update relevant documentation in the same change.
8. Summarize changed files, checks, limitations, and branch.

## Documentation maintenance

- Update `docs/ROADMAP.md` when milestone status changes.
- Update `docs/ARCHITECTURE.md` when routes, data flow, or major components change.
- Update `docs/DECISIONS.md` for lasting decisions.
- Update `docs/QUALITY_AND_RELEASE.md` when device or release requirements change.
- Keep `README.md` concise.
- Do not mark a task complete unless implementation and verification support it.
