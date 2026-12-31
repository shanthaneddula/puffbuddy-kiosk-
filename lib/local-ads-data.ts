import { SUPABASE_URL, supabaseHeaders } from "@/config/supabase";
import { COUNT_ADS, type AdLayout, type LocalAd } from "@/config/local-ads";

/* Customer side of local ads: read running ads, add up views. */
export interface AdRow {
  id: string; business: string;
  offer_en: string; offer_es: string; detail_en: string; detail_es: string;
  link: string; image_path: string; video_path: string | null;
  layout: AdLayout; text_side: "left" | "right"; color: string;
  starts: string; ends: string; is_active: boolean; sort: number;
}
export const adFileUrl = (path: string): string =>
  `${SUPABASE_URL}/storage/v1/object/public/local-ads/${path}`;

export const rowToAd = (r: AdRow): LocalAd => ({
  id: r.id, business: r.business, link: r.link,
  offer: { en: r.offer_en, es: r.offer_es || r.offer_en },
  detail: { en: r.detail_en, es: r.detail_es || r.detail_en },
  image: adFileUrl(r.image_path), imageAlt: { en: r.business, es: r.business },
  video: r.video_path ? adFileUrl(r.video_path) : undefined,
  layout: r.layout, textSide: r.text_side, color: r.color, starts: r.starts, ends: r.ends,
});

/** null when the list could not be read: keep showing what we have. */
export async function fetchAds(): Promise<LocalAd[] | null> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/local_ads?select=*&is_active=eq.true&order=sort,created_at`,
      { headers: supabaseHeaders, cache: "no-store" });
    return res.ok ? ((await res.json()) as AdRow[]).map(rowToAd) : null;
  } catch { return null; }
}

export type AdEvent = "idle" | "tile" | "opened" | "scanned";
export const sendAdCount = (id: string, kind: AdEvent, n: number): Promise<unknown> =>
  fetch(`${SUPABASE_URL}/rest/v1/rpc/count_local_ad`, { method: "POST", headers: supabaseHeaders,
    keepalive: true, body: JSON.stringify({ p_ad: id, p_kind: kind, p_n: n }) }).catch(() => undefined);

/* Views are added up here and sent once a minute, not one request each. */
const waiting = new Map<string, number>();
let timer: ReturnType<typeof setTimeout> | undefined;
const flush = () => {
  clearTimeout(timer); timer = undefined;
  for (const [key, n] of waiting) {
    const [id, kind] = key.split("|");
    void sendAdCount(id, kind as AdEvent, n);
  }
  waiting.clear();
};
const flushIfHidden = () => { if (document.visibilityState === "hidden") flush(); };
export function countAd(ad: LocalAd, kind: AdEvent): void {
  if (!COUNT_ADS || ad.sample) return;
  const key = `${ad.id}|${kind}`;
  waiting.set(key, (waiting.get(key) ?? 0) + 1);
  if (timer) return;
  timer = setTimeout(flush, 60_000);
  /* Same function each time, so the browser keeps one listener. */
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", flushIfHidden);
}
