# Agent Handoff — PuffBuddy Kiosk (updated 2026-12-19)

Read this first. It is the crucial state; chat history is not needed.

## Owner rules (Reddy)
- Ask, do not assume. State assumptions, get approval before acting.
- Board/mock first for UI unless owner names the build. Preview branch per
  milestone. Merge to production ONLY on owner's explicit tap.
- Never invent ratings/specs/taste notes/photos. Missing photo =
  placeholder, never another flavor's photo.
- Sweet/Ice meters: manufacturer score only; no meter if none; never
  name-guess; no staff scoring.
- Price/stock hidden unless admin shows. Show price defaults Hidden.
- Cleanup: never delete without owner's word; report + options first.
- Updates in chat, no email. Do not say sorry; state what broke/changed.
- Customer-shoes design: if a first user can't get it, fix it.
  Big things first, then small issues.

## Repos / URLs
- Repo: shanthaneddula/puffbuddy-kiosk-
- Production: https://puffbuddy-kiosk-new.vercel.app (tracks main)
- Dev branch: dev/admin-review-db
- Preview: https://puffbuddy-kios-git-bc79ff-shanthan-kumar-reddy-eddulas-projects.vercel.app/kiosk
- Local copy: ~/workspace/puffbuddy-kiosk/screen3-local-build (not a git
  checkout; push via github push-files snapshot, UTF-8 only, paths
  manifest outside source, record commit SHA)

## Product
Next.js + Tailwind + TypeScript. Landscape iPad 7, arm's-length UI,
disposable vapes only, no accounts/login/payment, 100dvh zero vertical
scroll, brand in one config, kiosk routes isolated.
Layers: 0 attract + 21+ gate, 1 explore/filter, 2 Compare/Counter dock,
3 product detail + compare matrix, 4 admin (PIN, review, settings).
Brand tap -> series cards -> flavors. Search scoped to selection with
context heading. Paging Prev/Next. Kit/Pod variant chips.

## Data (Supabase)
- Project puffbuddy-kiosk, ref rapykxwzejkkvjaqezui, free, us-east-1.
  Token in Secure Vault via custom.supabase connector; helpers
  ~/workspace/custom-connectors/custom.supabase/bin/
  (supabase_mgmt.py, publish_kiosk.py). Never commit service key/token;
  anon key in config/supabase.ts is publishable. RLS public-read +
  admin_reviews inserts for signed-in admins only (D-016, once the
  2026-12-30 migration is applied).
- Hierarchy Brand -> Series -> Flavor tile -> Variant (strength x format).
  Tables: brands, series, flavors, variants, product_images,
  search_aliases, admin_reviews, admin_settings, unmet_requests,
  product_search view.
- Photos: files in public bucket product-images; DB stores our copy URL
  (public_url) + source_image_url as proof. Linking = download, upload
  to our bucket, point DB at our copy.
- Customer Explore reads status=published; seed catalog fallback.
  Admin review reads DB; decisions audit to admin_reviews + localStorage.
  Publish/archive currently DB step by agent on owner's word
  (in-kiosk publish button not built).

## Catalog state 2026-12-18
- Published 648: Fifty Bar 162, Foger 129, Geek Bar 187
  (PULSE/PULSE X/PULSE 2/PULSE X 2/MATE 60K), Lost Mary 112
  (MT15000/VIZ/NERA FULLVIEW/MT35000 TURBO), Olit Hookalit 58.
- Admin review: reserve 657 (Geek 370, Lost Mary 287 incl NIC SALTS 21
  never customer) + TYN 50 (50K 26, Pro 50K 24). Archived 31.
- Master catalog idea: one DB, each future client publishes subset.
- Strengths: Fifty Silver 2%, Nixodine not-nicotine, Foger 0% pods,
  Olit 0.35% working (box check pending), Mate 60K blank — never assume.
- Photos: most published have photos; gaps are placeholders
  (MT35000 5/47, NERA kit 10/25, TYN Pro 13/24, TYN 50K 1/26,
  Olit Plus generic only). Daytrip Distro (daytripdistro.com) has
  per-flavor images: Lost Mary 35K/NERA, Geek Pulse lines, TYN Pro.
- Descriptions mostly missing for Geek/Lost (manufacturers publish
  none per-flavor); never write taste copy as fact.

## Admin / Settings
Lock -> email + 6-digit code sign-in (D-016, 2026-12-30; setup in
README). The PIN and its gate setting are gone; PIN notes in the dated
sections below are history.
Review queue + Settings: attract, Explore rows, show/hide price,
idle reset, bulk price by brand (localStorage
puffbuddy.bulkPrices). Settings/bulk price are per-device, not synced.

## CSS + AI-readable catalog (2026-12-19, owner-approved, Preview)
- Old dark theme deleted from globals.css (lime, .kiosk-shell etc,
  zero .tsx uses; orientation guard + reduced-motion kept).
  Design tokens in :root: --ink/--muted/--faint/--accent/--surface/
  --border/--radius-card; hard-coded colors replaced mechanically,
  visual result identical. Body/:root now light.
- /catalog (server-rendered HTML, brand>series list) and /api/catalog
  (JSON) expose published flavors read-only for AI fetchers that
  cannot run the client-rendered kiosk. lib/catalog-snapshot.ts,
  anon-key public read, no writes, kiosk behavior unchanged.
  Share /catalog link with AIs, /kiosk with humans.

