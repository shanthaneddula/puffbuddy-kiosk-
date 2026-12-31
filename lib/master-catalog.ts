import { SUPABASE_URL, supabaseHeaders } from "@/config/supabase";
import {
  fetchPublishedCatalog,
  type CatalogFlavor,
  type CatalogVariant,
} from "@/lib/catalog-snapshot";
import { getProductMedia } from "@/lib/product-media";

// Master catalog step 7: Ops decides which products show, with their customer
// names, price, strength and format. The kiosk keeps its own images, specs and
// taste scores, joined through product_links (kiosk_variant_id) or, while links
// are missing, through a conservative name match. Olit Hookalit and TYN keep
// coming from the kiosk database. Enabled only by CATALOG_SOURCE=ops.

export type CatalogSource = "kiosk" | "ops";

export function catalogSource(env: Record<string, string | undefined> = process.env): CatalogSource {
  return env.CATALOG_SOURCE?.trim().toLowerCase() === "ops" ? "ops" : "kiosk";
}

export type MediaCandidate = {
  role: string;
  variant_id: number | null;
  public_url: string | null;
  card_url: string | null;
  width?: number | null;
  height?: number | null;
};

/** One sellable item in the shape the kiosk screen renders (data/catalog.ts Sku). */
export type KioskSku = {
  id: string;
  brand: string;
  series: string;
  flavor_name: string;
  format: "one_piece" | "pod_kit" | "pod_refill" | "hookah_head" | "battery";
  draw_style: "MTL" | "DTL" | "MTL/DTL";
  nicotine_pct: number;
  liquid_ml: number | null;
  battery_mah: number | null;
  coil_ohm: number | null;
  max_puffs: number | null;
  flavor_family: string;
  secondary_note: string;
  cooling_level: number;
  cooling_type: "none" | "ws23" | "mint_menthol" | "mixed";
  sweetness_level: number;
  sourness_level: number;
  profile_source: string;
  in_stock: boolean;
  shelf_slot: string | null;
  price: number | null;
  is_active: boolean;
  formula?: "nicotine" | "nixodine";
  image_url?: string;
  card_image_url?: string;
  variant_id?: number | null;
  media_assets?: MediaCandidate[];
  stock_label?: string | null;
  ops_product_id?: string;
};

export type KioskFlavorRow = {
  id: number;
  name: string;
  status?: string;
  family: string | null;
  tags: string[] | null;
  short_description: string | null;
  sweetness: number | null;
  cooling: number | null;
  sourness: number | null;
  series: { name: string; status?: string; brands: { name: string } | null } | null;
  product_images: MediaCandidate[] | null;
  variants: {
    id: number;
    format: string;
    strength_kind: string;
    nicotine_percent: number | string | null;
    puff_count: number | null;
    price_cents: number | null;
    in_stock: boolean | null;
    stock_qty: number | null;
  }[] | null;
};

export type OpsRow = {
  product_id: string;
  brand: string;
  series: string;
  flavor: string;
  format: "disposable" | "kit" | "pod" | "battery";
  strength_type: "nicotine" | "nicotine_free" | "nixodine" | null;
  strength_percent: number | string | null;
  retail_price_cents: number | null;
  photo_url: string | null;
  kiosk_variant_id: string | null;
  updated_at: string;
};

export type CatalogPayload = {
  source: CatalogSource;
  stale: boolean;
  generated_at: string;
  count: number;
  flavors: CatalogFlavor[];
  skus: KioskSku[];
  meta?: Record<string, unknown>;
};

const PAGE = 1000;
const KIOSK_SELECT =
  "id,name,status,family,tags,short_description,sweetness,cooling,sourness," +
  "series(name,status,brands(name))," +
  "product_images(role,variant_id,public_url,card_url,width,height)," +
  "variants(id,format,strength_kind,nicotine_percent,puff_count,price_cents,in_stock,stock_qty)";

