import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Sku } from "@/data/catalog";
import { variantLabel } from "@/lib/catalog-snapshot";
import { matchesMood, matchesStrength, MOODS, STRENGTH_FILTERS } from "@/components/kiosk/explore-search";
import {
  buildOpsSkus,
  catalogSource,
  fetchAllPages,
  hideOpsProductsWithoutImage,
  kioskRowsToSkus,
  loadOpsWithFallback,
  normFlavor,
  resetLastGoodForTests,
  type KioskFlavorRow,
  type OpsRow,
} from "@/lib/master-catalog";

const flavor = (over: Partial<KioskFlavorRow> & { id: number; name: string }, brand: string, series: string): KioskFlavorRow => ({
  status: "published",
  family: null,
  tags: null,
  short_description: "desc",
  sweetness: 2,
  cooling: 1,
  sourness: null,
  series: { name: series, brands: { name: brand } },
  product_images: [{ role: "primary", variant_id: null, public_url: "https://img/" + over.id, card_url: null }],
  variants: [],
  ...over,
});
const variant = (id: number, format: string, kind = "nicotine", pct: number | null = 5) => ({
  id, format, strength_kind: kind, nicotine_percent: pct, puff_count: 1000, price_cents: 9999, in_stock: null, stock_qty: null,
});
const ops = (over: Partial<OpsRow> & { product_id: string }): OpsRow => ({
  brand: "Geek Bar", series: "Pulse", flavor: "Mint", format: "disposable",
  strength_type: "nicotine", strength_percent: 5, retail_price_cents: 2000,
  photo_url: null, kiosk_variant_id: null, updated_at: "2026-12-30T00:00:00Z",
  ...over,
});

describe("flag", () => {
  it("defaults to the kiosk source", () => {
    expect(catalogSource({})).toBe("kiosk");
    expect(catalogSource({ CATALOG_SOURCE: "" })).toBe("kiosk");
    expect(catalogSource({ CATALOG_SOURCE: "kiosk" })).toBe("kiosk");
    expect(catalogSource({ CATALOG_SOURCE: "ops" })).toBe("ops");
    expect(catalogSource({ CATALOG_SOURCE: " OPS " })).toBe("ops");
  });
});

