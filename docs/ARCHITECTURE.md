# Puffbuddy Kiosk — Architecture

## 1. Current technology baseline

- Next.js App Router — 15.5.29 (exactly pinned)
- React and React DOM — 19.3.1 (exactly pinned)
- TypeScript with strict mode
- Tailwind CSS
- Lucide React icons
- npm package manager

## 2. Route boundaries

- `/`: redirects to `/kiosk`.
- `/kiosk`: kiosk shell.
- `/manifest.webmanifest`: generated from `app/manifest.ts`, requests standalone display and landscape orientation.

Keep kiosk routes isolated from unrelated routes.

## 3. Current source layout

```text
app/
  globals.css
  layout.tsx
  manifest.ts
  page.tsx
  kiosk/
    page.tsx
components/
  kiosk/
    KioskExperience.tsx
config/
  brand.ts
docs/
  IMG_0123.jpg
```

- `app/manifest.ts`: PWA metadata, including requested landscape orientation.
- `components/kiosk/KioskExperience.tsx`: prototype state flow and portrait orientation guard.
- `app/globals.css`: viewport lock, safe-area rules, and orientation-specific presentation.
- `config/brand.ts`: centralized brand and idle-timeout settings.

## 4. Orientation behavior

- Landscape is the only supported kiosk orientation.
- In portrait, CSS hides the kiosk and presents a full-viewport rotate-device screen.
- The web app manifest requests `orientation: "landscape"`.
- A web manifest cannot guarantee a device-level lock in every iPadOS browser context. Use managed-device kiosk/MDM or Single App Mode settings for an enforced physical orientation lock.

## 5. Styling and viewport rules

- Use viewport-relative layout, including `100dvh` with a fallback.
- Respect iPad safe-area insets.
- Lock page-level overflow.
- Test actual Safari viewport behavior on the target device.
- Do not rely on hover for core interactions.
- Keep motion optional and respect reduced-motion preferences.

## 6. Performance rules

The target device uses an A10 Fusion chip. Favor small component trees, local state, CSS transitions, appropriately sized assets, minimal dependencies, and no unnecessary animation loops.

## 7. Security and compliance boundaries

- The age interaction is self-attestation only.
- A client-only PIN is not secure authentication.
- Do not store secrets in client code.
- Production age verification requires a legally appropriate process.
- The current implementation does not include product recommendations, purchase handoff, or checkout.
