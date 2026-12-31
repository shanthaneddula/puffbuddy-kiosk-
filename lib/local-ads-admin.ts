import type { SupabaseClient } from "@supabase/supabase-js";
import { adFileUrl, type AdRow } from "@/lib/local-ads-data";
import type { AdLayout } from "@/config/local-ads";

/* Admin side of local ads. The database checks is_kiosk_admin() on every
   write and every file, so nothing here is the real gate. */
export interface AdTotals { idle: number; tile: number; opened: number; scanned: number }
/** totals is null when the counts could not be read; the ads still can be managed. */
export interface AdminAd extends AdRow { totals: AdTotals | null }
export interface AdDraft {
  id: string | null; business: string;
  offerEn: string; offerEs: string; detailEn: string; detailEs: string; link: string;
  layout: AdLayout; textSide: "left" | "right"; color: string; starts: string; ends: string;
  imagePath: string | null; videoPath: string | null;
  newImage: Blob | null; newVideo: File | null;
  active: boolean; sort: number;
  /** Made-up template offer that must be replaced before saving. */
  exampleOffer?: string;
  note?: string;
}
export type AdsList = { ok: true; ads: AdminAd[] } | { ok: false; reason: "not_set_up" | "failed" };
export interface AdsApi {
  list: () => Promise<AdsList>;
  save: (draft: AdDraft) => Promise<boolean>;
  setActive: (id: string, active: boolean) => Promise<boolean>;
  setOrder: (ids: string[]) => Promise<boolean>;
  remove: (ad: AdRow) => Promise<boolean>;
}
const BUCKET = "local-ads";
const NONE: AdTotals = { idle: 0, tile: 0, opened: 0, scanned: 0 };
export const MAX_VIDEO_BYTES = 15 * 1024 * 1024;
export const MAX_VIDEO_SECONDS = 20;

export function adminAds(client: Pick<SupabaseClient, "from" | "storage">): AdsApi {
  const files = () => client.storage.from(BUCKET);
  const upload = async (path: string, body: Blob, type: string) =>
    !(await files().upload(path, body, { contentType: type, cacheControl: "31536000" })).error;
  const drop = async (paths: (string | null)[]) => {
    const list = paths.filter((p): p is string => Boolean(p));
    if (list.length) await files().remove(list).catch(() => undefined);
  };
  const safely = async (work: () => Promise<boolean>) => { try { return await work(); } catch { return false; } };
  return {
    list: async () => {
      try {
        const { data, error } = await client.from("local_ads").select("*").order("sort").order("created_at");
        if (error) return { ok: false, reason: error.code === "PGRST205" || error.code === "42P01" ? "not_set_up" : "failed" };
        const { data: sums, error: sumsError } = await client.from("local_ad_totals").select("*");
        const totals = new Map((sums ?? []).map((t) => [t.ad_id as string, t as AdTotals]));
        return { ok: true, ads: (data as AdRow[]).map((a) => ({ ...a, totals: sumsError ? null : totals.get(a.id) ?? NONE })) };
      } catch { return { ok: false, reason: "failed" }; }
    },
    save: (d) => safely(async () => {
      const id = d.id ?? crypto.randomUUID();
      const stamp = Date.now();
      let { imagePath, videoPath } = d;
      const added: string[] = [];
      if (d.newImage) {
        imagePath = `${id}/${stamp}.jpg`;
        if (!await upload(imagePath, d.newImage, "image/jpeg")) return false;
        added.push(imagePath);
      }
      if (d.newVideo) {
        const mov = d.newVideo.type === "video/quicktime";
        videoPath = `${id}/${stamp}.${mov ? "mov" : "mp4"}`;
        if (!await upload(videoPath, d.newVideo, mov ? "video/quicktime" : "video/mp4")) { await drop(added); return false; }
        added.push(videoPath);
      }
      const row = {
        business: d.business.trim(), offer_en: d.offerEn.trim(), offer_es: d.offerEs.trim(),
        detail_en: d.detailEn.trim(), detail_es: d.detailEs.trim(), link: d.link,
        image_path: imagePath, video_path: videoPath, layout: d.layout, text_side: d.textSide, color: d.color,
        starts: d.starts, ends: d.ends, is_active: d.active, sort: d.sort,
      };
      let old: { image_path: string; video_path: string | null } | null = null;
      if (d.id) {
        const found = await client.from("local_ads").select("image_path,video_path").eq("id", d.id).single();
        if (found.error || !found.data) { await drop(added); return false; }
        old = found.data;
      }
      /* .select() so a write the database silently skipped counts as a failure */
      const { data, error } = d.id
        ? await client.from("local_ads").update(row).eq("id", d.id).select("id")
        : await client.from("local_ads").insert({ id, ...row }).select("id");
      if (error || !data?.length) { await drop(added); return false; }
      if (old) await drop([old.image_path !== imagePath ? old.image_path : null, old.video_path !== videoPath ? old.video_path : null]);
      return true;
    }),
    setActive: (id, active) => safely(async () => {
      const { data, error } = await client.from("local_ads").update({ is_active: active }).eq("id", id).select("id");
      return !error && Boolean(data?.length);
    }),
    setOrder: (ids) => safely(async () => {
      const done = await Promise.all(ids.map((id, sort) => client.from("local_ads").update({ sort }).eq("id", id).select("id")));
      return done.every((d) => !d.error && Boolean(d.data?.length));
    }),
    remove: (ad) => safely(async () => {
      const { data, error } = await client.from("local_ads").delete().eq("id", ad.id).select("id");
      if (error || !data?.length) return false;
      await drop([ad.image_path, ad.video_path]);
      return true;
    }),
  };
}

