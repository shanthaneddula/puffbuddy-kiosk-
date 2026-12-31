"use client";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, Copy, ImagePlus, Plus, Trash2, Video } from "lucide-react";
import { AdFrame } from "@/components/kiosk/LocalAds";
import { Pill } from "@/components/kiosk/Pill";
import { AD_TEMPLATES, BUSINESS_ADS, type AdTemplate } from "@/config/ad-templates";
import { AD_COLORS, AD_LAYOUTS, localDay, type LocalAd } from "@/config/local-ads";
import { adFileUrl } from "@/lib/local-ads-data";
import { cleanLink, loadFile, shrinkPicture, videoProblem, type AdDraft, type AdminAd, type AdsApi } from "@/lib/local-ads-admin";
import type { Lang } from "@/lib/i18n";

/* Admin · Local ads (D-021). Local businesses only, never vape products. */
const day = (offset = 0) => { const d = new Date(); d.setDate(d.getDate() + offset); return localDay(d); };
const blank = (sort: number): AdDraft => ({
  id: null, business: "", offerEn: "", offerEs: "", detailEn: "", detailEs: "", link: "",
  layout: "side", textSide: "right", color: AD_COLORS[0].value, starts: day(), ends: day(30),
  imagePath: null, videoPath: null, newImage: null, newVideo: null, active: false, sort,
});
const toDraft = (a: AdminAd): AdDraft => ({
  id: a.id, business: a.business, offerEn: a.offer_en, offerEs: a.offer_es, detailEn: a.detail_en,
  detailEs: a.detail_es, link: a.link, layout: a.layout, textSide: a.text_side, color: a.color,
  starts: a.starts, ends: a.ends, imagePath: a.image_path, videoPath: a.video_path,
  newImage: null, newVideo: null, active: a.is_active, sort: a.sort,
});
const fromTemplate = async (tpl: AdTemplate, sort: number): Promise<AdDraft | null> => {
  const [picture, video] = await Promise.all([loadFile(tpl.picture, "picture.jpg"),
    tpl.video ? loadFile(tpl.video, "video.mp4") : null]);
  return picture && { ...blank(sort), business: tpl.business, offerEn: tpl.offer.en, offerEs: tpl.offer.es,
    detailEn: tpl.detail.en, detailEs: tpl.detail.es, link: tpl.link, layout: tpl.layout, textSide: tpl.textSide,
    color: tpl.color, newImage: picture, newVideo: video, note: tpl.note,
    exampleOffer: tpl.example ? tpl.offer.en : undefined };
};
const fromAd = async (a: AdminAd, sort: number): Promise<AdDraft | null> => {
  const [picture, video] = await Promise.all([loadFile(adFileUrl(a.image_path), "picture.jpg"),
    a.video_path ? loadFile(adFileUrl(a.video_path), "video") : null]);
  return picture && (!a.video_path || video) ? { ...toDraft(a), id: null, sort, active: false, starts: day(), ends: day(30),
    imagePath: null, videoPath: null, newImage: picture, newVideo: video } : null;
};
export const adStatus = (a: Pick<AdminAd, "is_active" | "starts" | "ends">, today: string): "Off" | "Ended" | "Scheduled" | "Live" =>
  a.ends < today ? "Ended" : !a.is_active ? "Off" : a.starts > today ? "Scheduled" : "Live";

export function draftProblem(d: AdDraft): string | null {
  if (!d.business.trim()) return "Add the business name.";
  if (!d.offerEn.trim()) return "Add the offer in English.";
  if (d.exampleOffer && d.offerEn.trim() === d.exampleOffer) return "Change the example offer to the real one.";
  if (!d.imagePath && !d.newImage) return "Add a picture. It also shows while a video loads.";
  if (!cleanLink(d.link)) return "Add a web address, like mysite.com.";
  if (!d.starts || !d.ends) return "Add a start and end date.";
  return d.ends < d.starts ? "The end date is before the start date." : null;
}

function useFileUrl(file: Blob | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) { setUrl(null); return; }
    const u = URL.createObjectURL(file); setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return url;
}

function Choice({ label, children }: { label: string; children: ReactNode }) {
  return <div className="aa-choice"><span>{label}</span><div className="m1-admin-seg" role="group" aria-label={label}>{children}</div></div>;
}

