# Puffbuddy Kiosk — Architecture

## 1. Current technology baseline

- Next.js App Router — 15.5.29 (exactly pinned)
- React and React DOM — 19.3.1 (exactly pinned)
- TypeScript with strict mode
- Tailwind CSS
- Lucide React icons
- npm package manager

Other direct dependencies retain compatible semver ranges; the generated npm lockfile will record the exact resolved tree. ESLint and the matching Next.js lint configuration are included. The feature-branch GitHub Actions workflow generates/commits the lockfile and runs audit, typecheck, lint, and build checks.

## 2. Route boundaries

- `/`: redirects to `/kiosk`.
- `/kiosk`: customer-facing kiosk experience.
- `/admin`: planned shopkeeper experience; not implemented.

Keep the kiosk route isolated from unrelated business-card or marketing routes that may exist in other projects. Do not assume another repository's routing structure applies here.

## 3. Current source layout

```text
app/
  globals.css
  layout.tsx
  page.tsx
  kiosk/
    page.tsx
components/
  kiosk/
    KioskExperience.tsx
config/
  brand.ts
.eslintrc.json
.github/workflows/quality.yml
```

- `app/layout.tsx`: document metadata, viewport configuration, fonts, and global CSS.
- `app/page.tsx`: root redirect to `/kiosk`.
- `app/kiosk/page.tsx`: route entry for the kiosk experience.
- `components/kiosk/KioskExperience.tsx`: current client-side state machine and kiosk shell.
- `config/brand.ts`: centralized brand name, copy, minimum-age display value, idle timeout, and kiosk path.
- `app/globals.css`: global reset and kiosk visual system.

## 4. Current UI state model

The current kiosk client component has three states:

- `idle`
- `age-check`
- `welcome`

The current interaction is a prototype flow. The age confirmation is a boolean in client state and does not perform identity verification.

A future catalog implementation should introduce explicit, typed screen or route state without turning the entire application into one oversized component. Prefer focused components and typed data models.

## 5. Proposed component boundaries

These are planned boundaries, not claims that the files already exist:

```text
components/kiosk/
  KioskExperience.tsx
  IdleScreen.tsx
  AgeGate.tsx
  Catalog/
    CatalogScreen.tsx
    BrandNavigation.tsx
    CategoryNavigation.tsx
    ProductGrid.tsx
    ProductCard.tsx
    CatalogSearch.tsx
    CatalogFilters.tsx
  Product/
    ProductDetailScreen.tsx
    ProductGallery.tsx
    ProductDisclosure.tsx
  Compare/
    CompareScreen.tsx
    CompareTray.tsx
  Handoff/
    CounterHandoffScreen.tsx
  Admin/
    AdminGate.tsx
    AdminDashboard.tsx
    StockControls.tsx
    RequestList.tsx
```

Create files only when their responsibilities are needed. Do not scaffold the entire tree prematurely.

## 6. Data model direction

Keep catalog data separate from UI rendering. A future typed product model should include only business-verified fields, for example:

- Stable product ID.
- Brand and product-line identifiers.
- Display name.
- Category / catalog tags.
- Business-approved factual attributes.
- Image references with appropriate licensing.
- Availability state supplied by the shopkeeper or trusted data source.

Do not invent attributes to fill empty fields. Optional fields should be omitted or explicitly marked unknown rather than guessed.

For the MVP, a local typed data module may be sufficient. Do not introduce a database or backend until persistence, multiple-device synchronization, or real inventory workflow requires one.

## 7. State and session behavior

- Keep transient customer selections in local UI state unless persistence is explicitly required.
- Reset product selection, comparison, and handoff session data on idle timeout.
- Use a single centralized idle timeout setting in `config/brand.ts`.
- Clear timers and remove event listeners on component cleanup.
- Avoid storing customer-identifying data.

## 8. Styling and viewport rules

- Use viewport-relative layout, including `100dvh` with a fallback.
- Respect iPad safe-area insets.
- Lock page-level overflow for the kiosk experience.
- Allow intentional horizontal product browsing inside a bounded component if required; do not cause document-level horizontal overflow.
- Test actual Safari viewport behavior on the target device.
- Do not rely on hover for core interactions.
- Keep motion optional and respect reduced-motion preferences.

## 9. Performance rules

The target iPad uses an A10 Fusion chip. Favor:

- Small component trees and local state.
- CSS transitions over continuous JavaScript animation.
- Lazy loading for noncritical product imagery.
- Correctly sized, compressed images.
- Minimal dependencies.
- Avoiding repeated expensive blur/filter effects.
- Avoiding unnecessary rerenders and global event handlers.

Measure before adding memoization or state libraries. Complexity is not a performance optimization by itself.

## 10. Security boundaries

- Never put secrets in client-side code.
- A client-only PIN is not secure authentication.
- Do not expose admin functionality as protected merely because a button is hidden.
- Real stock persistence or request handling requires a trusted server-side boundary.
- No payment credentials or payment processing belong in this MVP.
- Production age verification requires a legally appropriate solution; client-side self-attestation is insufficient.