/** Reads every row, page by page, so the 1,000-row response cap cannot truncate. */
export async function fetchAllPages<T>(
  url: string,
  headers: Record<string, string>,
  fetchImpl: typeof fetch = fetch,
): Promise<T[]> {
  const out: T[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const sep = url.includes("?") ? "&" : "?";
    const res = await fetchImpl(`${url}${sep}limit=${PAGE}&offset=${offset}`, {
      headers,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`catalog fetch ${res.status}`);
    const rows = (await res.json()) as T[];
    if (!Array.isArray(rows)) throw new Error("catalog fetch: unexpected body");
    out.push(...rows);
    if (rows.length < PAGE) return out;
  }
}

export function fetchKioskFlavors(fetchImpl: typeof fetch = fetch): Promise<KioskFlavorRow[]> {
  return fetchAllPages<KioskFlavorRow>(
    `${SUPABASE_URL}/rest/v1/flavors?select=${KIOSK_SELECT}&order=id`,
    supabaseHeaders,
    fetchImpl,
  );
}

export async function fetchOpsCatalog(fetchImpl: typeof fetch = fetch): Promise<OpsRow[]> {
  const base = process.env.OPS_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const key = process.env.OPS_SUPABASE_ANON_KEY?.trim();
  if (!base || !key) throw new Error("OPS_SUPABASE_URL / OPS_SUPABASE_ANON_KEY not set");
  const rows = await fetchAllPages<OpsRow>(
    `${base}/rest/v1/catalog_public?select=product_id,brand,series,flavor,format,strength_type,strength_percent,retail_price_cents,photo_url,kiosk_variant_id,updated_at&order=product_id`,
    { apikey: key, Authorization: `Bearer ${key}` },
    fetchImpl,
  );
  if (rows.length === 0) throw new Error("Ops catalog_public returned no products");
  return rows;
}

// ---- Kiosk rows -> Sku, identical to the kiosk screen's own mapping ----

export function familyOf(r: Pick<KioskFlavorRow, "family" | "name" | "tags">): string {
  const t = `${r.family ?? ""} ${r.name} ${(r.tags ?? []).join(" ")}`.toLowerCase();
  if (/mint|menthol|spearmint|wintergreen/.test(t)) return "Mint/Menthol";
  if (/tobacco|cream|donut|cereal|custard|vanilla|cake|cookie|dessert|coffee|chocolate/.test(t)) return "Dessert/Cereal/Cream";
  if (/sour|candy|gummy|beltz|rainbow/.test(t)) return "Candy/Sour";
  if (/soda|slush|lemonade|punch|cola|beverage/.test(t)) return "Slush/Beverage";
  if (/clear/.test(t)) return "Clear";
  return "Fruit";
}

const num = (v: number | string | null | undefined): number | null =>
  v === null || v === undefined || v === "" ? null : Number(v);

export function kioskRowsToSkus(rows: KioskFlavorRow[]): KioskSku[] {
  return rows.flatMap((r) => {
    const media: MediaCandidate[] = (r.product_images ?? []).map((i) => ({
      role: i.role,
      variant_id: i.variant_id,
      public_url: i.public_url,
      card_url: i.card_url,
      width: i.width ?? null,
      height: i.height ?? null,
    }));
    const brand = r.series?.brands?.name ?? "";
    const series = r.series?.name ?? "";
    const vs = r.variants?.length
      ? r.variants
      : [{ id: 0, format: "disposable", strength_kind: "nicotine", nicotine_percent: 5, puff_count: null, price_cents: null, in_stock: null, stock_qty: null }];
    return vs.map((v): KioskSku => ({
      id: `db-${r.id}-${v.id}`,
      brand,
      series,
      flavor_name: r.name,
      format: v.format === "complete_kit" ? "pod_kit" : v.format === "replacement_pod" ? "pod_refill" : "one_piece",
      draw_style: "MTL",
      nicotine_pct: v.nicotine_percent == null ? -1 : Number(v.nicotine_percent),
      liquid_ml: null,
      battery_mah: null,
      coil_ohm: null,
      max_puffs: v.puff_count,
      flavor_family: familyOf(r),
      secondary_note: (r.short_description ?? "").slice(0, 90),
      cooling_level: r.cooling ?? -1,
      cooling_type: /mint|menthol/i.test(r.name) ? "mint_menthol" : "ws23",
      sweetness_level: r.sweetness ?? -1,
      sourness_level: r.sourness ?? -1,
      profile_source: r.sweetness != null || r.cooling != null ? "official_brand" : "name_rule",
      in_stock: true,
      shelf_slot: null,
      price: v.price_cents ? v.price_cents / 100 : null,
      is_active: true,
      stock_label:
        v.stock_qty != null
          ? v.stock_qty <= 0 ? "Out of stock" : v.stock_qty <= 5 ? "Low stock" : "In stock"
          : v.in_stock === true ? "In stock" : v.in_stock === false ? "Out of stock" : null,
      formula: v.strength_kind === "nixodine" ? "nixodine" : "nicotine",
      variant_id: v.id || null,
      media_assets: media,
    }));
  });
}

// ---- Matching Ops products to kiosk flavors ----

/** Case, spaces, hyphens and "&"/"and" are ignored; "+" is kept (Lost Mary uses it). */
export const normFlavor = (s: string): string =>
  s.toLowerCase().replace(/&/g, "and").replace(/[\s\-_]+/g, "");

/** Only spelling errors confirmed earlier; never a different flavor. */
const FLAVOR_ALIASES: Record<string, string> = {
  "pacificsplash": "pacificsplash",
  "pacif icsplash": "pacificsplash",
  "iceymintz": "iceymintz",
  "lceymintz": "iceymintz",
};

const flavorKey = (s: string): string => {
  const n = normFlavor(s);
  const spaced = s.toLowerCase().replace(/&/g, "and").replace(/[\-_]+/g, " ").replace(/\s+/g, " ").trim();
  if (spaced === "pacif ic splash") return "pacificsplash";
  return FLAVOR_ALIASES[n] ?? n;
};

const KIOSK_FORMAT: Record<string, OpsRow["format"] | undefined> = {
  disposable: "disposable",
  complete_kit: "kit",
  replacement_pod: "pod",
  battery: "battery",
};

/** Ops brand + customer series + format -> kiosk series name. */
export function kioskSeriesFor(brand: string, series: string, format: string): string | null {
  if (brand === "Foger" && series === "Switch Pro Battery" && format === "battery") return "Switch Pro";
  if (brand === "Fifty Bar") return series;
  if (brand === "Foger") {
    if (series === "Bit 35K") return "Bit 35K";
    if (series === "Switch Pro" && (format === "kit" || format === "pod")) return "Switch Pro";
    return null;
  }
  if (brand === "Geek Bar") {
    if (series === "Mate 60K") return "MATE 60K";
    return series.toUpperCase();
  }
  if (brand === "Lost Mary") {
    const m: Record<string, string> = {
      "MT15K Turbo": "MT15000 TURBO",
      "MT35K Turbo": "MT35000 TURBO",
      "NERA Fullview 70K": "NERA FULLVIEW",
      "VIZ 55K": "VIZ",
    };
    return m[series] ?? null;
  }
  return null;
}

type KioskVariantRef = {
  flavor: KioskFlavorRow;
  variant: NonNullable<KioskFlavorRow["variants"]>[number];
};

export type MatchStats = {
  ops_products: number;
  linked: number;
  matched_by_name: number;
  unmatched: number;
  kiosk_rows_missing: boolean;
};

function strengthCompatible(o: OpsRow, v: KioskVariantRef["variant"]): boolean {
  if (o.format === "battery") return v.format === "battery";
  const pct = num(v.nicotine_percent);
  if (o.strength_type === "nixodine") return v.strength_kind === "nixodine";
  if (o.strength_type === "nicotine_free") return v.strength_kind === "nicotine_free" || pct === 0;
  if (v.strength_kind === "nixodine" || v.strength_kind === "nicotine_free" || v.strength_kind === "none") return false;
  const want = num(o.strength_percent);
  return pct === null || want === null || Math.abs(pct - want) < 0.001;
}

export function buildOpsSkus(
  ops: OpsRow[],
  kiosk: KioskFlavorRow[] | null,
): { skus: KioskSku[]; flavors: CatalogFlavor[]; stats: MatchStats } {
  const byVariant = new Map<number, KioskVariantRef>();
  const byName = new Map<string, KioskVariantRef[]>();
  for (const f of kiosk ?? []) {
    const brand = f.series?.brands?.name ?? "";
    const series = (f.series?.name ?? "").toLowerCase();
    for (const v of f.variants ?? []) {
      const ref = { flavor: f, variant: v };
      byVariant.set(v.id, ref);
      const fmt = KIOSK_FORMAT[v.format];
      if (!fmt) continue;
      const k = `${brand}|${series}|${fmt}|${flavorKey(f.name)}`;
      byName.set(k, [...(byName.get(k) ?? []), ref]);
    }
  }

  const stats: MatchStats = { ops_products: ops.length, linked: 0, matched_by_name: 0, unmatched: 0, kiosk_rows_missing: kiosk === null };
  const skus: KioskSku[] = [];
  const flavors: CatalogFlavor[] = [];

  for (const o of ops) {
    let ref: KioskVariantRef | undefined;
    const linkedId = o.kiosk_variant_id != null && /^\d+$/.test(o.kiosk_variant_id) ? Number(o.kiosk_variant_id) : null;
    if (linkedId !== null && byVariant.has(linkedId)) {
      ref = byVariant.get(linkedId);
      stats.linked++;
    } else {
      const ks = kioskSeriesFor(o.brand, o.series, o.format);
      const cands = ks
        ? (byName.get(`${o.brand}|${ks.toLowerCase()}|${o.format}|${flavorKey(o.flavor)}`) ?? []).filter((c) =>
            strengthCompatible(o, c.variant),
          )
        : [];
      const published = cands.filter((c) => c.flavor.status === "published");
      const pool = published.length ? published : cands;
      const ids = new Set(pool.map((c) => c.variant.id));
      if (ids.size === 1) {
        ref = pool[0];
        stats.matched_by_name++;
      } else {
        stats.unmatched++;
      }
    }

    const f = ref?.flavor;
    const v = ref?.variant;
    const media: MediaCandidate[] = (f?.product_images ?? []).map((i) => ({
      role: i.role,
      variant_id: i.variant_id,
      public_url: i.public_url,
      card_url: i.card_url,
      width: i.width ?? null,
      height: i.height ?? null,
    }));
    if (!media.some((m) => m.public_url) && o.photo_url?.startsWith("https://")) {
      media.push({ role: "primary", variant_id: null, public_url: o.photo_url, card_url: null });
    }
    const battery = o.format === "battery";
    const pct = battery ? -1 : o.strength_type === "nixodine" ? -1 : o.strength_type === "nicotine_free" ? 0 : num(o.strength_percent) ?? -1;
    const sku: KioskSku = {
      id: f && v ? `db-${f.id}-${v.id}` : `ops-${o.product_id}`,
      brand: o.brand,
      series: o.series,
      flavor_name: o.flavor,
      format: battery ? "battery" : o.format === "kit" ? "pod_kit" : o.format === "pod" ? "pod_refill" : "one_piece",
      draw_style: "MTL",
      nicotine_pct: pct,
      liquid_ml: null,
      battery_mah: null,
      coil_ohm: null,
      max_puffs: v?.puff_count ?? null,
      flavor_family: battery ? "Devices/Accessories" : familyOf({ family: f?.family ?? null, name: o.flavor, tags: f?.tags ?? null }),
      secondary_note: (f?.short_description || (battery ? "Battery only. No pod included." : "")).slice(0, 90),
      cooling_level: battery ? -1 : f?.cooling ?? -1,
      cooling_type: battery ? "none" : /mint|menthol/i.test(o.flavor) ? "mint_menthol" : "ws23",
      sweetness_level: f?.sweetness ?? -1,
      sourness_level: f?.sourness ?? -1,
      profile_source: f && (f.sweetness != null || f.cooling != null) ? "official_brand" : "name_rule",
      in_stock: true,
      shelf_slot: null,
      price: o.retail_price_cents ? o.retail_price_cents / 100 : null,
      is_active: true,
      stock_label:
        v?.stock_qty != null
          ? v.stock_qty <= 0 ? "Out of stock" : v.stock_qty <= 5 ? "Low stock" : "In stock"
          : v?.in_stock === true ? "In stock" : v?.in_stock === false ? "Out of stock" : null,
      formula: o.strength_type === "nixodine" ? "nixodine" : "nicotine",
      variant_id: v?.id ?? null,
      media_assets: media,
      ops_product_id: o.product_id,
    };
    skus.push(sku);

    const variant: CatalogVariant = {
      format: battery ? "battery" : o.format === "kit" ? "complete_kit" : o.format === "pod" ? "replacement_pod" : "disposable",
      strength_kind: battery ? null : o.strength_type,
      nicotine_percent: battery || o.strength_type === "nixodine" ? null : pct,
    };
    flavors.push({
      id: f?.id ?? -1,
      name: o.flavor,
      brand: o.brand,
      series: o.series,
      photo_url:
        media.find((i) => i.role === "primary" && i.variant_id == null && i.public_url)?.public_url ??
        media.find((i) => i.public_url)?.public_url ??
        null,
      variants: [variant],
      ops_product_id: o.product_id,
      retail_price_cents: o.retail_price_cents,
    } as CatalogFlavor);
  }
  return { skus, flavors, stats };
}


/** Customer rule: an Ops product with no picture the kiosk tile can show stays published in Ops but is hidden here. */
export function skuHasKioskImage(sku: KioskSku): boolean {
  return Boolean(getProductMedia({
    brand: sku.brand,
    series: sku.series,
    flavor_name: sku.flavor_name,
    variant_id: sku.variant_id ?? null,
    image_url: sku.image_url,
    card_image_url: sku.card_image_url,
    media_assets: sku.media_assets,
  }, "kiosk-tile").src);
}

export type HiddenNoImage = { brand: string; series: string; count: number };

export function hideOpsProductsWithoutImage(skus: KioskSku[], flavors: CatalogFlavor[]): {
  skus: KioskSku[];
  flavors: CatalogFlavor[];
  hidden: number;
  hidden_by_series: HiddenNoImage[];
} {
  const drop = new Set<string>();
  const bySeries = new Map<string, HiddenNoImage>();
  for (const sku of skus) {
    if (!sku.ops_product_id || skuHasKioskImage(sku)) continue;
    drop.add(sku.ops_product_id);
    const key = sku.brand + "|" + sku.series;
    const row = bySeries.get(key) ?? { brand: sku.brand, series: sku.series, count: 0 };
    row.count++;
    bySeries.set(key, row);
  }
  const opsId = (f: CatalogFlavor) => (f as CatalogFlavor & { ops_product_id?: string }).ops_product_id;
  return {
    skus: skus.filter((s) => !s.ops_product_id || !drop.has(s.ops_product_id)),
    flavors: flavors.filter((f) => {
      const id = opsId(f);
      return !id || !drop.has(id);
    }),
    hidden: drop.size,
    hidden_by_series: [...bySeries.values()].sort((a, b) => a.brand.localeCompare(b.brand) || a.series.localeCompare(b.series)),
  };
}

const KEEP_FROM_KIOSK = new Set(["Olit Hookalit", "TYN"]);

export async function buildOpsPayload(fetchImpl: typeof fetch = fetch): Promise<CatalogPayload> {
  const ops = await fetchOpsCatalog(fetchImpl);
  let kiosk: KioskFlavorRow[] | null = null;
  try {
    kiosk = await fetchKioskFlavors(fetchImpl);
  } catch {
    kiosk = null; // images/specs only; Ops still decides the products
  }
  const built = buildOpsSkus(ops, kiosk);
  const keep = (kiosk ?? []).filter(
    (f) => f.status === "published" && KEEP_FROM_KIOSK.has(f.series?.brands?.name ?? ""),
  );
  const keepSkus = kioskRowsToSkus(keep);
  const keepFlavors: CatalogFlavor[] = keep.map((r) => ({
    id: r.id,
    name: r.name,
    brand: r.series?.brands?.name ?? "Unknown brand",
    series: r.series?.name ?? "Unknown series",
    photo_url:
      r.product_images?.find((i) => i.role === "primary" && i.variant_id == null && i.public_url)?.public_url ??
      r.product_images?.find((i) => i.public_url)?.public_url ??
      null,
    variants: (r.variants ?? []).map((v) => ({
      format: v.format,
      strength_kind: v.strength_kind,
      nicotine_percent: num(v.nicotine_percent),
    })),
  }));
  const visible = hideOpsProductsWithoutImage(built.skus, built.flavors);
  const skus = [...visible.skus, ...keepSkus];
  return {
    source: "ops",
    stale: false,
    generated_at: new Date().toISOString(),
    count: visible.flavors.length + keepFlavors.length,
    flavors: [...visible.flavors, ...keepFlavors],
    skus,
    meta: {
      ...built.stats,
      hidden_no_image: visible.hidden,
      hidden_no_image_by_series: visible.hidden_by_series,
      kiosk_kept_flavors: keep.length,
      kiosk_kept_skus: keepSkus.length,
    },
  };
}

export async function buildKioskPayload(): Promise<CatalogPayload> {
  const flavors = await fetchPublishedCatalog();
  let skus: KioskSku[] = [];
  try {
    skus = kioskRowsToSkus((await fetchKioskFlavors()).filter((f) => f.status === "published"));
  } catch {
    skus = [];
  }
  return { source: "kiosk", stale: false, generated_at: new Date().toISOString(), count: flavors.length, flavors, skus };
}

// ---- Last good catalog (per server instance) ----

let lastGood: CatalogPayload | null = null;
export function rememberGood(p: CatalogPayload) {
  lastGood = p;
}
export function lastGoodCatalog(): CatalogPayload | null {
  return lastGood;
}
export function resetLastGoodForTests() {
  lastGood = null;
}

/** Ops mode: fresh Ops catalog, else the last good one, else null. Never sample products. */
export async function loadOpsWithFallback(
  build: () => Promise<CatalogPayload> = () => buildOpsPayload(),
): Promise<CatalogPayload | null> {
  try {
    const fresh = await build();
    rememberGood(fresh);
    return fresh;
  } catch {
    const cached = lastGoodCatalog();
    if (!cached) return null;
    const visible = hideOpsProductsWithoutImage(cached.skus, cached.flavors);
    return {
      ...cached,
      stale: true,
      skus: visible.skus,
      flavors: visible.flavors,
      count: Math.max(0, cached.count - visible.hidden),
    };
  }
}
