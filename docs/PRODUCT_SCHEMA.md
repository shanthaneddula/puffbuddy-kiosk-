# PuffBuddy Product Schema — Final v1 (reference)

Date: 2026-12-16 · For Reddy's reference · Kiosk product database (customer-facing)
Status: Kenna's final proposed schema. Not yet built into kiosk code — board/reference only until Reddy says build.

## The one idea that makes everything work

**Flavor = the tile the customer sees. Variant = the strength you stock.**

- Berry Bliss at 5% and Berry Bliss at 0% is **one flavor, two variants** — one tile, strength chips on the tile.
- Shared device specs (puffs, battery, mL) live **once on the series**, not copied onto every flavor.
- Strength lives on the variant, never on the flavor.

## Rules baked in

1. **Verified strengths only:** 5% · 2% · 0% · Nixodine · Nicotine-free · Hookah DTL (0.35% / 0.6% per product, verify each). No 4% / 3% / 1% unless a real product in the catalog is verified to have it.
2. **No invented ratings or specs.** Sweetness / cooling / sourness are 0–3 and always carry a source: `manufacturer`, `house_tasting`, `name_rule`, or `draft`. Draft never displays as fact.
3. **Price / stock / shelf** are stored but hidden by default; admin toggles decide if customers see them.
4. **Wholesale is a separate system.** Supplier prices, orders, and counts belong to the inventory prototype. The kiosk links to it only by `barcode` / `sku` on the variant.
5. **No customer accounts, no payment** fields anywhere in this schema.

## Tables (7 + 1 search view)

### 1. `brands`
| Field | Type | Required | Notes |
|---|---|---|---|
| id | bigint PK | yes | |
| name | text | yes | Geek Bar, Lost Mary, Foger, Fifty Bar, Olit, Starbuzz |
| slug | text unique | yes | `geek-bar` |
| logo_url | text | no | |
| sort_order | int | yes | Brand-card order on Explore |
| is_active | boolean | yes | Hide a brand without deleting it |

### 2. `series` — device line under a brand; shared specs live here once
| Field | Type | Required | Notes |
|---|---|---|---|
| id | bigint PK | yes | |
| brand_id | FK → brands | yes | |
| name | text | yes | Pulse, Pulse X, MT15000 Turbo, Bit 35K, 20K, Hookalit 60K |
| slug | text | yes | Unique within brand |
| format | text | yes | `disposable` (only format for now) |
| draw_style | text | yes | `MTL` or `DTL` (Hookah = DTL) |
| puff_count | int | no | Verify vs manufacturer/wholesaler before display |
| liquid_ml | numeric | no | Verify |
| battery_mah | int | no | Verify |
| coil_type | text | no | Verify |
| charging | text | no | e.g. USB-C, verify |
| display_type | text | no | Screen / indicator / none, verify |
| spec_source | text | yes | `manufacturer` / `wholesaler` / `draft` |
| verified_at | timestamptz | no | When specs were last checked |
| image_url | text | no | Series hero image |
| sort_order | int | yes | |
| is_active | boolean | yes | |

### 3. `flavors` — the big list; one row = one customer tile
| Field | Type | Required | Notes |
|---|---|---|---|
| id | bigint PK | yes | |
| series_id | FK → series | yes | |
| name | text | yes | Berry Bliss, Blue Razz Ice, Miami Mint |
| slug | text | yes | Unique within series |
| family | text | yes | One main family: berry, citrus, mint, dessert, tropical, tobacco, drink, candy |
| tags | text[] | no | Extra filter words: `["fruity","light-ice"]` |
| opening | text | no | Taste, first puff (Foger style, short) |
| middle | text | no | Taste, middle |
| finish | text | no | Taste, finish / aftertaste |
| good_for | text | no | One honest line |
| skip_if | text | no | One honest line |
| sweetness | smallint 0–3 | no | House/manufacturer score, never silent-invented |
| cooling | smallint 0–3 | no | 0 none · 1 light · 2 icy · 3 extra icy |
| sourness | smallint 0–3 | no | |
| cooling_type | text | no | `none` / `light` / `ice` / `extra_icy` / `mint` |
| profile_source | text | yes | `manufacturer` / `house_tasting` / `name_rule` / `draft` |
| dot_colors | text[] | no | Flavor dots on tile, hex values |
| image_url | text | no | Flavor photo; missing photo = placeholder, never a wrong photo |
| sort_order | int | yes | |
| is_active | boolean | yes | |

