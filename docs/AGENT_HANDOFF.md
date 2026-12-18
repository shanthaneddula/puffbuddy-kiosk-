# PuffBuddy Kiosk — Agent Handoff (2026-12-17)

Purpose: a new agent can pick this up, do assigned work, and Kenna/Reddy can verify.

## Owner rules (Reddy)
- Ask, don't assume. State assumptions, get approval. Every repo write/commit/merge needs Reddy's yes. Production merge only on his explicit tap.
- Board/mock first for UI, Preview branch per milestone, production tracks main.
- Never invent ratings/specs/photos. Missing photo = placeholder. Price/stock hidden unless admin shows.
- Customer-shoes design: if a first user can't get it, fix it.

## Repos / URLs
- Repo: shanthaneddula/puffbuddy-kiosk- ; production https://puffbuddy-kiosk-new.vercel.app (main)
- Dev branch: dev/admin-review-db ; Preview https://puffbuddy-kios-git-bc79ff-shanthan-kumar-reddy-eddulas-projects.vercel.app/kiosk
- Local build copy: ~/workspace/puffbuddy-kiosk/screen3-local-build (not a git checkout; push via github push-files snapshot, UTF-8 only, paths manifest outside source, record commit SHA)

## Data (Supabase)
- Project puffbuddy-kiosk, ref rapykxwzejkkvjaqezui, free, us-east-1. Token in Secure Vault via custom.supabase connector; helpers ~/workspace/custom-connectors/custom.supabase/bin/ (supabase_mgmt.py, publish_kiosk.py). Never commit service key/token; anon key in config/supabase.ts is publishable, RLS public-read + insert-only admin_reviews.
- Hierarchy Brand -> Series -> Flavor tile -> Variant (strength x format). Tables: brands, series, flavors, variants, product_images, search_aliases, admin_reviews, admin_settings, unmet_requests, product_search view.
- State 2026-12-17: 291 published (Fifty Bar 162 live + Foger 129), 31 archived (30 seed-only not-on-live-site + battery). 449/509 photos in public bucket product-images; 76 flavors no primary photo (placeholder, owner-approved for now), 33 no description.
- Strengths verified: Fifty Silver 2%, Nixodine 20 not-nicotine, Foger 0% pods x5, rest 5%. Mate 60K blank — never assume.
- Customer Explore reads status=published from DB, seed catalog fallback. Admin review queue reads DB, decisions audit to admin_reviews + localStorage.

## Built (Preview, verified 2026-12-17)
Attract carousel, 21+ gate, Explore mood/brand cards (stocked brands only), live typo search, filters, paging Prev/Next, Kit/Pod chips, product detail (close X, specs, compare/counter), Compare matrix, Counter list sheet, admin PIN gate (default in code, change in Settings; PIN stored per-iPad localStorage puffbuddy.adminPin; owner PIN set by owner on device, never in repo/docs), Settings (attract, rows, show/hide price, idle, PIN change, bulk price by brand localStorage puffbuddy.bulkPrices).

## Open calls (owner)
- Sweet/Ice meters: currently name-guessed draft. Recommendation hide where unscored, staff-score top sellers. Awaiting owner call.
- Geek Bar / Lost Mary / Olit catalogs: load or keep hidden. Unanswered.
- Photo re-collect for 60 dead URLs: deferred, placeholders approved.
- Merge dev/admin-review-db to production: NOT yet, corrections first.

## Verify checklist for any change
1. npm run build passes (lint: no explicit any).
2. Push dev branch only; wait Vercel Preview Ready.
3. Walk: attract -> 21+ -> search berry (pager) -> brand tab -> detail close -> compare 2 -> counter list -> lock PIN -> settings.
4. Report branch, commit SHA, Preview link, counts, limitations. Production untouched unless owner tap.
