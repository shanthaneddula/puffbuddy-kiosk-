# Puffbuddy Kiosk — Quality and Release Checklist

## Current status
Production tracks `main` at https://puffbuddy-kiosk-new.vercel.app
(Vercel project `puffbuddy-kiosk-new`). Milestone 1 (catalog deck
Layers 0-2, attract circular carousel, lock-tap admin attract
settings) merged to `main` 2026-12-14 after owner preview approval;
preview verification covered cold-load images, carousel glide,
uniform heights, admin fit on one landscape screen. Prompt 2/3 and
admin stock toggles (Milestone 4) pending owner go. Physical iPad 7 owner
demo test is the acceptance step for each preview.

## Code gate (every milestone)
TypeScript strict, no unexplained `any`; no secrets in source/bundle/
logs; timers/listeners cleaned up; accessible names + focus states;
reduced-motion respected; `npm ci`, audit reviewed, typecheck, lint,
`npm test`, production build pass. No `npm audit fix --force`.

## Device/layout gate (physical iPad 7, Safari)
Landscape fits 100dvh, no vertical scroll or clipped controls;
portrait shows only rotate guard; arm's-length touch targets;
safe-area/browser chrome; refresh, sleep/wake, 45s idle reset;
manifest orientation behavior on target iPadOS. Manifest request is
not a guaranteed hardware lock — managed-device/Single App Mode for
enforcement.

## Admin sign-in gate (physical iPad 7)
After the README setup: an approved email gets a 6-digit code and gets
in; an unapproved one sees only the neutral message; Approve saves with
no warning; 5 idle minutes, "Back to Explore" and "Back to attract" all sign out
(the lock asks for email + code again); the
on-screen keyboard does not hide the code field.

## Language and voice gate (physical iPad 7)
- [ ] Settings > General > Keyboard > Enable Dictation is on; Safari may
  use the microphone.
- [ ] In EN and ES, the mic finds each brand and five flavors on the shop
  floor with normal noise.
- [ ] Voice works the way the kiosk is opened (Safari tab or home screen).
- [ ] Airplane mode: a clear message shows and typing still works.
- [ ] A native Spanish speaker has reviewed the Spanish screens.

## Local ads gate (physical iPad 7)
- [ ] Filters: open from home, pick two, tap outside; both show above the
      results. Search, then clear the search; the filters stay.
- [ ] The idle video starts by itself, stays silent and loops through ads
  for 30 minutes without stutter (also in Low Power Mode: picture shows).
- [ ] QR codes scan from a customer's phone at arm's length.
- [ ] `20261231050000_local_ads.sql` is applied, after the admin sign-in one.
- [ ] On the iPad: add an ad with a photo and one with a video, edit, turn
  off, delete.
- [ ] After going live: scan a real ad code with a phone and see Scanned go up.
- [ ] Production shows no ad marked Sample.
- [ ] Each business gave written OK to appear beside vape products.

## Data gate
No fabricated specs, prices, stock, or ratings presented as fact;
draft taste ratings marked until owner-approved; out-of-stock state
honest in UI; similar-picks only from in-stock items.

## Release gate
Milestone branch -> preview deployment -> owner iPad review ->
owner-approved merge -> production promotion. Rollback = redeploy
previous production deployment in Vercel.

### Search and voice regression checks
- With Fruity active, compare Blue Razz and Frambuesa azul by voice, chip and typing.
  Check identical products and order, including matches from English descriptions.
- Search Blue Razz and Blue Raspberry with missing descriptions. Verify literal names rank first.
- Compare “icy” with Extra Icy, including unscored products. Leave unknown ratings blank.
- In English and Spanish, speak a query excluded by active filters. Verify the reset notice,
  the winning speech alternative, and that editing the query clears the notice.
- Check combined notices in landscape on the target iPad with Safari speech recognition.