### 4. `variants` — flavor × strength; the thing you actually stock
| Field | Type | Required | Notes |
|---|---|---|---|
| id | bigint PK | yes | |
| flavor_id | FK → flavors | yes | |
| strength_kind | text | yes | `nicotine` / `nixodine` / `nicotine_free` |
| nicotine_percent | numeric(4,2) | conditional | 5.00 / 2.00 / 0.00 / 0.35 / 0.60; null for Nixodine (do not fake a %) |
| nicotine_mg_ml | numeric | no | 5% = 50 mg/mL; verify on label |
| price_cents | int | no | Hidden unless admin shows price |
| in_stock | boolean | yes | Hidden unless admin shows stock |
| stock_qty | int | no | Optional; inventory system is the truth |
| shelf_slot | text | no | Hidden unless admin shows shelf |
| barcode | text unique | no | Link to inventory / scanner |
| sku | text | no | Link to inventory |
| image_url | text | no | Only if this strength's photo differs from the flavor photo |
| is_active | boolean | yes | |

Unique rule: one variant per (flavor, strength_kind, nicotine_percent) — duplicates are impossible.

### 5. `search_aliases` — customer words → catalog words
| Field | Type | Notes |
|---|---|---|
| term | text PK | What the customer types: `razz`, `50mg`, `shisha`, `no nic`, `cold` |
| maps_to | text | What it means: `raspberry`, `5%`, `hookah`, `0% + nixodine`, `cooling >= 2` |
| kind | text | `flavor_word` / `strength` / `draw_style` / `cooling` |

Seed examples: razz→raspberry · 50mg→5% · 20mg→2% · shisha/hookah→DTL · no nic / zero→0% + nicotine-free · cold/freeze/icy→cooling 2–3 · sweet→sweetness 2–3.

### 6. `admin_settings`
| Field | Type | Notes |
|---|---|---|
| key | text PK | `show_price`, `show_stock`, `show_shelf`, `explore_rows`, `idle_reset_seconds`, attract settings |
| value | jsonb | All show_* default `false` |

### 7. `unmet_requests` — every search miss becomes an order idea
| Field | Type | Notes |
|---|---|---|
| id | bigint PK | |
| query | text | What they typed / asked for |
| filters | jsonb | Strength/family active at the time |
| created_at | timestamptz | |
| status | text | `new` / `ordered` / `stocked` / `declined` |

### View: `product_search` (not a table — built from the tables above)
One row per flavor, joining brand + series + flavor, with its active variants rolled up:
`brand_name, series_name, flavor_name, family, tags, sweetness, cooling, strengths[] (e.g. ["5%","0%"]), any_in_stock, image_url, search_text`
where `search_text` = lowercased brand + series + flavor + family + tags + taste words. Search and filters read only this view — fast and consistent.

## How search stays accurate

1. Normalize: lowercase, trim, expand aliases (`razz` → raspberry, `50mg` → 5%).
2. Rank: exact flavor name → flavor starts-with → whole word in flavor → brand/series match → tag/taste-word match. Forgiving spelling (one wrong letter still matches).
3. Group by flavor: one tile per flavor, strengths as chips. This is what fixes "berry = 187 tiles."
4. Brand-diverse first screen: don't show 10 tiles of one brand when other brands match.
5. Honest count always: "10 of 187 — keep typing or tap Filters."
6. Filters narrow by strength (verified ladder only), family, brand, series, cooling, sweetness — each with a live count.
7. Zero results → offer "Request it" → writes to `unmet_requests`.

---

## Empty template — fill this to add ONE product

Copy, fill every line you know, write `verify` where you don't. Blank is honest; guessed is not.

```text
BRAND
  name:            ____________________   (existing brand? just pick it)
SERIES
  name:            ____________________   (existing series? just pick it)
  draw_style:      MTL / DTL
  puff_count:      __________  (verify)
  liquid_ml:       __________  (verify)
  battery_mah:     __________  (verify)
  charging:        __________  (verify)
  display_type:    __________  (verify)
FLAVOR  (the tile)
  name:            ____________________
  family:          berry / citrus / mint / dessert / tropical / tobacco / drink / candy
  tags:            [ __________, __________ ]
  opening:         ____________________
  middle:          ____________________
  finish:          ____________________
  good_for:        ____________________
  skip_if:         ____________________
  sweetness 0-3:   ____    cooling 0-3: ____    sourness 0-3: ____
  cooling_type:    none / light / ice / extra_icy / mint
  profile_source:  manufacturer / house_tasting / name_rule / draft
  photo:           __________  (file/link, or "missing")
VARIANT  (repeat this block once per strength you stock)
  strength_kind:   nicotine / nixodine / nicotine_free
  nicotine_%:      ______   (5 / 2 / 0 / 0.35 / 0.6 — verified only)
  price:           ______   (hidden unless admin shows it)
  in_stock:        yes / no
  shelf_slot:      ______
  barcode:         ____________  (scan it)
```

