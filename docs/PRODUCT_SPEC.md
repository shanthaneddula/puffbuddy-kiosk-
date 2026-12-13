# Puffbuddy Kiosk — Product Specification

## 1. Product summary

Puffbuddy is an in-store, iPad-first product-discovery kiosk. It helps adult customers browse a focused catalog and communicate a product request to a shopkeeper at the counter.

The MVP is a guided catalog and counter-handoff experience, not an online store.

## 2. Primary device and operating context

- Primary device: Apple iPad (7th generation), model MW742LL/A.
- Display: 10.2-inch, 4:3 Retina panel; native resolution 2160 × 1620.
- Primary orientation: landscape.
- Secondary orientation: portrait fallback.
- Interaction: touch-first, used at arm's length in a retail environment.
- Browser viewport dimensions may differ from native panel dimensions; layout must respond to the viewport rather than hard-code native pixels.

## 3. Experience principles

1. **Viewport-first:** kiosk screens fit the available viewport without vertical page scrolling.
2. **Touch-first:** generous targets, clear affordances, and no hover-only essential actions.
3. **Low-friction:** minimal steps, clear back/reset behavior, and understandable product information.
4. **Premium and calm:** editorial typography, restrained color, subtle transitions, and uncluttered composition.
5. **Reliable on older hardware:** avoid unnecessary rendering work, heavy blur, large animation loops, and oversized assets.
6. **Counter-assisted:** customers browse and request; staff handle fulfillment and all regulated point-of-sale procedures.

## 4. MVP scope

### In scope

- Idle / attract screen.
- Age-entry gate (prototype currently uses self-attestation; production verification is a release blocker).
- Product catalog focused on disposable-vape product lines.
- Brand and category navigation.
- Search and practical filters.
- Three-card horizontal product browsing pattern where it fits the device.
- Product cards with accurate, manager-maintained product information.
- Product detail screen with image gallery and compact disclosure/accordion sections.
- Compare 2–4 products.
- Counter selection / handoff, potentially using a QR code or staff-facing request queue.
- PIN-protected demo shopkeeper interface for stock toggles and request review.
- Automatic reset after 45 seconds of inactivity, configurable centrally.
- Centralized kiosk brand configuration.

### Explicitly out of scope

- Customer accounts or profiles.
- Customer login or saved preferences.
- Online payment, payment checkout, or cart purchase.
- Direct-to-consumer ordering or delivery.
- Unapproved claims about product effects, safety, health, or legal status.

## 5. Initial catalog taxonomy

The planned initial catalog is limited to these lines and distinctions:

- Geek Bar
- Lost Mary
- Foger
- Fifty Bar
- 0% — zero nicotine category
- 2% — low nicotine category
- Fifty Bar Nixodine
- Hookah DTL lines: Starbuzz, Olit 100K, and Olit 60K

This list is a scope guide, not a source of verified product attributes. Do not infer exact nicotine content, ingredients, compatibility, flavor, puff count, stock, or other specifications from a brand or line name. Product data must be supplied and checked by the business.

## 6. Planned customer journey

1. **Idle:** explain the kiosk simply and invite an eligible adult to begin.
2. **Age gate:** apply the jurisdiction-appropriate age-verification process before displaying restricted catalog content.
3. **Browse:** explore the catalog by brand/category, search, and filter.
4. **Details:** inspect factual product information and images.
5. **Compare:** compare a small set of selected products.
6. **Handoff:** choose a counter handoff action; the shopkeeper handles the next step.
7. **Reset:** return to idle after 45 seconds without activity, clearing transient selections and session state.

## 7. Admin / shopkeeper experience

A future `/admin` area is planned for shopkeeper-only use. The prototype plan includes a PIN gate, product stock toggles, and a request list.

The initial admin UI is a demonstration only unless and until a secure authentication and persistence design is implemented. A client-side PIN alone is not a security boundary. Never store real credentials in frontend source or treat local-only stock toggles as authoritative inventory.

## 8. Content and compliance guardrails

- The current 21+ button is self-attestation, not verified age.
- Production use requires an age-verification approach reviewed for the actual business location and applicable law.
- Display only business-approved, accurate product facts.
- Do not make health, safety, cessation, or therapeutic claims.
- Clearly distinguish factual product attributes from marketing copy.
- Staff remain responsible for checking identification and completing any legally required in-person process.
- The kiosk does not process payment or complete a sale.

## 9. MVP acceptance criteria

- Works on the target iPad in landscape without vertical page scrolling.
- Main controls are usable by touch and have visible focus states.
- Portrait mode remains usable rather than overflowing or hiding critical controls.
- Core screens recover cleanly to idle after inactivity.
- Product content is sourced from a single maintainable data structure.
- Product comparison is limited to 2–4 items and remains readable.
- No account, profile, or payment-checkout functionality is present.
- Age verification is not represented as production-ready until the selected process is implemented and reviewed.
- Production dependency set is patched, locked, and passes build/security checks.