describe("mapping", () => {
  const kiosk: KioskFlavorRow[] = [
    flavor({ id: 10, name: "Mint", variants: [variant(100, "disposable")] }, "Geek Bar", "PULSE"),
    flavor({ id: 11, name: "Pacif ic Splash", variants: [variant(110, "complete_kit", "nicotine", null)] }, "Geek Bar", "MATE 60K"),
    flavor({ id: 12, name: "Blue Razz Ice", variants: [variant(120, "disposable", "nicotine", null), variant(121, "disposable", "nicotine_free", 0)] }, "Geek Bar", "PULSE 2"),
    flavor({ id: 13, name: "Miami Mint", variants: [variant(130, "disposable", "nic_salt", 5), variant(131, "disposable", "nic_salt", 2)] }, "Lost Mary", "MT15000 TURBO"),
    flavor({ id: 14, name: "Pod Mint", variants: [variant(140, "replacement_pod")] }, "Foger", "Switch Pro"),
    flavor({ id: 15, name: "Pod Mint", variants: [variant(150, "complete_kit")] }, "Foger", "Switch Pro"),
    flavor({ id: 16, name: "Old One", status: "archived", variants: [variant(160, "disposable")] }, "Fifty Bar", "V2"),
  ];

  it("uses Ops names, price, strength and format, and keeps the kiosk id and images", () => {
    const { skus, stats } = buildOpsSkus([ops({ product_id: "a", flavor: "Mint", retail_price_cents: 2000 })], kiosk);
    expect(stats).toMatchObject({ matched_by_name: 1, unmatched: 0 });
    expect(skus[0]).toMatchObject({
      id: "db-10-100", brand: "Geek Bar", series: "Pulse", flavor_name: "Mint",
      format: "one_piece", nicotine_pct: 5, price: 20, variant_id: 100,
    });
    expect(skus[0].media_assets?.[0].public_url).toBe("https://img/10");
    expect(skus[0].sweetness_level).toBe(2);
  });

  it("matches the known kiosk typo and maps kit/pod formats", () => {
    const { skus } = buildOpsSkus([
      ops({ product_id: "b", series: "Mate 60K", flavor: "Pacific Splash", format: "kit", retail_price_cents: 2500 }),
      ops({ product_id: "c", brand: "Foger", series: "Switch Pro", flavor: "Pod Mint", format: "pod" }),
      ops({ product_id: "d", brand: "Foger", series: "Switch Pro", flavor: "Pod Mint", format: "kit" }),
    ], kiosk);
    expect(skus.map((s) => [s.id, s.format])).toEqual([
      ["db-11-110", "pod_kit"], ["db-14-140", "pod_refill"], ["db-15-150", "pod_kit"],
    ]);
  });

  it("picks the variant whose strength matches Ops", () => {
    const { skus } = buildOpsSkus([
      ops({ product_id: "e", series: "Pulse 2", flavor: "Blue Razz Ice" }),
      ops({ product_id: "f", series: "Pulse 2", flavor: "Blue Razz Ice", strength_type: "nicotine_free", strength_percent: 0 }),
      ops({ product_id: "g", brand: "Lost Mary", series: "MT15K Turbo", flavor: "Miami Mint" }),
    ], kiosk);
    expect(skus.map((s) => s.variant_id)).toEqual([120, 121, 130]);
    expect(skus[1].nicotine_pct).toBe(0);
  });

  it("prefers an explicit kiosk_variant_id link", () => {
    const { skus, stats } = buildOpsSkus([ops({ product_id: "h", flavor: "Something else", kiosk_variant_id: "100" })], kiosk);
    expect(stats.linked).toBe(1);
    expect(skus[0].variant_id).toBe(100);
  });

  it("still shows an unmatched Ops product, with an ops id and the Ops photo", () => {
    const { skus, stats } = buildOpsSkus([
      ops({ product_id: "i", flavor: "No Such Flavor", photo_url: "https://ops/photo.webp" }),
      ops({ product_id: "j", brand: "Fifty Bar", series: "Nixodine", flavor: "Mint", strength_type: "nixodine", strength_percent: null }),
    ], kiosk);
    expect(stats.unmatched).toBe(2);
    expect(skus[0]).toMatchObject({ id: "ops-i", variant_id: null, price: 20 });
    expect(skus[0].media_assets?.[0].public_url).toBe("https://ops/photo.webp");
    expect(skus[1]).toMatchObject({ formula: "nixodine", nicotine_pct: -1 });
  });

  it("can use an archived kiosk row for images when nothing published matches", () => {
    const { skus } = buildOpsSkus([ops({ product_id: "k", brand: "Fifty Bar", series: "V2", flavor: "Old One" })], kiosk);
    expect(skus[0].variant_id).toBe(160);
  });

  it("normalizes spacing, hyphens and ampersands but keeps plus signs", () => {
    expect(normFlavor("B-Burst")).toBe(normFlavor("B Burst"));
    expect(normFlavor("Pink & Blue")).toBe(normFlavor("Pink and Blue"));
    expect(normFlavor("Strawberry+")).not.toBe(normFlavor("Strawberry"));
  });

  it("maps kiosk rows like the kiosk screen does", () => {
    const skus = kioskRowsToSkus([kiosk[0]]);
    expect(skus[0]).toMatchObject({ id: "db-10-100", brand: "Geek Bar", series: "PULSE", price: 99.99, nicotine_pct: 5 });
  });
});

describe("paging", () => {
  it("reads past the 1,000-row cap", async () => {
    const all = Array.from({ length: 2300 }, (_, i) => ({ i }));
    const calls: string[] = [];
    const fake = vi.fn(async (url: string) => {
      calls.push(url);
      const u = new URL(url);
      const off = Number(u.searchParams.get("offset"));
      const lim = Number(u.searchParams.get("limit"));
      return new Response(JSON.stringify(all.slice(off, off + lim)), { status: 200 });
    }) as unknown as typeof fetch;
    const rows = await fetchAllPages("https://x/rest/v1/t?select=i", {}, fake);
    expect(rows.length).toBe(2300);
    expect(calls.length).toBe(3);
  });
});

