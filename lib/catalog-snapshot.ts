import { SUPABASE_URL, supabaseHeaders } from "@/config/supabase";

// Read-only published-catalog snapshot for AI fetchers / no-JS readers.
// The kiosk itself is client-rendered, so link previews and AI tools only
// see the attract shell; /catalog and /api/catalog render the same
// published flavors server-side. No writes, no admin data.
export type CatalogVariant = {
  format: string;
  strength_kind: string | null;
  nicotine_percent: number | null;
};
export type CatalogFlavor = {
  id: number;
  name: string;
  brand: string;
  series: string;
  photo_url: string | null;
  variants: CatalogVariant[];
};

type DbFlavor = {
  id: number;
  name: string;
  series: { name: string; brands: { name: string } } | null;
  product_images: { role: string; variant_id: number | null; public_url: string | null }[];
  variants: CatalogVariant[];
};

export async function fetchPublishedCatalog(): Promise<CatalogFlavor[]> {
  const url =
    `${SUPABASE_URL}/rest/v1/flavors?status=eq.published` +
    `&select=id,name,series(name,brands(name)),product_images(role,variant_id,public_url),` +
    `variants(format,strength_kind,nicotine_percent)&order=id&limit=1000`;
  const res = await fetch(url, { headers: supabaseHeaders, cache: "no-store" });
  if (!res.ok) throw new Error(`catalog fetch ${res.status}`);
  const rows = (await res.json()) as DbFlavor[];
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    brand: r.series?.brands?.name ?? "Unknown brand",
    series: r.series?.name ?? "Unknown series",
    photo_url:
      r.product_images?.find((i) => i.role === "primary" && i.variant_id == null && i.public_url)
        ?.public_url ??
      r.product_images?.find((i) => i.public_url)?.public_url ??
      null,
    variants: r.variants ?? [],
  }));
}

export function variantLabel(v: CatalogVariant): string {
  if (v.format === "battery") return "Battery · no nicotine strength";
  const format =
    v.format === "complete_kit"
      ? "Kit"
      : v.format === "replacement_pod"
        ? "Pod"
        : "Disposable";
  if (v.strength_kind === "nixodine") return `${format} · Nixodine (not nicotine)`;
  if (v.nicotine_percent === null || v.nicotine_percent === undefined)
    return `${format} · strength not published`;
  return `${format} · ${v.nicotine_percent}%`;
}