## Queued fixes A/B/C (owner approved + built 2026-12-19)
A. No seed flash: cards/counts show Loading until DB resolves; seed
   fallback only on DB failure. Wrong PIN error cleared on open/back/reset.
B. Back from series grid -> that brand's series list; filters popover
   Done button; Clear-all keeps brand/series context.
C. Card derivatives: 748/750 published primaries resized 360px webp
   (-card.webp in bucket, card_url/thumbnail_url; ~158MB -> ~5MB);
   tiles/series/compare/counter use card_url, detail original.
   2 TYN Pro images unidentifiable by PIL (Peach Bull, Strawberry
   Cereal Donut) keep original as card. Tile Compare/Added + Details
   labels, dot row removed, counter remove 44px, Explore cards
   vertically centered (empty middle reduced).

## Verify checklist for any change
1. npm run build passes (lint: no explicit any).
2. Push dev branch only; wait Vercel Preview Ready.
3. Walk: attract -> 21+ -> brand -> series -> grid -> detail close ->
   compare 2 -> counter list -> search -> lock PIN -> settings.
4. Report branch, commit SHA, Preview link, counts, limitations.
   Production untouched unless owner tap.

## Photo scrape + merge to live (2026-12-19, owner-approved)
- VaperDudes (retailer, unwatermarked): TYN 50K photos 27/28 flavors
  (Mango Pina Colada still missing; its site image was a Watermelon
  file, not linked), TYN Pro 26/27 (Sour Cherry Soda missing).
  New review flavors: Clear + Tropical Gush (50K), Clear Blue/Green/
  Red (Pro). TYN total 55 in admin review, none published.
- LostMaryDirect (retailer, not manufacturer; watermark + warning
  box cropped out: right 17% + bottom 14%, product centered;
  review_flags watermark_source): MT35000 published photos 42/47
  (missing Juicy Peach, Mexico Mango, Polar Mint, Sour Apple Ice,
  Strawberry Banana), NERA published 20/25 (5 combo tiles missing),
  plus 14 new NERA flavors/combos in admin review with photos.
- Published total unchanged 648. Photos are copies in Supabase
  bucket product-images; source URLs recorded on product_images.
- Owner approved Preview then live: dev/admin-review-db merged to
  main via PR (see git history); production /kiosk + public /catalog.

## Publish gaps + fixes live (2026-12-19, owner-approved)
- Published TYN 55 (50K 28 + Pro 27) + 14 NERA Dec-19 additions;
  audit rows in admin_reviews. Published total 648 -> 717
  (Lost Mary 126, TYN 55). Reserve 657 stays review for other clients.