describe("fallback", () => {
  beforeEach(() => resetLastGoodForTests());
  afterEach(() => resetLastGoodForTests());
  const good = { source: "ops" as const, stale: false, generated_at: "t", count: 1, flavors: [], skus: [{ id: "x" }] as never };

  it("returns fresh data and remembers it", async () => {
    const p = await loadOpsWithFallback(async () => good);
    expect(p).toEqual(good);
  });

  it("serves the last good catalog when Ops fails", async () => {
    await loadOpsWithFallback(async () => good);
    const p = await loadOpsWithFallback(async () => { throw new Error("down"); });
    expect(p).toMatchObject({ stale: true, count: 1 });
  });

  it("returns nothing (never samples) when Ops fails and there is no last good catalog", async () => {
    const p = await loadOpsWithFallback(async () => { throw new Error("down"); });
    expect(p).toBeNull();
  });
});

describe("/api/catalog", () => {
  const realFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = realFetch;
    delete process.env.CATALOG_SOURCE;
    resetLastGoodForTests();
    vi.resetModules();
  });

  it("flag off: same response shape as before, from the kiosk database", async () => {
    delete process.env.CATALOG_SOURCE;
    const urls: string[] = [];
    globalThis.fetch = vi.fn(async (url: string) => {
      urls.push(String(url));
      if (String(url).includes("status=eq.published"))
        return new Response(JSON.stringify([{ id: 1, name: "Mint", series: { name: "PULSE", brands: { name: "Geek Bar" } }, product_images: [], variants: [] }]));
      return new Response(JSON.stringify([]));
    }) as unknown as typeof fetch;
    const { GET } = await import("@/app/api/catalog/route");
    const res = await GET();
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(Object.keys(body).sort()).toEqual(["count", "flavors", "generated_at"]);
    expect(body.count).toBe(1);
    expect(urls.every((u) => u.includes("rapykxwzejkkvjaqezui"))).toBe(true);
  });

  it("flag on: serves Ops products plus Olit Hookalit and TYN from the kiosk", async () => {
    process.env.CATALOG_SOURCE = "ops";
    process.env.OPS_SUPABASE_URL = "https://wnznfynyfqagmyynjvcp.supabase.co";
    process.env.OPS_SUPABASE_ANON_KEY = "public";
    globalThis.fetch = vi.fn(async (url: string) => {
      const u = String(url);
      if (u.includes("catalog_public"))
        return new Response(JSON.stringify(u.includes("offset=0") ? [ops({ product_id: "a" })] : []));
      if (u.includes("rapykxwzejkkvjaqezui"))
        return new Response(JSON.stringify(u.includes("offset=0") ? [
          flavor({ id: 10, name: "Mint", variants: [variant(100, "disposable")] }, "Geek Bar", "PULSE"),
          flavor({ id: 20, name: "Love 66", variants: [variant(200, "disposable")] }, "Olit Hookalit", "Hookalit Pro 60K"),
          flavor({ id: 21, name: "Hidden", status: "archived", variants: [variant(210, "disposable")] }, "TYN", "TYN 50K"),
          flavor({ id: 22, name: "Kiosk only", variants: [variant(220, "disposable")] }, "Lost Mary", "MT15000 TURBO"),
        ] : []));
      return new Response("no", { status: 500 });
    }) as unknown as typeof fetch;
    const { GET } = await import("@/app/api/catalog/route");
    const res = await GET();
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.source).toBe("ops");
    expect(body.skus.map((s: { id: string }) => s.id)).toEqual(["db-10-100", "db-20-200"]);
    expect(body.skus[0].price).toBe(20);
  });

  it("flag on: 503 with source ops when Ops fails and nothing was saved", async () => {
    process.env.CATALOG_SOURCE = "ops";
    globalThis.fetch = vi.fn(async () => new Response("down", { status: 500 })) as unknown as typeof fetch;
    const { GET } = await import("@/app/api/catalog/route");
    const res = await GET();
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ source: "ops" });
  });
});

