# Puffbuddy Kiosk — Product Specification

## 1. Product summary

Puffbuddy is an iPad-first, in-store kiosk shell. The current implementation milestone is limited to orientation handling, viewport containment, and the supplied visual-reference direction.

## 2. Primary device and operating context

- Primary device: Apple iPad (7th generation), model MW742LL/A.
- Display: 10.2-inch, 4:3 Retina panel; native resolution 2160 × 1620.
- Operating orientation: **landscape only**.
- Portrait orientation: show a full-screen rotate-device instruction; do not render the kiosk experience.
- Interaction: touch-first, used at arm's length in a retail environment.
- Browser viewport dimensions may differ from native panel dimensions; layout must respond to the viewport rather than hard-code native pixels.

## 3. Experience principles

1. Viewport-first: kiosk screens fit the available viewport without vertical page scrolling.
2. Touch-first: generous targets, clear affordances, and no hover-only essential actions.
3. Reliable on older hardware: avoid unnecessary rendering work, heavy blur, large animation loops, and oversized assets.
4. Premium and calm: use the supplied Apple website screenshots as visual inspiration for restrained typography, neutral surfaces, rounded editorial cards, and horizontal rails.
5. Landscape-only: a portrait viewport displays a rotate-device screen.

## 4. Current implementation scope

- Isolated `/kiosk` route.
- Full-viewport shell and safe-area support.
- Portrait orientation guard.
- PWA manifest with requested landscape orientation.
- Prototype age-attestation flow, explicitly not identity or legal age verification.
- Centralized brand configuration and inactivity-reset foundation.

## 5. Explicit implementation boundary

The current code milestone does not implement a nicotine product catalog, product-selection recommendations, comparison, purchase handoff, or checkout. Keep future work within neutral, non-promotional informational or general kiosk-shell functionality.

## 6. Content and compliance guardrails

- The current age prompt is self-attestation only, not verified age.
- Production use requires a process reviewed for the actual business location and applicable law.
- Do not make health, safety, cessation, therapeutic, or legal claims.
- Do not fabricate product attributes, stock, or legal status.

## 7. Current acceptance criteria

- Works on the target iPad in landscape without vertical page scrolling.
- Portrait viewport shows only the rotate-device screen.
- Main controls remain usable by touch and have visible focus states.
- No unsupported claim that the manifest guarantees device-level orientation locking.
- Physical iPad Safari/touch testing remains a release requirement.