## Admin PIN disabled live (2026-12-19, Reddy)
Reddy asked to disable the password/PIN screen until he says restore,
for usability testing — on production/live too ("On the production.
Or live remove it"). ADMIN_PIN_DISABLED=true in
components/kiosk/KioskExperience.tsx; lock opens admin/settings
directly, no PIN. PIN code kept intact; restore = set flag false
(one line), push dev, merge. Until restore, admin is open to anyone
with the link/iPad — owner-accepted for testing.

## Price + stock toggles (2026-12-19, Reddy: "Put the price stock, I'll enable and disable")
- Settings: Show price + NEW Show stock, both Hidden/Shown, default
  Hidden, per-device localStorage (exploreSettings). Owner toggles.
- Price shown on tile/detail/compare (— if missing)/counter + counter
  total of known prices (notes ask-staff count). Bulk price scopes:
  series > brand > All brands > catalog price_cents; Settings lists
  current overrides with per-entry clear; brand list incl TYN +
  "Olit Hookalit" (old "Olit" key never matched).
- DB price coverage 2026-12-19: 289/717 published flavors priced
  (Fifty 162/162, Olit 58/58, TYN 55/55, Lost Mary 14/126,
  Foger 0/129, Geek 0/187). Reddy to send prices for the rest.
- Stock: variants.in_stock/stock_qty exist but ALL null (0 non-null).
  Show stock therefore reads "Ask staff" everywhere until owner
  supplies stock data. Never invent stock. Mapping when data lands:
  qty<=0 Out, qty<=5 Low, else In; in_stock bool fallback.
- Change PIN hidden while ADMIN_PIN_DISABLED (anyone could set PIN).
- Admin review queue fixed: counts/visible memos missed `items` dep
  (stale bundled 322) + PostgREST 1000 cap vs 1405 flavors. Now
  paginated fetch all, Published filter added, default Needs
  correction, "Showing 60 of N". Live: published 717,
  needs_correction 657 reserve, needs_review 0, archived 31.
- Reddy shop prices applied to DB 2026-12-19 (published variants,
  audit rows admin_reviews price_update): Geek PULSE/PULSE X $20,
  PULSE 2/PULSE X 2/MATE 60K $25; Lost Mary MT35000/NERA $25;
  Foger Switch Pro kit $25 pod $20; Fifty all $20; Olit Pro 60K
  $21.99, Plus 100K $27.99; TYN 50K/Pro $20. Unpriced (null):
  Foger Bit 35K, Lost Mary MT15000 TURBO + VIZ. Olit Tarot 40K
  ($18.99) + Mega 200K ($33.99) still carry retailer prices, owner
  price pending. Show price default Hidden; Reddy enables.

## UI build A–J (2026-12-19, Reddy decisions; local, coordinator pushes)
- Multi-select tray (N selected + Review selection), tile Add/Selected +
  icon compare, detail/compare add-remove consistent, toast on add/remove.
  Review -> Confirm -> "Selected for counter" + 4-digit pickup code,
  Add another / Start over. Selection+code in localStorage
  (puffbuddy.pickup.v1, 2h expiry, same kiosk only); "Have a pickup
  code?" on attract + Explore idle restores (via 21+ gate from attract).
  Idle/session reset keeps saved code for recovery; Start over clears it.
- Brand tap goes straight to grid; series chips row (All + series w/
  counts) above grid, series-card screen removed. Active filter chips
  with x + result count in same chip bar. One pagination model:
  Showing X–Y of Z + Prev/Next (search-bar count pill removed).
  Filter panel sticky Clear all (keeps brand/series) + Show X flavors;
  zero-count pills disabled incl. brand; 0.35% strength bucket;
  strength sublabels (Nixodine/0% explained); Fruit displays "Fruity".
- Tile: flavor dominant, strength pill near title (e.g. 5% nicotine ·
  25k), price/stock row no ellipsis ("Price & stock: ask staff" when
  both unknown), selected green border + check badge. 5-col, 100dvh.
- Detail key facts (strength/puffs/format/series/price/stock/profile,
  battery/liquid when present), deduped note, next-step microcopy.
  Compare rows price/stock/puffs/strength/format/series/profile
  (+battery/liquid/scores when present), differing rows highlighted.
- Idle "Still there?" warning last 15s with countdown, tap extends;
  counter/confirmation idle = max(3x base, 120s).
- Attract whole-screen tappable, PuffBuddy name + nicotine warning
  visible; 21+ Yes filled accent; mood count badges, filled active
  Mood/Brand tab; brand cards flavors/series/strength range; secondary
  text darkened (--muted/--faint).
- Settings: Show price + Show stock default Shown on fresh device
  (stored prefs respected); stock reads "Ask staff" until data lands.
  PIN gate On/Off setting (exploreSettings.pinGate, default Off =
  lock opens admin directly, current state); Change PIN only when On.
  ADMIN_PIN_DISABLED flag removed.
- Photo skeleton while loading; typo-correction notice ("Showing
  matches for X"); empty state Clear search / Clear filters / Browse all.
- Seed-fallback fix: compare/counter lookup used optional chain that
  returned nothing when DB absent; now (dbCatalog ?? []) concat seed.

## Production fixes 2026-12-19 (merge 29dbb6f follow-up, Reddy approved)
- Show price/stock: fresh device defaults Shown/Shown (stock "Ask
  staff"). One-time settings v2 migration: stored pre-v2 Hidden prefs
  flip to Shown once and persist settingsVersion=2; explicit Hidden
  toggles after migration are respected.
- Tile layout: image container absolutely bounded inside flex visual
  area (overflow hidden, object-fit contain), header/footer reserved
  flex-none with z-index, strength pill wraps (no ellipsis), two-line
  name space reserved. Counter review Remove x fixed 44px button /
  18px icon (was inheriting 64px list-image svg height).
- Pickup code: confirmation saves selection+code synchronously;
  Start over clears tray only, saved code survives for restore (2h).

## Reddy iPad feedback fixes 2026-12-19 (Preview then live)
- Blue overuse removed: --accent now ink; primary buttons black,
  +Add ink outline, links ink, active chips neutral. Selected stays green.
- Brand/mood cards: ONE horizontal-scroll row, never wrap (6 brands
  swipe sideways). Search idle position lowered clear of Mood/Brand
  toggle at iPad sizes.
- Flavor finding: "Find a flavor" family chips (Berry/Mango/Mint/
  Watermelon/Blue Razz/Peach/Strawberry/Ice with counts) on Explore
  idle + results chipbar, one tap sets search. A-Z order within
  mood/brand/series (diversify-first-screen removed); search exact/
  starts-with flavor still ranks first.
- Compare: highlight only cells differing from majority value (three
  $20 plain, $15 highlighted), Series row dropped (in eyebrow),
  aligned row heights, note clamped 3 lines, Add pill normal size
  aligned bottom via .compare-actions.
- Figma connected 2026-12-19 (free tier; owner asked cost — no money
  spent). Canva also connected.

## Full-screen main layout 2026-12-19 (Reddy: opening screen looked half)
- Root cause: mood row has 4 visible cards in prod (Hookah zero hidden)
  at fixed 188px min-width = ~77% width, left-aligned, dead bottom.
- Explore idle now fills 1024x768: cards flex-grow to span full
  container width when fewer (4 moods stretch), horizontal-scroll with
  next-card peek when more (6 brands); card height fills to near
  bottom (321px at 1024x768), no dead bottom quarter. Search wider
  (720px) and clear above flavor chips (11px gap measured).
- Attract wider: headline clamp to 80px, carousel full width 972px,
  items 152px, taller stage. One-row scroll, ink primaries, flavor
  chips, 100dvh no vertical scroll unchanged. PIN Off / price-stock
  Shown defaults unchanged.
- Follow-up same day: search pill was absolute and overlapped the
  Find-a-flavor chips on Reddy's iPad. Idle search is now in-flow
  (flex order header/heading/search/chips/toggle/cards), structural
  no-overlap at any width; results search still absolute in header.
  Flavor row: 44px chips, 8px gaps, aligned label, horizontal scroll.

## Approved fixes bundle 2026-12-19 (Preview then live, Reddy decisions)
- Attract: fixed carousel stage (300px max, scaled center + shadow +
  brand label clear CTA); stack label -> CTA -> helper -> compact
  warning -> pickup link. Age gate: warning above Yes/No (adjacent).
- Find-a-flavor chips ONLY on Home discovery (removed from results
  grid); right-edge fade + end padding, no clipping.
- Mood: Light 0%/2% replaced by Mint / Menthol (family/name grouping,
  82 published); strength stays in Filters (0%/2%/0.35%/Nixodine).
  Mood cards descriptor + examples line, balanced 318px height.
- Brand: ONE row horizontal scroll (Reddy rejected 3x2), compact
  letter, TYN peeks as scroll cue.
- Tile taste snippet: 1-line, only when DB short_description exists
  (347/717 published have one; Reddy will supply more); blank honest,
  no invented copy, tile height fixed.
- Admin Settings: carousel preview contained clear of panel/sliders;
  admin screen scrolls vertically, Idle/PIN/Bulk price reachable.

## Inline-expansion prototype 2026-12-19 (PREVIEW ONLY, not live)
- Reddy mock adapted: tile tap expands in place span-2, fixed height,
  page size 9 (5x2), FLIP 520ms cubic-bezier(0.22,1,0.36,1), siblings
  dim .88, tap another collapses/expands, variant chips w/ variant
  price, black Add (not blue), compare + collapse, selected green +
  next-step microcopy, profile/puffs/format/strength facts.
- Descriptions DB-only (blank = "No flavor description yet — ask
  staff"); mock copy not used. Detail modal code kept, reversible.
- DO NOT merge to main until Reddy taps after seeing Preview.

## Clear/X navigation bug fix 2026-12-19 (Reddy iPad, live)
- Clearing query / Clear all / removing last context chip returns
  Home discovery (Mood/Brand), never stranded all-717 grid.
- Search X: inside brand/mood context returns that context grid,
  otherwise Home; never attract/age gate. Search focus alone no
  longer opens all-flavors grid. Clear all enabled for query-only.

## Grid Home navigation 2026-12-19 (Reddy iPad, live + Preview)
- Reddy in product grid: "From here i dont have an option to go
  anywhere" — only chip X / search X existed, hidden meanings.
- Persistent explicit "← Home" button (>=44px) in grid header plus
  logo tap = Home, from any grid (mood/brand/search/flavor chip).
  Returns Mood/Brand discovery; selection tray + compare preserved.
- Chip X / search X keep clear/X behavior above. Shipped live via
  PR off main (no prototype code), same change carried into
  dev/admin-review-db so Preview prototype has it. Inline-expansion
  prototype still PREVIEW ONLY, not merged to live.

## Unified shadow + labeled icons 2026-12-19 (Reddy, live + Preview)
- Reddy: all buttons/icons same shadow; icon-only controls need a
  description (he/customer may mistake button vs icon).
- One token --shadow-soft (search-bar shadow: 0 8px 30px
  rgba(0,0,0,.10),0 1px 3px rgba(0,0,0,.05)) on pills, primary/
  secondary, icon buttons, chips, Home, tray, pagination, Add/
  Compare, Filters, Admin lock, Close. Colors unchanged.
- Visible labels: tile Compare, search Clear + Filters, lock =
  "Admin", detail/compare/selection Close, expanded Close,
  counter Remove, toast Close. Aria-label + title kept.
- Scope only this; X-dead/glide/Berry-count untouched.
- Selected/active = green only everywhere (tiles/chips/variant/compare/filters/toggle), no blue; primary/text ink = graphite #2c2c2e (lighter Apple black).
- CORRECTION same day: selected/active = graphite #2c2c2e fill, white check/text, graphite border. NO green, NO blue selected anywhere.

## Verified-failures fix 2026-12-19 (Reddy, live + Preview)
- Search Clear (X) hidden when query empty (was dead in brand/mood
  grid); shown only with text, Filters remains. Test all contexts.
- Family chip counts = searchGroups grid counts (same matching):
  Berry 207, Mango 38, Mint 96, Watermelon 67, Blue Razz 19,
  Peach 49, Strawberry 97, Ice 98 (717 published, 2026-12-19).
  Old name-only counts (Berry 181 etc) were wrong.
- Chip bar separated: "Series" label + white series chips | divider |
  "Filters" label + graphite removable active chips + result count.
  Same row/height budget.
- Idle: "Still there?" 15s countdown verified in grid (warn ~30s of
  45s base, tap extends); overlay z90 above modals/toast. Selection
  or compare present = longer idle max(3x base,120s), not only
  counter modal (verified: no reset/warn at 50s with selection).
- Toast bottom-center above pager/tray (bottom 88px), no overlap.
- Search glide restored: results search animates up from Home
  position (transform, .55s, reduced-motion off); idle search stays
  in-flow above flavor row, no overlap.
- CORRECTION icon-only (Reddy): Compare/Clear/Filters/Admin/Close/
  Remove and Prev/Next pager are ICON ONLY, no visible words;
  aria-label/title kept, >=44px, shared shadow. Text buttons
  (+Add/Home/Review/Selected/Showing X-Y of Z) keep words. This
  supersedes the labeled-icons entry above.

## Flavor row brand-only + search FLIP glide 2026-12-19 (Reddy, live + Preview)
- Flavor-family row REMOVED from Home mood/brand discovery, search
  results and mood grid. It shows ONLY inside a selected brand grid,
  labeled "Flavor", single horizontal-scroll row above Series |
  Filters. Counts are scoped to current brand/series/strength/mood
  filters (same searchGroups matching), so chip count = grid count
  after tapping. Tapping the active flavor chip clears back to the
  brand grid, never Home.
- Search glide root cause: idle search was in-flow, results search
  absolute with a keyframe starting only 118px from final plus
  instant width/content swap — read as a jump, not a glide, and
  focus alone did nothing. Now true FLIP: same DOM node measured at
  its Home rect on focus/typing (also mood/brand card tap and Home
  return), animated 550ms cubic-bezier(.22,.61,.36,1) to the header
  rect (transform + width/height), hero/cards fade while docked,
  spacer holds layout, blur-empty glides back, reduced-motion off.
- Icon-only, graphite selected (no green/blue), shared shadow,
  Home nav, Clear X hidden when empty all unchanged.

## Mate 60K kit/pod (2026-12-19, Reddy $25 kit / $20 pod)
- Added replacement_pod variants for all 22 published Mate flavors
  at $20.00; complete_kit stays $25.00. Strength blank
  (manufacturer-unpublished, never 0%), stock null = Ask staff.
  Variants published 854 -> 876, flavors unchanged 717.
- Manufacturer pod PNGs (geekbar.com MATE-60K) cropped to pod only
  (score text + flavor banner removed), copies in product-images
  bucket replacement_pod-primary.png + -card.webp, variant-level
  product_images, 22 variant_add audit rows.
- UI: variant-level image overrides flavor primary per variant
  (also fixes Foger kit/pod photos); unknown strength shows
  "Strength not published", chips read Kit $25 / Pod $20, kit default.

## Detail X + compare/selected + tile photo 2026-12-20 (Reddy iPad)
- Product detail X moved from floating middle-top above title to
  top-right corner of modal card (absolute 16/16, 44px icon-only,
  shared shadow). Body top padding keeps title clear.
- Compare/selected confusion fixed: Add-selected and compare-icon
  sets were separate (2 selected, Compare said "add 1 more"; photo
  3 selected / Compare (2)). Now if compare set <2 and >=2 selected,
  tray shows enabled "Compare selected (N)" (cap 4, "of M" if more)
  opening compare of the selection; compare set >=2 (scale icons)
  takes precedence labeled "Compare (M)" beside distinct
  "N selected". Removing selection updates count live.
- Tile photo strip fixed (code, no data change): visual was
  flex:1/min-height:0 absorbing all fixed rows (30px seed, ~0 with
  Kit/Pod chips at 1024x768 tile 254px). Compact title/pill, snippet
  + redundant strength pill hidden on variant-chips tiles (chips
  label strength + Kit/Pod), chips one row 44px, visual reserved
  48-62px, landscape lifestyle photos object-fit:cover in tile
  (portrait contain; detail/compare unchanged).

## Spec implementation 2026-12-20 (Reddy-approved)
Reddy decisions: Home ghost/light separate from PuffBuddy logo anchor;
compare cap configurable Settings 3/4 default 3, cap toast; visible
small lock, PIN toggle unchanged. Hierarchy: solid dark only Review
selection; selected/active soft tint #eef2f6 + 1.5px charcoal border,
no green/blue (supersedes graphite fill). Series segmented tabs,
active filters conditional + Clear all, filtered counts, flavor fade.
Variant preview decoupled from committed SKU: stepper qty, both
Kit/Pod addable with check dot + "+ Add Pod/Kit". Compare flavor-level
(group key), Kit/Pod toggle per column, icon top-left 48px.
Idle: browse 90s direct attract; selection/compare warn 60s +
15s Still browsing Keep/Start over; Review/pickup 150s; reset clears
selection/compare/search/filters/page/21+ gate. Tray Clear.
Touch hardening CSS. Pickup Back to browse. Pickup code still
same-iPad localStorage 2h — backend staff lookup NOT built, next work.

## Exact deletion 2026-12-20 (Reddy)
Home button removed from results/search screen (logo tap remains);
Filters label removed, active-chips row only when a filter is active;
result count moved beside pagination (nowrap, never clips).
Duplicate CSS for header/chipbar/resultcount consolidated at file end.

## Grid 10 + expansion removed 2026-12-20 (Reddy exact edits)
Rows=2 capacity 9->10 (5x2 full, Showing 1-10, zero empty slots).
Inline tile expansion removed both variants: card tap opens detail
modal. Duplicate ex-resultcount beside pager removed. Unknown-strength
badge "Strength not published" shortened to "Ask staff".

## Filter collapse 2026-12-20 (Reddy exact list)
Capacity rows1=5, rows2=10. Expansion code grep 0. One series-only
row below search (scroll padding + right fade, 0-count series hidden,
segmented tabs); Flavor/Strength/active filters + Clear all moved
into filter-slider drawer, count badge on slider, drawer counts
scoped, 0-count options hidden. Kit/Pod pills label only (no price);
unpublished-strength card badge shows puffs/format or Check strength,
never Ask staff twice.

## Unified search bar + series names only 2026-12-20 (Reddy screenshots)
Search box in Lost Mary grid is the style everywhere: same white
pill, magnifier, placeholder, sliders icon + active badge visible
Home and Brand/Mood grid, same 54px height/border/shadow; only
position/width animate on glide. Focus ring subtle 1.5px, no thick
outline. Drawer opens from Home sliders too; Show goes to results.
Series tabs show names only (no VIZ 20 / MT35000 TURBO 47 counts);
counts remain in drawer + Showing. 0-count series still hidden.

## CSS/state consolidation 2026-12-20 (Reddy list)
- globals.css: duplicate .ex-tile/.ex-comparebtn/.ex-eyebrow/
  .ex-tile h2/.ex-strengthpill/.ex-visual/.ex-pager/.ex-searchbar
  overrides consolidated to one authoritative block at file end
  (rows 1/2/3 + max-height:700 budgets); stray `ode,` selector
  removed; compare icon single top-left 48px; DeviceArt bounded
  contain/center in .ex-visual, compare/counter auto resets kept.
- Tokens single :root: --accent #2c2c2e, --selected #1f2937,
  --selected-tint #eef2f6, --primary #111827 (Review dark only;
  selected soft tint + charcoal; no green/blue).
- Search same style everywhere (Lost Mary grid bar): 54px,
  sliders+badge both states, subtle 1.5px focus ring.
- Series tabs show names only, no counts.
- Idle countdown ticks setIdleWarn each second; counter modal
  lookups from grouped catalog (seed fallback only in seed mode);
  unused toggle helper removed; detail/compare/counter/pickup
  role=dialog aria-modal + Escape closes topmost.

## Strength wording 2026-12-20 (Reddy correction)
Geek Bar pct-0 = 0% nicotine (PULSE 2 / PULSE X 2, 10 flavors);
Foger Switch Pro pct-0 name-labeled 0% (5 flavors). Both use the
single 0% chip/badge. Duplicate Nicotine-free chip removed: audit
of 717 published found no other pct-0 product and no source saying
"no nicotine" (Nixodine remains separate formula). Search phrases
no nic / nicotine free / zero nic / zero / 0% map to 0% filter.

## Tile photo consistency, step 1 (2026-12-21, owner pick A) - PATCH, not yet on a Preview
Scope: images in the Explore tile only. No data, schema, or grid change
(2 rows x 5 = 10 tiles/page unchanged; tile and photo-box sizes unchanged).
- **Real kiosk viewport is 1080x790 CSS px** (owner, 2026-12-21: iPad
  Home Screen / Guided Access landscape with the status bar visible;
  layout.tsx has appleWebApp capable + statusBarStyle "default").
  Cross-check: first-row tile is about 287px in the owner screenshot,
  which matches a 790px-tall viewport (810 would give about 298px). This
  is derived from the screenshot, not read from the device
  (window.innerHeight). Do not size against 1080x810 or 1024x768.
- **Series tabs are on in production** (e.g. All Foger | Bit 35K |
  Switch Pro; All Lost Mary | MT15000 TURBO | ...). Measure with the tab
  row present.
- **Before step 1, 0c6933c clipped tile photos on every tile type**,
  including Foger Switch Pro (Kit/Pod row, no pill/snippet) and Foger Bit
  35K (pill + snippet), not just Lost Mary: devices were cut flat at the
  bottom by the Kit/Pod row or the price row.
- **The "photo room" fix (0c6933c, 2026-12-20) landed, but `contain` did
  not actually resolve until the `.device-wrap` change.** `.device-wrap`
  is `display:grid` with an auto row, so `height:100%` / `max-height:100%`
  on the photo never resolved: the image sized from its width and
  `overflow:hidden` cropped it. `object-fit:contain` in the CSS was never
  the problem and adding more of it would not have helped. Fix:
  `grid-template-columns/rows:minmax(0,1fr)` on `.ex-visual .device-wrap`
  only (detail, compare, counter untouched). Lesson: verify tile photos
  by rendering a tall portrait test image and checking the `<img>` box
  equals the `.ex-visual` box; do not trust the CSS text.
- **Correction to the 2026-12-20 entry above:** "landscape lifestyle
  photos object-fit:cover in tile" is NOT in the CSS. The misleading
  comment near line 761 was corrected in this patch. Banners display
  whole but small (about 82-88px tall at 1080 wide) under contain.
  Cover-fill is a separate owner decision and was not added. No
  mix-blend-mode was added either.
- Base-aligned photos (`object-position:center bottom`, scoped to
  `.ex-visual .device-wrap .m1-photo`, 3-class specificity to beat the
  later `.device-wrap .m1-photo` rule).
- Tile photo box has a soft family tint (`tintBg()`, TINT colour at 14%
  alpha, inline style on `.ex-visual`). Limit: it only shows around
  transparent cutouts and letterbox gaps; photos with an opaque white
  background still show a white rectangle on the tint until cleanup.
- Placeholder (`DeviceArt` SVG) no longer prints the brand name. This
  also applies to detail, compare and counter placeholders.
- **Measured at 1080x790 with series tabs, real 2-line titles** (static
  Chromium harness on the real globals.css, Arial instead of Geist,
  synthetic photos; 9 of 10 names wrap to 2 lines, a 1-line title adds
  about 19px of box):
    - Lost Mary-style (pill + snippet): box 167x95
    - Foger Switch Pro (Kit/Pod row): box 167x92
    - Foger Bit 35K (pill + snippet): box 167x95
  After the fix the whole device is visible: 43x95 / 60x92 / 67x95 for
  assumed photo aspects 0.45 / 0.65 / 0.70 (real aspects not measured).
  Before: image box 167x371 / 257 / 238 clipped to the same boxes.
  Heads-up: devices are now complete but small (about 60px wide); the
  owner screenshot reads about 86-88px for the Switch Pro box, so treat
  the real box as roughly 86-95px. Whether step 1 alone is enough is an
  owner call.
- Not verified: `npm run build` and lint (no node_modules in the
  authoring environment), a real Vercel Preview, real photo aspect
  ratios, the real viewport from the device.
- Still pending (step 2, audit, read-only): the four photo-type names
  (primary / disposable-primary / disposable-box / replacement_pod-primary)
  and whether Fifty Bar box shots are used as tile photos.

## Shared product-media system + v1 classifier (2026-12-21, dev/tile-photo-consistency)
Step 1 (`ea9c29c`) verified on real iPad Guided Access (1080x790); Step 2
read-only audit of all 717 published flavors / 926 `product_images` rows
found a 5th stem (`complete_kit-primary`) and a code bug where `toSkus`
matched `variant_id` without checking `role === "primary"`, causing 141
of 142 dual-row Fifty Bar tiles to render `disposable-box` (unresized
320/500/1254px device+box pairs) instead of their existing 360px
`disposable-primary` single-device shots.

- **Media model (gold-standard DB untouched; read-only in code):**
  `source asset (product_images)` -> `image_kind` -> `surface profile` ->
  single resolver [`getProductMedia(product, surface)`](lib/product-media.ts)
  + one `<ProductImage>` ([components/kiosk/ProductImage.tsx](components/kiosk/ProductImage.tsx)).
  Pure TypeScript resolver in `lib/product-media.ts` (no React/DOM imports)
  so future surfaces (inventory, website, POS) share the exact same path.
  All four kiosk surfaces (`kiosk-tile`, `product-page-hero`, `compare`,
  `counter`) now render through `<ProductImage>`.
- **Deterministic selection precedence:**
  1. Variant image with `role === "primary"` (and usable URL)
  2. Variant image with `role === "box"` (and usable URL)
  3. Flavor primary (`variant_id == null && role === "primary"`, else any
     `role === "primary"`)
  4. Placeholder (`DeviceArt` brandless SVG)
  Effect: 141 Fifty Bar tiles switch from `disposable-box` (~90px box+device)
  to single-device `disposable-primary` (~40-48px subject, 360px card
  derivative). Only `Fifty Bar · X Fruitia · Spearmint` (null primary URL)
  remains on `disposable-box`.
- **In-code `image_kind` classifier (v1, read-only dry-run on all 926 rows):**
  Classifies from `role` / `stem` / `series` / `aspect` (and refines with
  runtime `naturalWidth`/`naturalHeight` on `onLoad` so `PULSE 2` / `PULSE X 2`
  2.31 banners upgrade from `colored_card` -> `banner`). Honors a future
  owner-curated `product_images.image_kind` column ahead of v1 heuristics.
  Dry-run across 926 rows (with real aspect): `white_card` 480, `packshot` 160,
  `cutout` 117, `colored_card` 111, `banner` 52, `placeholder` 6 (4 null URLs +
  2 broken TYN Pro HTML-as-JPG). Across 717 default Explore tiles: `white_card`
  390, `cutout` 117, `colored_card` 89, `banner` 52, `placeholder` 50,
  `packshot` 19. 98.8% match (915/926) against pixel audit; 11 documented v1
  edge cases (6 opaque-white PNGs in Geek Bar PULSE, 5 transparent Clear/Tobacco
  `.webp`s in TYN Pro 50K) resolve cleanly once curated `image_kind` lands.
- **Surface profiles in code (`getSurfaceProfile` + `globals.css`):**
  - `kiosk-tile`: `cutout` -> contain + base-align (`center bottom`) + neutral
    backdrop (`--tile-media-bg: #fff`); `packshot` -> contain + baseline +
    neutral backdrop; `white_card` / `colored_card` -> contain + centered on
    neutral backdrop (family tint removed from `.ex-visual` for now);
    `banner` -> contain + centered (cover-fill held).
  - `product-page-hero`: full `public_url`, contain, centered, no tint.
  - `compare` / `counter`: card derivative, contain, centered, no tint.
- **Data-collection items flagged for owner (NOT modified in this commit):**
  - **2 broken HTML-as-JPG URLs** (trigger `onError` -> placeholder):
    `TYN · TYN Pro 50K · Peach Bull` and `Strawberry Cereal Donut` (12 KB HTML
    pages stored under `primary.jpg`).
  - **48 missing-image tiles** (47 flavors with 0 `product_images` rows +
    `Fifty Bar · Texas Edition · Cool Mint` with null URLs): Olit Plus 100K (15),
    Fifty Bar DVRT (8), Olit Pro 60K (6), Olit 40K Tarot (4), Fifty Bar Nixodine
    (3), Fifty Bar Silver (2), Foger Bit 35K (2), Lost Mary NERA (2), and 1 each
    in Fifty Bar Mini, Texas Edition, Foger Switch Pro, Olit Mega 200K, TYN 50K,
    TYN Pro 50K. Plus `Fifty Bar · X Fruitia · Spearmint` (null primary, box only).
- **Open owner decisions:**
  1. **Banner `object-fit: cover`** on the 52 Geek Bar landscape tiles
     (`MATE 60K` 1.41, `PULSE 2` / `PULSE X 2` 2.31) — held on `contain`.
  2. **Returning family tint per `image_kind`** (e.g. `cutout` only) vs keeping
     neutral white backdrop everywhere.
  3. **Owner-curated `product_images.image_kind` column** (`cutout | packshot |
     white_card | colored_card | banner | placeholder`) so DB replaces v1
     heuristics (and resolves the 11 edge cases).
  4. **Dedicated tile asset role** (e.g. `role = "tile"` or cropped single-device
     assets for `colored_card` series like Lost Mary VIZ / MT15000 and trimmed
     cutouts for Olit Pro 60K / Lost Mary MT35000).

## Media model v1.1 + full surface unification (2026-12-21, dev/tile-photo-consistency)
Live iPad check (1080x790) verified `fb79576` (Fifty Bar single-device primaries
on neutral white backdrop). This commit completes surface unification and adds
toggleable v2 per-kind tile profiles without mutating `data/catalog.ts`, DB, or
storage assets.

- **Pipeline (unchanged gold-standard data):**
  `source asset (product_images)` -> `image_kind` -> `surface profile` ->
  single resolver [`getProductMedia(product, surface)`](lib/product-media.ts) ->
  one [`<ProductImage>`](components/kiosk/ProductImage.tsx) component.
  Grep across `app/`, `components/`, `config/`, `lib/` confirms **zero** raw
  `<img>` or `backgroundImage` product usages remain outside `ProductImage.tsx`.
- **Unified surfaces (6 profiles in `lib/product-media.ts`):**
  - `kiosk-tile` (Explore cards + identical Explore grid behind filter drawer):
    - `cutout` / `packshot`: `contain` + `center bottom` + neutral `#fff` backdrop (unchanged).
    - `white_card`: `contain` + `center` + neutral `#fff` backdrop (unchanged).
    - `colored_card` (89 tiles: Lost Mary VIZ 55k, MT15000 50/20 vertical cards incl.
      `BAJA SPLASH`/`BERRY BURST`/`BANANA CAKE`, MT35000 0.53, NERA 0.68, Geek Bar
      PULSE 2/X 2 portrait, MATE 60K pod): governed by single toggle constant
      `TILE_CARD_FIT` (`"contain-zoom"` at `TILE_CARD_ZOOM = 1.16`, `center 45%`;
      instant 1-line revert to `"contain"`). Trims only redundant header/footer
      bars (+35% visual area) without clipping any device or brand label (visual
      eval proved `cover` at `center 38%` amputates portrait devices).
    - `banner`: governed by single toggle constant `TILE_BANNER_FIT` (`"cover"`,
      `center`) applied **only** to landscape banners (`aspect > 1.3`: 22 Geek Bar
      MATE 60K water-splash photo banners incl. `Amazon Lemonade`/`Blue Razz Ice` +
      30 Geek Bar PULSE 2/X 2 2.31 banners). The 3 text-heavy Lost Mary NERA
      FULLVIEW spec/infographic cards (`Baja Splash`, `Strawberry Watermelon`,
      `Pineapple Coconut`, 70000/800mAh black-pill text block) classify as
      non-landscape `banner` and **always stay `contain`** (never cropped).
  - `product-page-hero`: full `public_url`, `contain`, `center`, no tint.
  - `compare` / `counter`: card derivative, `contain`, `center`, no tint.
  - `attract` (Settings + Layer 0 [`AttractCarousel`](components/kiosk/AttractCarousel.tsx)):
    `contain`, `center bottom`, no tint, `eager`, preserves cover-flow dim/highlight
    animation, Hookah DTL thin device, and Fifty Bar side-slot dimming.
  - `review-detail` ([`AdminReview`](components/kiosk/AdminReview.tsx) detail primary & box,
    plus `counter`-profile list thumbnails): `contain`, `center`, no tint, full
    `public_url`; explicit `"No photo"` badges preserved when null.
- **Deterministic selection & tie-break:**
  Precedence stays strictly `variant primary -> variant box -> flavor primary ->
  placeholder` (never overrides role order). Added safe same-`(role, variant_id)`
  `image_kind` tie-break (`cutout > white_card > colored_card > packshot > banner`).
  Dry-run across all 717 published flavors found **0** duplicate `(role, variant_id)`
  pairs (0 unintended URL changes; 112 Kit/Pod tiles swap cleanly on variant toggle).
  Foger dry-run confirmed `Switch Pro · Baja Splash` is a magnetic 2-piece kit
  (`complete_kit-primary`, 360x360), not a cardboard box; narrower width vs
  `Bit 35K · Banana Taffy Freeze` is physical hardware shape.
- **Owner data-collection CSV:**
  Added [`docs/media-data-collection.csv`](docs/media-data-collection.csv) (179 rows):
  all 51 prior items (2 broken TYN Pro HTML-as-JPG, 1 null-primary Fifty Bar
  `Spearmint`, 48 missing-image tiles) + newly observed Lost Mary spec cards (3),
  vertical marketing cards (25), VIZ/NERA narrow colored cards (30), NERA pod-kit
  pairs (11), Geek Bar landscape photo/promo banners (52), and Foger wide-subject
  / kit-vs-bottle notes (7). None modified in this commit.
- **Open owner decisions:**
  1. Keep `TILE_BANNER_FIT = "cover"` on the 52 Geek Bar landscape banners or flip to `"contain"`.
  2. Keep `TILE_CARD_FIT = "contain-zoom"` (1.16x) on `colored_card` or revert to `"contain"`.
  3. Whether to return soft family tint per `image_kind` (e.g. `cutout` only) vs keep neutral white.
  4. Owner-curated `product_images.image_kind` DB column (`cutout | packshot | white_card | colored_card | banner | placeholder`) + dedicated tile asset role (`role = "tile"`) for spec/colored cards.


