# Puffbuddy Kiosk

The owner's smoke-shop iPad kiosk MVP: a touch-first, landscape-only
in-store experience (Next.js + React + TypeScript + Tailwind CSS) that
helps customers explore the disposable-vape catalog, compare 2-4
options, and hand a selection to staff at the counter.

## Target hardware

Apple iPad 7th generation (MW742LL/A), 10.2-inch 4:3 Retina,
landscape only. Portrait shows a rotate-device screen. Layout responds
to the browser viewport; every customer view fits `100dvh` with no
vertical page scrolling.

## Visual reference

`docs/IMG_0123.jpg` — owner's Apple-website screenshots: chapter strip
with thumbnails, "Explore the lineup" cards, card rails with arrows,
accordion-left / product-image-right split. Design inspiration for
restrained typography, neutral surfaces, rounded cards, horizontal
rails — not a pixel-for-pixel copy.

## Experience layers

0. Idle attract screen + 21+ gate: circular cover-flow carousel of
   the five brand lineups (uniform embedded product images, ground
   shadows, gentle float, center halo), frosted "21+ Tap to Explore"
   pill, discreet admin lock.
1. Catalog deck: brand/category chapter strip, strength + flavor-vibe
   filter pills, 3-card carousel (arrows, swipe, dots), search,
   Request Item, Start Over.
2. Floating dock: Compare (2-4), Selected for Counter (N).
3. Product detail split-accordion + animated image stage; comparison
   matrix; counter handoff / QR wishlist; request-a-product.
4. Admin (lock icon): attract-screen motion settings today
   (Circle/Flat/Still, direction, pace/glide/float/highlight sliders,
   saved on-device) and the review queue, behind an email + 6-digit
   code sign-in. Stock toggles + product requests remain Milestone 4.

Scope: disposable vapes only (Geek Bar, Lost Mary, Foger, Fifty Bar,
0%/2%, Nixodine, Hookah DTL). No accounts, profiles, or checkout.
45-second inactivity reset returns to Layer 0.

## Run locally

Node.js 22+ and npm.

```bash
npm ci
npm run dev
```

Open http://localhost:3000 (root redirects to `/kiosk`).
Checks: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

## Admin sign-in setup

The lock icon asks for an email, then a 6-digit emailed code. Only active
emails in `admin_users` get in. The session is held in memory: it ends after
5 idle minutes in admin, as soon as the kiosk leaves admin for any other
screen, and on reload, so the lock always asks for email + code. Customers
never see a login. Do these once, in the Supabase dashboard of the kiosk
project, in this order:

1. **Custom SMTP** (Authentication > Emails > SMTP Settings). Use Resend or
   similar with a verified domain. The built-in sender is limited to about
   2 emails per hour and only delivers to members of the Supabase team. Free
   projects created on or after 2026-06-03 also cannot edit email templates
   until custom SMTP is on, so for this project it is required in practice.
2. **Email template** (Authentication > Emails > Templates > Magic link or
   OTP). The body must include `{{ .Token }}`, or Supabase sends a link
   instead of a code. Example: `<p>Your kiosk admin code: {{ .Token }}</p>`.
   Remove the link.
3. **Email provider** (Authentication > Sign In / Providers > Email). Set the
   OTP length to 6 and keep "Confirm email" on: the allowlist trusts the
   signed-in email, so it must be verified. Turning off new sign-ups is
   recommended.
4. **Create each admin's login** (Authentication > Users > Add user, with Auto
   Confirm and a long random password). The kiosk never creates users
   (`shouldCreateUser: false`), so a row in `admin_users` alone is not enough.
5. **Allowlist the email** (SQL Editor). This reuses the login's id:

   ```sql
   insert into public.admin_users (id, email, display_name, role, is_active)
   select id, lower(email), 'Owner', 'admin', true
   from auth.users where lower(email) = lower('you@example.com');
   ```

   It must report 1 row; 0 means step 4 is missing for that email. To remove
   someone: `update public.admin_users set is_active = false where ...`.
6. **Apply the migration**: run
   `supabase/migrations/20261230212033_admin_email_signin.sql` in the SQL
   Editor, then deploy the app. Until it is applied nobody can sign in. Undo
   with the file of the same name in `supabase/rollbacks/`, which also reopens
   the tables.

The kiosk screen never says whether an email is registered. Supabase's public
Auth endpoint itself does answer differently for unknown emails, which the app
cannot change.

## Deployment

Vercel project `puffbuddy-kiosk-new`, linked to this repository
(`shanthaneddula/puffbuddy-kiosk-`). Production:
https://puffbuddy-kiosk-new.vercel.app — owner-approved 2026-12-13.
Milestone branches get preview deployments for owner iPad review;
merges to `main` and production promotion need owner approval.

## Current implementation

Merged to `main` and production 2026-12-14 on owner approval of the
preview: isolated `/kiosk` route, full-viewport 100dvh shell with
safe-area padding, portrait rotate guard, PWA manifest requesting
landscape, 21+ gate, attract circular carousel (Layer 0) with
admin motion settings persisted on-device, catalog deck
(Layers 1-2: chapter strip, filters, search, 3-card deck, dock),
centralized brand config, 45-second idle reset, reduced-motion +
focus styling. Prompt 2 (deck/dock refinement), Prompt 3
(detail/compare/QR), and admin stock toggles (Milestone 4) are still
pending owner go. Dependency baseline: Next.js 15.5.29, React 19.3.1,
PostCSS 8.5.23 pinned; `package-lock.json` committed, use `npm ci`.

## Performance

A10 Fusion target: local lightweight state, CSS transitions,
appropriately sized assets, no unnecessary animation loops; test on
the physical iPad before release.

## Current state (2026-12-18)
Dev branch `dev/admin-review-db`, Preview only; production tracks main,
merge on owner tap only. Customer catalog from Supabase: 648 published
(Fifty Bar 162, Foger 129, Geek Bar 187, Lost Mary 112, Olit Hookalit 58);
reserve + TYN in admin review. Start with `docs/AGENT_HANDOFF.md`.