describe("images required", () => {
  it("hides an Ops product with no kiosk picture and keeps one that has a picture", () => {
    const built = buildOpsSkus([
      ops({ product_id: "pic", flavor: "Mint" }),
      ops({ product_id: "none", flavor: "No Such Flavor" }),
    ], [
      flavor({ id: 10, name: "Mint", variants: [variant(100, "disposable")] }, "Geek Bar", "PULSE"),
    ]);
    const shown = hideOpsProductsWithoutImage(built.skus, built.flavors);
    expect(shown.hidden).toBe(1);
    expect(shown.hidden_by_series).toEqual([{ brand: "Geek Bar", series: "Pulse", count: 1 }]);
    expect(shown.skus.map((s) => s.ops_product_id)).toEqual(["pic"]);
    expect(shown.flavors).toHaveLength(1);
  });

  it("keeps an unmatched Ops product that has its own Ops photo", () => {
    const built = buildOpsSkus([
      ops({ product_id: "photo", flavor: "No Such Flavor", photo_url: "https://ops.example/photo.webp" }),
    ], []);
    const shown = hideOpsProductsWithoutImage(built.skus, built.flavors);
    expect(shown.hidden).toBe(0);
    expect(shown.skus).toHaveLength(1);
  });

  it("does not hide Olit Hookalit or TYN rows kept from the kiosk", () => {
    const kept = kioskRowsToSkus([
      flavor({ id: 20, name: "Love 66", product_images: [], variants: [variant(200, "disposable")] }, "Olit Hookalit", "Hookalit Pro 60K"),
    ]);
    const shown = hideOpsProductsWithoutImage(kept, []);
    expect(shown.hidden).toBe(0);
    expect(shown.skus).toHaveLength(1);
  });
});

describe("battery products", () => {
  const battery = (over: Partial<OpsRow> = {}) => ops({
    product_id: "battery", brand: "Foger", series: "Switch Pro Battery", flavor: "Switch Pro Battery",
    format: "battery", strength_type: null, strength_percent: null, retail_price_cents: 1499, ...over,
  });
  const archived = flavor({
    id: 127, name: "Switch Pro Battery", status: "archived", short_description: "Charging device only. No pod included.",
    sweetness: null, cooling: null,
    variants: [variant(218, "battery", "none", null), variant(219, "complete_kit")],
  }, "Foger", "Switch Pro");

  it("maps a battery to Devices/Accessories and uses the matching kiosk battery photo", () => {
    const built = buildOpsSkus([battery()], [archived]);
    expect(built.stats.matched_by_name).toBe(1);
    expect(built.skus[0]).toMatchObject({
      id: "db-127-218", format: "battery", flavor_family: "Devices/Accessories",
      series: "Switch Pro Battery", nicotine_pct: -1, price: 14.99, cooling_type: "none",
      secondary_note: "Charging device only. No pod included.",
    });
    expect(built.skus[0].media_assets?.[0].public_url).toBe("https://img/127");
    expect(built.flavors[0].variants[0]).toEqual({ format: "battery", strength_kind: null, nicotine_percent: null });
    expect(hideOpsProductsWithoutImage(built.skus, built.flavors).skus).toHaveLength(1);
  });

  it("uses the Ops photo for an unmatched battery and hides a battery with no image", () => {
    const built = buildOpsSkus([
      battery({ photo_url: "https://ops.example/battery.png" }),
      battery({ product_id: "no-image", flavor: "Other Battery" }),
    ], []);
    expect(built.skus[0]).toMatchObject({ id: "ops-battery", format: "battery", flavor_family: "Devices/Accessories" });
    const shown = hideOpsProductsWithoutImage(built.skus, built.flavors);
    expect(shown.skus.map((s) => s.ops_product_id)).toEqual(["battery"]);
    expect(shown.hidden).toBe(1);
  });

  it("shows batteries only in the devices category, not in flavor or strength filters", () => {
    const built = buildOpsSkus([battery(), ops({ product_id: "mint", flavor: "Mint" })], [archived]);
    const [b, mint] = built.skus as unknown as Sku[];
    expect(matchesMood(b, "devices")).toBe(true);
    for (const mood of MOODS.filter((m) => m.id !== "devices")) expect(matchesMood(b, mood.id)).toBe(false);
    for (const strength of STRENGTH_FILTERS) expect(matchesStrength(b, strength)).toBe(false);
    expect(matchesMood(mint, "fruity")).toBe(false);
    expect(matchesMood(mint, "devices")).toBe(false);
    expect(variantLabel({ format: "battery", strength_kind: null, nicotine_percent: null })).toBe("Battery · no nicotine strength");
  });
});