function Editor({ start, api, onDone }: { start: AdDraft; api: AdsApi; onDone: (saved: boolean) => void }) {
  const [d, setD] = useState(start);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [lang, setLang] = useState<Lang>("en");
  const set = (patch: Partial<AdDraft>) => { setD((prev) => ({ ...prev, ...patch })); setError(null); };
  const newImage = useFileUrl(d.newImage), newVideo = useFileUrl(d.newVideo);
  const image = newImage ?? (d.imagePath ? adFileUrl(d.imagePath) : "");
  const video = newVideo ?? (d.videoPath ? adFileUrl(d.videoPath) : undefined);
  const preview: LocalAd = useMemo(() => ({
    id: "preview", business: d.business || "Business name", link: cleanLink(d.link) ?? "",
    offer: { en: d.offerEn || "Your offer here", es: d.offerEs || d.offerEn || "Tu oferta aquí" },
    detail: { en: "", es: "" }, image, imageAlt: { en: "", es: "" }, video,
    layout: d.layout, textSide: d.textSide, color: d.color, starts: d.starts, ends: d.ends,
  }), [d, image, video]);
  const save = async (active: boolean) => {
    const problem = draftProblem(d);
    if (problem) { setError(problem); return; }
    setBusy("Saving…");
    const ok = await api.save({ ...d, active, link: cleanLink(d.link)! });
    setBusy(null);
    if (ok) onDone(true); else setError("That didn't save. Check the internet and try again.");
  };
  const pickImage = async (file?: File) => {
    if (!file) return;
    setBusy("Preparing picture…");
    const small = await shrinkPicture(file);
    setBusy(null);
    if (small) set({ newImage: small }); else setError("That picture can't be opened. Try a JPG or PNG.");
  };
  const pickVideo = async (file?: File) => {
    if (!file) return;
    setBusy("Checking video…");
    const problem = await videoProblem(file);
    setBusy(null);
    if (problem) setError(problem); else set({ newVideo: file });
  };
  const text = (label: string, key: "business" | "offerEn" | "offerEs" | "detailEn" | "detailEs", max: number, hint: string) =>
    <label className="aa-field"><span>{label}</span>
      <input value={d[key]} maxLength={max} placeholder={hint} lang={key.endsWith("Es") ? "es" : undefined}
        onChange={(e) => set({ [key]: e.target.value })} /></label>;
  return <div className="aa-editor">
    {(d.note || d.exampleOffer) && <p className="aa-tip">{d.note ?? "Type the business name and web address, and change the example offer to the real one. In Spanish too."}</p>}
    <div className="aa-previewbar"><b>Preview</b>
      <div className="m1-admin-seg" role="group" aria-label="Preview language">
        {(["en", "es"] as const).map((l) => <Pill key={l} variant="outline" size="sm" active={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</Pill>)}
      </div></div>
    <div className="aa-preview"><div className="ad-idle"><AdFrame ad={preview} lang={lang} /></div></div>
    <Choice label="Layout">{AD_LAYOUTS.map((l) =>
      <Pill key={l.value} variant="outline" size="sm" active={d.layout === l.value} title={l.hint} onClick={() => set({ layout: l.value })}>{l.label}</Pill>)}
      <em>{AD_LAYOUTS.find((l) => l.value === d.layout)?.hint}</em></Choice>
    <Choice label="Words on">{(["left", "right"] as const).map((s) =>
      <Pill key={s} variant="outline" size="sm" active={d.textSide === s} onClick={() => set({ textSide: s })}>{s === "left" ? "Left" : "Right"}</Pill>)}</Choice>
    <Choice label="Color">{AD_COLORS.map((c) =>
      <button key={c.value} type="button" className="aa-swatch" style={{ background: c.value }} title={c.label}
        aria-label={c.label} aria-pressed={d.color === c.value} onClick={() => set({ color: c.value })} />)}</Choice>
    <div className="aa-files">
      <label className="aa-file"><ImagePlus size={18} /> {image ? "Change picture" : "Add picture"}
        <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Picture"
          onChange={(e) => { void pickImage(e.target.files?.[0]); e.target.value = ""; }} /></label>
      <label className="aa-file"><Video size={18} /> {video ? "Change video" : "Add video (optional)"}
        <input type="file" accept="video/mp4,video/quicktime" aria-label="Video"
          onChange={(e) => { void pickVideo(e.target.files?.[0]); e.target.value = ""; }} /></label>
      {video && <Pill variant="outline" size="sm" onClick={() => set({ newVideo: null, videoPath: null })}>Remove video</Pill>}
      <em>Wide picture. Video: silent, up to 20 seconds and 15 MB.</em>
    </div>
    <div className="aa-grid">
      {text("Business name", "business", 40, "Taco shop")}
      <label className="aa-field"><span>Web address for the QR code</span>
        <input value={d.link} inputMode="url" autoCapitalize="off" autoCorrect="off" placeholder="mysite.com" onChange={(e) => set({ link: e.target.value })} /></label>
      {text("Offer in English", "offerEn", 48, "Free drink with 3 tacos")}
      {text("Offer in Spanish", "offerEs", 48, "Bebida gratis con 3 tacos")}
      {text("Details in English (optional)", "detailEn", 120, "Show this offer when you order.")}
      {text("Details in Spanish (optional)", "detailEs", 120, "Muestra esta oferta al ordenar.")}
      <label className="aa-field"><span>First day</span><input type="date" value={d.starts} onChange={(e) => set({ starts: e.target.value })} /></label>
      <label className="aa-field"><span>Last day</span><input type="date" value={d.ends} min={d.starts} onChange={(e) => set({ ends: e.target.value })} /></label>
    </div>
    <p className="aa-note">Local businesses only, no vape or tobacco ads. Get the business&apos;s written OK first. Without Spanish, the English text shows.</p>
    {(error || busy) && <p className={error ? "aa-error" : "aa-note"} role={error ? "alert" : "status"}>{busy ?? error}</p>}
    <div className="aa-actions">
      <Pill variant="outline" size="md" onClick={() => { if (!busy) onDone(false); }}>Cancel</Pill>
      <Pill variant="outline" size="md" onClick={() => { if (!busy) void save(false); }}>Save, keep off</Pill>
      <Pill variant="dark" size="md" active onClick={() => { if (!busy) void save(true); }}>Save and turn on</Pill>
    </div>
  </div>;
}

function TemplatePicker({ onPick, onBlank, onCancel, busy }: {
  onPick: (t: AdTemplate) => void; onBlank: () => void; onCancel?: () => void; busy: boolean }) {
  const cards = (list: AdTemplate[]) => <div className="aa-templates">{list.map((tpl) =>
    <button key={tpl.id} type="button" disabled={busy} onClick={() => onPick(tpl)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={tpl.picture} alt="" /><b>{tpl.name}</b><span>{tpl.offer.en}</span></button>)}</div>;
  return <div className="aa-picker">
    <div className="aa-previewbar"><b>Ready to use: your neighbors</b><div className="aa-actions">
      <Pill variant="outline" size="sm" onClick={onBlank}>Start blank</Pill>
      {onCancel && <Pill variant="outline" size="sm" onClick={onCancel}>Cancel</Pill>}</div></div>
    {cards(BUSINESS_ADS)}
    <b>Templates: change the words and save</b>
    {cards(AD_TEMPLATES)}
  </div>;
}

export function AdsAdmin({ api, closeLabel, onClose }: { api: AdsApi; closeLabel: string; onClose: () => void }) {
  const [ads, setAds] = useState<AdminAd[] | null>(null);
  const [problem, setProblem] = useState<"not_set_up" | "failed" | null>(null);
  const [editing, setEditing] = useState<AdDraft | null>(null);
  const [picking, setPicking] = useState(false);
  const [opening, setOpening] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const load = useCallback(async () => {
    const got = await api.list();
    if (got.ok) { setAds(got.ads); setProblem(null); } else setProblem(got.reason);
  }, [api]);
  useEffect(() => { void load(); }, [load]);
  const run = async (work: Promise<boolean>) => {
    setMessage(null);
    if (!await work) setMessage("That change didn't save. Try again.");
    await load();
  };
  const move = (i: number, by: number) => {
    const ids = ads!.map((a) => a.id); [ids[i], ids[i + by]] = [ids[i + by], ids[i]];
    void run(api.setOrder(ids));
  };
  const open = async (work: Promise<AdDraft | null>) => {
    setMessage(null); setOpening(true);
    const d = await work;
    setOpening(false);
    if (d) { setPicking(false); setEditing(d); } else setMessage("The picture or video didn't load. Check the internet and try again.");
  };
  const today = day();
  return <section className="m1-admin-screen" aria-label="Admin local ads"><div className="m1-admin-panel aa-panel">
    <div className="m1-admin-head"><h2>Admin · Local ads</h2><div className="m1-admin-headbtns">
      {!editing && !picking && ads && ads.length > 0 && <Pill variant="outline" size="sm" onClick={() => { setMessage(null); setPicking(true); }}><Plus size={15} /> New ad</Pill>}
      <Pill variant="dark" size="sm" active onClick={onClose}><ArrowLeft size={15} /> {closeLabel}</Pill></div></div>
    {editing ? <Editor key={editing.id ?? "new"} start={editing} api={api}
      onDone={(saved) => { setEditing(null); if (saved) void load(); }} />
      : problem ? <div className="aa-empty" role="status"><p>{problem === "not_set_up"
        ? "Ad storage isn't set up yet. Run supabase/migrations/20261231050000_local_ads.sql in the Supabase SQL editor, then try again."
        : "The ads didn't load. Check the internet and try again."}</p>
        <Pill variant="outline" size="sm" onClick={() => void load()}>Try again</Pill></div>
      : !ads ? <p className="aa-empty" role="status">Loading ads…</p>
      : picking || !ads.length ? <>
        {!ads.length && <p className="aa-note">No ads yet. Pick a starting point.</p>}
        <TemplatePicker busy={opening} onPick={(tpl) => void open(fromTemplate(tpl, ads.length))}
          onBlank={() => { setPicking(false); setEditing(blank(ads.length)); }}
          onCancel={ads.length ? () => setPicking(false) : undefined} /></>
      : <ul className="aa-list">{ads.map((a, i) => { const status = adStatus(a, today); return <li key={a.id}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={adFileUrl(a.image_path)} alt="" />
        <div className="aa-info"><b>{a.business}</b> <span className={`aa-status ${status.toLowerCase()}`}>{status}</span>
          <p>{a.offer_en}</p><p>{a.starts} to {a.ends}</p>
          <p>{a.totals ? <>Welcome screen {a.totals.idle.toLocaleString()} · Browsing {a.totals.tile.toLocaleString()} · Opened <b>{a.totals.opened.toLocaleString()}</b> · Scanned <b>{a.totals.scanned.toLocaleString()}</b></> : "Counts didn't load."}</p></div>
        <div className="aa-rowbtns">
          <button type="button" aria-label={`Move ${a.business} up`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={17} /></button>
          <button type="button" aria-label={`Move ${a.business} down`} disabled={i === ads.length - 1} onClick={() => move(i, 1)}><ArrowDown size={17} /></button>
          <Pill variant="outline" size="sm" aria-label={`Edit ${a.business}`} onClick={() => { setMessage(null); setEditing(toDraft(a)); }}>Edit</Pill>
          <Pill variant="outline" size="sm" aria-label={`Turn ${a.is_active ? "off" : "on"} ${a.business}`} onClick={() => void run(api.setActive(a.id, !a.is_active))}>{a.is_active ? "Turn off" : "Turn on"}</Pill>
          <button type="button" aria-label={`Copy ${a.business}`} title="Copy to a new ad" disabled={opening} onClick={() => void open(fromAd(a, ads.length))}><Copy size={17} /></button>
          {removing === a.id
            ? <Pill variant="dark" size="sm" active onClick={() => { setRemoving(null); void run(api.remove(a)); }}>Delete ad and counts?</Pill>
            : <button type="button" aria-label={`Delete ${a.business}`} onClick={() => setRemoving(a.id)}><Trash2 size={17} /></button>}
        </div></li>; })}</ul>}
    {!editing && !picking && ads && ads.length > 0 && <p className="aa-note">Counts come from the live kiosk only. The welcome screen counts every time the ad comes up, even with nobody there, so opened and scanned are the numbers to share.</p>}
    {message && <p className="aa-error" role="alert">{message}</p>}
  </div></section>;
}
