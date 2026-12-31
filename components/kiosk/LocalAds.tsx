"use client";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, X } from "lucide-react";
import qrcode from "qrcode-generator";
import { adEndDate, adQrLink, type LocalAd } from "@/config/local-ads";
import { translate, type Lang } from "@/lib/i18n";
import { countAd } from "@/lib/local-ads-data";

const PICTURE_MS = 12_000;
const VIDEO_MAX_MS = 22_000; // moves on if autoplay is blocked or a file stalls

const stillOnly = (): boolean =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const tint = (ad: LocalAd) => ({ "--ad": ad.color }) as CSSProperties;

function Label({ ad, lang }: { ad: LocalAd; lang: Lang }) {
  return <span className="ad-label">{translate(lang, "Local favorite")}
    {ad.sample && <b>{translate(lang, "Sample")}</b>}</span>;
}

function Qr({ ad, lang }: { ad: LocalAd; lang: Lang }) {
  const link = adQrLink(ad);
  const { size, d } = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(link || "https://example.com"); qr.make();
    const n = qr.getModuleCount();
    let path = "";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++)
      if (qr.isDark(y, x)) path += `M${x + 2} ${y + 2}h1v1h-1z`;
    return { size: n + 4, d: path };
  }, [link]);
  return <svg className="ad-qrcode" viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" role="img"
    aria-label={translate(lang, "QR code for {name}", { name: ad.business })}>
    <rect width={size} height={size} fill="#fff" /><path d={d} fill="#111" /></svg>;
}

/** Picture, with the video on top once it is really playing. */
function Media({ ad, lang, onEnded }: { ad: LocalAd; lang: Lang; onEnded?: () => void }) {
  const [playing, setPlaying] = useState(false);
  const [still, setStill] = useState(true);
  const video = useRef<HTMLVideoElement | null>(null);
  useEffect(() => setStill(stillOnly()), []);
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    el.muted = true; // React does not set the attribute early enough for iOS autoplay
    void Promise.resolve(el.play()).catch(() => { /* picture stays up */ });
    return () => { el.pause(); };
  }, [still, ad.video]);
  return <div className="ad-media">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {ad.image && <img src={ad.image} alt={ad.imageAlt[lang]} draggable={false} />}
    {ad.video && !still && <video ref={video} src={ad.video} className={playing ? "on" : ""}
      muted playsInline preload="auto" loop={!onEnded} aria-hidden="true" tabIndex={-1}
      onPlaying={() => setPlaying(true)} onError={() => setPlaying(false)} onEnded={onEnded} />}
  </div>;
}

/** One welcome-screen ad in its chosen arrangement. Also the admin preview. */
export function AdFrame({ ad, lang, onEnded }: { ad: LocalAd; lang: Lang; onEnded?: () => void }) {
  return <div className={`ad-frame ad-${ad.layout} text-${ad.textSide}`} style={tint(ad)}>
    <Media ad={ad} lang={lang} onEnded={onEnded} />
    <div className="ad-words">
      <Label ad={ad} lang={lang} />
      <h2 className={ad.offer[lang].length > 27 ? "long" : ""}>{ad.offer[lang]}</h2>
      <p>{ad.business}</p>
    </div>
    <div className="ad-scan"><Qr ad={ad} lang={lang} />
      <span>{translate(lang, "Scan for the offer")}</span></div>
  </div>;
}

/** Big rotating ad on the welcome screen. */
export function IdleAd({ ads, lang }: { ads: LocalAd[]; lang: Lang }) {
  const [at, setAt] = useState(0);
  const ad = ads[at % ads.length];
  const single = ads.length < 2;
  const next = () => setAt((i) => (i + 1) % ads.length);
  useEffect(() => { countAd(ad, "idle"); }, [ad]);
  useEffect(() => {
    if (single) return;
    const t = setTimeout(() => setAt((i) => (i + 1) % ads.length),
      ad.video && !stillOnly() ? VIDEO_MAX_MS : PICTURE_MS);
    return () => clearTimeout(t);
  }, [ad, ads.length, single]);
  return <section className="ad-idle" aria-label={translate(lang, "Local favorite")}>
    <div className="ad-idle-in" key={ad.id}><AdFrame ad={ad} lang={lang} onEnded={single ? undefined : next} /></div>
    {!single && <div className="ad-dots" aria-hidden="true">
      {ads.map((a, i) => <i key={a.id} className={i === at % ads.length ? "on" : ""} />)}</div>}
  </section>;
}

/** One picture tile in the last spot of each results page. */
export function AdTile({ ad, lang, onOpen }: { ad: LocalAd; lang: Lang; onOpen: () => void }) {
  return <button type="button" className="ex-tile ad-tile" style={tint(ad)} onClick={onOpen}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={ad.image} alt="" draggable={false} />
    <span className="ad-tile-text">
      <Label ad={ad} lang={lang} />
      <strong>{ad.offer[lang]}</strong>
      <span>{ad.business}</span>
      <em>{translate(lang, "See offer")} <ArrowRight size={15} /></em>
    </span>
  </button>;
}

export function AdOffer({ ad, lang, onClose }: { ad: LocalAd; lang: Lang; onClose: () => void }) {
  return <div className="m1-overlay" onClick={onClose}>
    <div className="ad-offer" role="dialog" aria-modal="true" aria-label={ad.business}
      onClick={(e) => e.stopPropagation()}>
      <button type="button" className="detail-close detail-close-corner"
        aria-label={translate(lang, "Close offer")} title={translate(lang, "Close")} onClick={onClose}><X size={18} /></button>
      <Media ad={ad} lang={lang} />
      <div className="ad-offer-body">
        <div>
          <Label ad={ad} lang={lang} />
          <h2>{ad.offer[lang]}</h2>
          <p className="ad-biz">{ad.business}</p>
          {ad.detail[lang] && <p>{ad.detail[lang]}</p>}
          <p className="ad-until">{translate(lang, "Through {date}", { date: adEndDate(ad, lang) })}</p>
          {ad.sample && <p className="ad-until">{translate(lang, "Sample ad. Not a real offer.")}</p>}
        </div>
        <div className="ad-qr"><Qr ad={ad} lang={lang} />
          <span>{translate(lang, "Scan with your phone")}</span></div>
      </div>
    </div>
  </div>;
}
