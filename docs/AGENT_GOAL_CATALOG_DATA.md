# Agent Goal — Geek Bar / Lost Mary / Olit catalog data (draft 2026-12-17)

## Goal
Collect Geek Bar, Lost Mary, and Olit Hookalit catalogs into the kiosk DB
shape, exactly as specified below, so Reddy can review in admin queue
before anything publishes. Nothing publishes without Reddy's approval.

## Sources (in priority order)
1. Manufacturer site (Lost Mary: lostmary.com — true manufacturer;
   flavor guide https://www.lostmary.com/blog/lost-mary-flavors-guide.html
   for categories/cooling language, product pages for SKUs)
2. Olit: https://olithookalitvape.com/collections/hookah-vape/
   (4 devices, 58 flavor SKUs, all 0.35% — verify per product page)
3. Geek Bar: manufacturer/authorized source to confirm first
   (geekbar.store was judged retailer 2026-12-16 — label source honestly)
4. Retailer pages only for photos/price gaps, labeled retailer.

## Per flavor, collect exactly
brand, series/device, flavor name (verbatim), short description
(one sentence), full description, strength kind + nicotine %/mg,
format (disposable/kit/pod/battery/hookah_head), puffs, battery mAh,
liquid mL, price + sale price, retailer stock note, primary photo URL,
box photo URL, source page URL, collected date.
Sweetness/cooling ONLY if manufacturer publishes a score (owner rule);
otherwise leave null. Never guess from name. No staff scores.

## Rules
- One tile per brand+series+flavor; variants = strength x format.
- Duplicate names across series stay separate tiles (Brand · Series sublabel).
- Missing photo/description = flag, placeholder; never another flavor's photo.
- Strength examples are not specs: verify every strength per product.
  (Olit 0.35% line-wide claim must still verify per SKU; Geek Bar Mate
  60K blank strength stays blank until verified.)
- Reconcile against reference catalog counts first; report matched /
  live-only / seed-only before inserting. Seed-only kept flagged, not deleted.
- Insert as needs_review / needs_correction with flags; admin queue review;
  publish only on Reddy's word.

## Done when
Counts per brand/series reported, flags listed, photos in storage with
linked URLs (dead URLs flagged), Preview admin queue shows new brands,
customer Explore unchanged until Reddy publishes. Kenna verifies counts
+ spot-checks 5 flavors per brand against source pages.