Same template as data (empty JSON):

```json
{
  "brand":  { "name": "" },
  "series": { "name": "", "draw_style": "MTL", "puff_count": null,
              "liquid_ml": null, "battery_mah": null, "charging": null,
              "display_type": null, "spec_source": "draft" },
  "flavor": { "name": "", "family": "", "tags": [],
              "opening": "", "middle": "", "finish": "",
              "good_for": "", "skip_if": "",
              "sweetness": null, "cooling": null, "sourness": null,
              "cooling_type": "", "profile_source": "draft",
              "image_url": null },
  "variants": [
    { "strength_kind": "nicotine", "nicotine_percent": null,
      "price_cents": null, "in_stock": true, "shelf_slot": null,
      "barcode": null }
  ]
}
```

---

## Filled example — Geek Bar · Pulse · Berry Bliss

From the Explore screen in Reddy's 2026-12-16 screenshot (tile reads "GEEK BAR · PULSE / Berry Bliss / 5% · Light ice").
Taste text and meters below are **example draft values to show how the form is filled** — replace with house tasting / manufacturer data before customers see them. Series specs are left `null` = verify, not guessed.

Rows it creates:

```text
brands:   id=1   name="Geek Bar"        slug="geek-bar"
series:   id=10  brand_id=1  name="Pulse"  draw_style="MTL"
                 puff_count=null  liquid_ml=null  battery_mah=null
                 spec_source="draft"        ← verify, then fill + set verified_at
flavors:  id=100 series_id=10  name="Berry Bliss"  family="berry"
                 tags=["fruity","light-ice"]
                 sweetness=2  cooling=1  sourness=1   cooling_type="light"
                 profile_source="draft"     ← example scores, not catalog truth
                 opening/middle/finish = draft example text, replace after tasting
variants: id=1000 flavor_id=100  strength_kind="nicotine"
                 nicotine_percent=5.00  nicotine_mg_ml=50
                 price_cents=null (hidden)  in_stock=true
                 shelf_slot=null  barcode=null (scan to link inventory)
```

Same example as data:

```json
{
  "brand":  { "name": "Geek Bar" },
  "series": { "name": "Pulse", "draw_style": "MTL", "puff_count": null,
              "liquid_ml": null, "battery_mah": null, "charging": null,
              "display_type": null, "spec_source": "draft" },
  "flavor": { "name": "Berry Bliss", "family": "berry",
              "tags": ["fruity", "light-ice"],
              "opening": "(draft example) mixed berries up front",
              "middle": "(draft example) soft berry sweetness",
              "finish": "(draft example) light cool finish",
              "good_for": "(draft example) berry fans who want gentle ice",
              "skip_if": "(draft example) you want extra-icy or mint",
              "sweetness": 2, "cooling": 1, "sourness": 1,
              "cooling_type": "light", "profile_source": "draft",
              "image_url": null },
  "variants": [
    { "strength_kind": "nicotine", "nicotine_percent": 5.00,
      "nicotine_mg_ml": 50, "price_cents": null, "in_stock": true,
      "shelf_slot": null, "barcode": null }
  ]
}
```

If Berry Bliss later arrives in 0%, you add **one more variant row** (`strength_kind="nicotine_free"`, `nicotine_percent=0`) — no new flavor, no duplicate tile. The tile gains a "0%" chip.

## Adding a product, step by step

1. Pick the brand (create it only if it's truly new).
2. Pick the series under that brand (create + verify specs only if new).
3. Add the flavor: name, family, tags, meters + source, photo.
4. Add one variant per strength you actually stock; scan barcode to link inventory.
5. Search it on the board/kiosk the way a customer would ("berry", "razz", "50mg") — if it doesn't surface in the first screen, fix tags/aliases, not the customer.

## Still to verify before this becomes live data

- Actual strength list across the real catalog (confirm no other % exists).
- Series specs per brand/series vs manufacturer/wholesaler.
- Meters/taste text source per flavor (house tasting vs manufacturer).
- Photo coverage (missing photos stay placeholders until sourced).