/** "mysite.com/deal" -> "https://mysite.com/deal"; null when it is not a web address. */
export function cleanLink(raw: string): string | null {
  const text = raw.trim();
  if (!text || (/^[a-z][a-z0-9+.-]*:/i.test(text) && !/^https?:\/\//i.test(text) && !/^[\w.-]+\.\w+:\d/.test(text))) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text.replace(/^http:/i, "https:") : `https://${text}`);
    return url.hostname.includes(".") && !url.username && url.href.length <= 500 ? url.href : null;
  } catch { return null; }
}

/** Copy a template's or another ad's file, so every ad owns its files. */
export async function loadFile(url: string, name: string): Promise<File | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const body = await res.blob();
    return new File([body], name, { type: body.type });
  } catch { return null; }
}

/** Shrink a photo to what the iPad needs, as JPEG. null if it is not a picture. */
export async function shrinkPicture(file: Blob): Promise<Blob | null> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height); bmp.close();
    return await new Promise((done) => canvas.toBlob(done, "image/jpeg", 0.85));
  } catch { return null; }
}

export async function videoProblem(file: File): Promise<string | null> {
  if (!["video/mp4", "video/quicktime"].includes(file.type)) return "Use an MP4 or MOV video.";
  if (file.size > MAX_VIDEO_BYTES) return "This video is over 15 MB. Use a shorter or smaller one.";
  const src = URL.createObjectURL(file);
  try {
    const seconds = await new Promise<number>((done) => {
      const v = document.createElement("video");
      v.preload = "metadata"; v.muted = true;
      v.onloadedmetadata = () => done(v.duration); v.onerror = () => done(NaN);
      setTimeout(() => done(NaN), 8000);
      v.src = src;
    });
    if (!Number.isFinite(seconds)) return "This video can't be played here. Try an MP4.";
    return seconds > MAX_VIDEO_SECONDS ? `This video is ${Math.round(seconds)} seconds. Keep it to ${MAX_VIDEO_SECONDS} or less.` : null;
  } finally { URL.revokeObjectURL(src); }
}
export { adFileUrl };
