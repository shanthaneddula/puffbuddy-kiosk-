"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState,
  type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { ArrowLeft, ArrowRight, BatteryMedium, CakeSlice, Check, Citrus,
  Bookmark, ChevronLeft, ChevronRight, Columns2, Home, LayoutGrid,
  Leaf, LockKeyhole, Mic, Minus, Plus, RotateCw, Scale, Search, ShoppingBag,
  SlidersHorizontal, Snowflake, Wind, X, ChevronDown } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { displayConfig } from "@/config/display";
import { LOCAL_ADS, SHOW_SAMPLES, activeAds, type LocalAd } from "@/config/local-ads";
import { type FlavorFamily, type Sku } from "@/data/catalog";
import { SUPABASE_URL, supabaseHeaders } from "@/config/supabase";
import { Pill } from "@/components/kiosk/Pill";
import { ProductImage } from "@/components/kiosk/ProductImage";
import { AttractCarousel } from "@/components/kiosk/AttractCarousel";
import { AdsAdmin } from "@/components/kiosk/AdsAdmin";
import { AdOffer, AdTile, IdleAd } from "@/components/kiosk/LocalAds";
import { countAd, fetchAds } from "@/lib/local-ads-data";
import { AdminReview } from "@/components/kiosk/AdminReview";
import { AdminSignIn } from "@/components/kiosk/AdminSignIn";
import { AttractAdmin, EXPLORE_DEFAULTS, EXPLORE_STORAGE_KEY, bulkSeriesKey,
  sanitizeExploreSettings, type ExploreSettings } from "@/components/kiosk/AttractAdmin";
import { ATTRACT_DEFAULTS, ATTRACT_STORAGE_KEY, sanitizeAttractSettings,
  type AttractSettings } from "@/config/attract";
import type { AdminSession } from "@/lib/admin-auth";
import qrcode from "qrcode-generator";
import { getProductMedia, type ProductMediaCandidate } from "@/lib/product-media";
import { productGlowRgb, productGlowStyle } from "@/lib/product-glow";
import { cutoutFromManifest, loadCutoutManifest } from "@/lib/cutouts";
import { DEFAULT_KIOSK_LOOK, KIOSK_LOOK_CACHE, fetchKioskLook, sanitizeKioskLook,
  type KioskLook } from "@/lib/kiosk-look";
import { flavorEs } from "@/lib/flavor-es";
import { translate, translateValue, type Lang, type Msg } from "@/lib/i18n";
import { useAdminIdle } from "@/lib/use-admin-idle";
import { useVoiceSearch, type VoiceError } from "@/lib/use-voice-search";
import { FilterPanel } from "@/components/kiosk/FilterPanel";
import { spanishGroups, spanishSearch } from "@/lib/spanish-groups";
import { resolveSpoken, voiceMessage } from "@/lib/voice-match";
import { FAMILY_CHIPS, BRAND_CARDS, EMPTY_FILTERS, MOODS, STRENGTH_FILTERS, STRENGTH_SUBLABELS,
  activeFilterCount, capacityForRows, columnsForRows,
  familyLabel, filterCounts, groupFlavors, iceLabel, matchesMood, searchCorrection,
  searchGroups, strengthLabel, type ExploreFilters, type FlavorGroup, type MoodId,
  } from "@/components/kiosk/explore-search";

/* Screen 3 Explore (owner-approved design board, 2026-12-16) replaces the
   old brand-tab deck. Fixed logo+lock base layer; idle mood/brand cards;
   search bar glides into the header; icon-only filter button; one X icon
   button clears and exits. Admin needs an email-code sign-in (D-016). */
type Screen = "attract" | "age" | "explore" | "admin";
/* Pickup-code recovery (Reddy 2026-12-19): selection + 4-digit code kept
   on this kiosk for 2 hours so an idle reset / reload is recoverable via
   "Have a code?" — same device only, no account. */
const PICKUP_STORAGE_KEY = "puffbuddy.pickup.v1";
const PICKUP_TTL_MS = 2 * 60 * 60 * 1000;
interface SavedPickup { code: string; ids: string[]; expiresAt: number }
const loadPickup = (): SavedPickup | null => {
  try {
    const raw = window.localStorage.getItem(PICKUP_STORAGE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<SavedPickup>;
    if (typeof v.code !== "string" || !Array.isArray(v.ids) ||
        typeof v.expiresAt !== "number" || v.expiresAt < Date.now()) return null;
    return { code: v.code, ids: v.ids.filter((x): x is string => typeof x === "string"),
      expiresAt: v.expiresAt };
  } catch { return null; }
};
const MOOD_ICON: Record<MoodId, typeof Snowflake> = {
  "extra-icy": Snowflake, "fruity": Citrus, "sweet-dessert": CakeSlice,
  "mint-menthol": Leaf, "hookah": Wind, "devices": BatteryMedium,
};
const MOOD_TINT: Record<MoodId,string> = {
  "extra-icy":"radial-gradient(circle at 82% 18%, rgba(66,158,245,.26), rgba(24,26,31,.98) 68%)",
  "fruity":"radial-gradient(circle at 82% 18%, rgba(242,92,132,.26), rgba(24,26,31,.98) 68%)",
  "sweet-dessert":"radial-gradient(circle at 82% 18%, rgba(245,152,66,.26), rgba(24,26,31,.98) 68%)",
  "mint-menthol":"radial-gradient(circle at 82% 18%, rgba(46,213,178,.26), rgba(24,26,31,.98) 68%)",
  "hookah":"radial-gradient(circle at 82% 18%, rgba(164,118,245,.26), rgba(24,26,31,.98) 68%)",
  "devices":"radial-gradient(circle at 82% 18%, rgba(168,178,198,.22), rgba(24,26,31,.98) 68%)",
};
type DetailPhase = "idle" | "opening" | "open" | "closing";
const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function PickupQr({ code, summary }: { code: string; summary: string }) {
  const { size, d } = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(`PUFFBUDDY:${code}:${summary}`.slice(0, 220));
    qr.make();
    const n = qr.getModuleCount();
    let path = "";
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (qr.isDark(y, x)) path += `M${x + 2} ${y + 2}h1v1h-1z`;
      }
    }
    return { size: n + 4, d: path };
  }, [code, summary]);
  return (
    <svg className="pickup-qr" viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges"
      role="img" aria-label={`QR code for pickup ${code}`}>
      <rect width={size} height={size} fill="#ffffff" />
      <path d={d} fill="#101114" />
    </svg>
  );
}

function Meter({label,value,lang}:{label:Msg;value:number;lang:Lang}){
  const text=translate(lang,label);
  return <div className="m1-meter"><span>{text}</span>
    <span className="m1-bar" role="img" aria-label={translate(lang,"{label} {n} of 3",{label:text,n:value})}>
      {[0,1,2].map(i=><i key={i} className={i<value?"on":""}/>)}</span>
    <span className="m1-meterval">{value}/3</span></div>;
}
function MiniBars({sweet,cool,lang}:{sweet:number;cool:number;lang:Lang}){
  const bar=(label:Msg,v:number,cls:string)=>
    <span className="ex-minibar"><span>{translate(lang,label)}</span>
      <span className="ex-minitrack" role="img" aria-label={translate(lang,"{label} {n} of 3",{label:translate(lang,label),n:v})}>
        {[0,1,2].map(i=><i key={i} className={i<v?`on ${cls}`:""}/>)}</span></span>;
  return <div className="ex-minibars">{bar("Sweet",sweet,"sweet")}{bar("Ice",cool,"ice")}</div>;
}

interface DbPublished {
  id: number; name: string; family: string | null; tags: string[] | null;
  short_description: string | null; sweetness: number | null;
  cooling: number | null; sourness: number | null;
  series: { name: string; brands: { name: string } | null } | null;
  product_images: { role: string; variant_id: number | null; public_url: string | null; card_url: string | null; width?: number | null; height?: number | null }[] | null;
  variants: { id: number; format: string; strength_kind: string;
    nicotine_percent: number | null; puff_count: number | null;
    price_cents: number | null; in_stock: boolean | null;
    stock_qty: number | null }[] | null;
}
const familyOf = (r: DbPublished): FlavorFamily => {
  const t = `${r.family ?? ""} ${r.name} ${(r.tags ?? []).join(" ")}`.toLowerCase();
  if (/mint|menthol|spearmint|wintergreen/.test(t)) return "Mint/Menthol";
  if (/tobacco|cream|donut|cereal|custard|vanilla|cake|cookie|dessert|coffee|chocolate/.test(t)) return "Dessert/Cereal/Cream";
  if (/sour|candy|gummy|beltz|rainbow/.test(t)) return "Candy/Sour";
  if (/soda|slush|lemonade|punch|cola|beverage/.test(t)) return "Slush/Beverage";
  if (/clear/.test(t)) return "Clear";
  return "Fruit";
};
const toSkus = (rows: DbPublished[]): Sku[] => rows.flatMap((r) => {
  /* Pass raw product_images candidates into getProductMedia() so every
     surface shares one deterministic precedence (variant primary ->
     variant box -> flavor primary -> placeholder). */
  const mediaAssets: ProductMediaCandidate[] = (r.product_images ?? []).map((i) => ({
    role: i.role,
    variant_id: i.variant_id,
    public_url: i.public_url,
    card_url: i.card_url,
    width: i.width ?? null,
    height: i.height ?? null,
  }));
  const brand = r.series?.brands?.name ?? "";
  const series = r.series?.name ?? "";
  const vs = r.variants?.length ? r.variants : [{ id: 0, format: "disposable",
    strength_kind: "nicotine", nicotine_percent: 5, puff_count: null, price_cents: null, in_stock: null, stock_qty: null }];
  return vs.map((v): Sku => {
    const mediaSubject = {
      brand, series, flavor_name: r.name,
      variant_id: v.id || null,
      media_assets: mediaAssets,
    };
    const heroMedia = getProductMedia(mediaSubject, "product-page-hero");
    const tileMedia = getProductMedia(mediaSubject, "kiosk-tile");
    return ({
    id: `db-${r.id}-${v.id}`, brand, series, flavor_name: r.name,
    format: v.format === "complete_kit" ? "pod_kit"
      : v.format === "replacement_pod" ? "pod_refill" : "one_piece",
    draw_style: "MTL", nicotine_pct: v.nicotine_percent == null ? -1 : Number(v.nicotine_percent),
    liquid_ml: null, battery_mah: null, coil_ohm: null,
    max_puffs: v.puff_count, flavor_family: familyOf(r),
    secondary_note: (r.short_description ?? "").slice(0, 90),
    // Owner rule 2026-12-17: manufacturer score if published, no meter
    // if none. Never a name-guess presented as fact. -1 = unscored/hidden.
    cooling_level: (r.cooling ?? -1) as Sku["cooling_level"],
    cooling_type: /mint|menthol/i.test(r.name) ? "mint_menthol" : "ws23",
    sweetness_level: (r.sweetness ?? -1) as Sku["sweetness_level"],
    sourness_level: (r.sourness ?? -1) as Sku["sourness_level"],
    profile_source: r.sweetness!=null||r.cooling!=null ? "official_brand" : "name_rule", in_stock: true, shelf_slot: null,
    price: v.price_cents ? v.price_cents / 100 : null, is_active: true,
    stock_label: v.stock_qty != null ? (v.stock_qty <= 0 ? "Out of stock" : v.stock_qty <= 5 ? "Low stock" : "In stock")
      : v.in_stock === true ? "In stock" : v.in_stock === false ? "Out of stock" : null,
    formula: v.strength_kind === "nixodine" ? "nixodine" : "nicotine",
    image_url: heroMedia.src ?? undefined,
    card_image_url: tileMedia.src ?? undefined,
    variant_id: v.id || null,
    media_assets: mediaAssets,
  });});
});

const variantLabel = (v: Sku): string =>
  v.format === "battery" ? "Battery"
  : v.format === "pod_kit" ? "Kit" : v.format === "pod_refill" ? "Pod"
  : v.formula !== "nixodine" && v.nicotine_pct < 0 ? "Ask staff"
  : strengthLabel(v);
/** Prominent strength pill text: value + what it means. */
const strengthPill = (v: Sku): string =>
  v.format === "battery" ? "Battery"
  : v.formula === "nixodine" ? "Nixodine · no nicotine"
  : v.nicotine_pct < 0 ? "Ask staff"
  : v.nicotine_pct === 0 ? "0% nicotine"
  : `${v.nicotine_pct}% nicotine`;
const formatLabel = (v: Sku): string =>
  v.format === "battery" ? "Battery"
  : v.format === "pod_kit" ? "Pod kit" : v.format === "pod_refill" ? "Replacement pod"
  : v.format === "hookah_head" ? "Hookah" : "Disposable";

/** Card top badge. A strength the catalog does not have is said out loud
    ("Nicotine: ask staff"), never left out (owner, 2026-12-31). */
const cardBadge = (v: Sku): string => {
  if(v.format==="battery") return "Battery · Devices/Accessories";
  const strength=v.formula==="nixodine"?"Nixodine":v.nicotine_pct<0?"Nicotine: ask staff":strengthPill(v);
  const format=v.format==="pod_kit"?"Kit":v.format==="pod_refill"?"Pod":v.format==="one_piece"?"":formatLabel(v);
  return [strength,format,v.max_puffs?`${Math.round(v.max_puffs/1000)}k`:""].filter(Boolean).join(" · ");
};
export function KioskExperience(){
  const [screen,setScreen]=useState<Screen>("attract");
  const [adminReturn,setAdminReturn]=useState<"attract"|"explore">("attract");
  const [adminTab,setAdminTab]=useState<"settings"|"review"|"ads">("review");
  const [mode,setMode]=useState<"idle"|"results">("results");
  const [cardTab,setCardTab]=useState<"mood"|"brand">("mood");
  /* Search FLIP glide: docked = search pill physically in header
     (focused from Home, or results). Same DOM node throughout. */
  const [searchDocked,setSearchDocked]=useState(false);
  const searchbarRef=useRef<HTMLDivElement|null>(null);
  const searchFlipRef=useRef<DOMRect|null>(null);
  const captureSearchFlip=useCallback(()=>{
    const r=searchbarRef.current?.getBoundingClientRect();
    if(r&&r.width>0)searchFlipRef.current=r;
  },[]);
  const [query,setQuery]=useState("");
  /** Where a one-finger swipe across the results began. */
  const swipeRef=useRef<{x:number;y:number}|null>(null);
  const closeFiltersRef=useRef<()=>void>(()=>{});
  /* Customer language (D-017): resets to English with the session. */
  const [lang,setLang]=useState<Lang>("en");
  const t=useCallback((m:Msg,vars?:Record<string,string|number>)=>translate(lang,m,vars),[lang]);
  const td=(v:string)=>translateValue(lang,v);
  const family=(f:string)=>td(f==="Clear"?"Clear flavor":familyLabel(f));
  const flavorLine=(name:string)=>lang==="es"?flavorEs(name):null;
  /* Local business ads (D-019). Read after mount and again on every
     return to the welcome screen, so dates apply without a reload. */
  const [ads,setAds]=useState<LocalAd[]>([]);
  const [adOpen,setAdOpen]=useState<LocalAd|null>(null);
  const savedAds=useRef<LocalAd[]>([]);
  useEffect(()=>{
    if(screen!=="attract")return;
    let live=true;
    /* Real ads replace the samples as soon as one is running. */
    const show=()=>{if(!live)return;
      const now=new Date();const real=activeAds(savedAds.current,now,false);
      const next=real.length?real:activeAds(LOCAL_ADS,now,SHOW_SAMPLES);
      setAds(prev=>JSON.stringify(prev)===JSON.stringify(next)?prev:next);};
    const load=async()=>{const got=await fetchAds();if(got)savedAds.current=got;show();};
    show(); void load();
    const minute=setInterval(show,60_000);const refresh=setInterval(()=>void load(),10*60_000);
    return ()=>{live=false;clearInterval(minute);clearInterval(refresh);};
  },[screen]);
  const [voiceNote,setVoiceNote]=useState<{message:string;shown:string}|null>(null);
  useEffect(()=>{document.documentElement.lang=lang;},[lang]);
  const [filters,setFilters]=useState<ExploreFilters>(EMPTY_FILTERS);
  const [filtersOpen,setFiltersOpen]=useState(false);
  const [filterTab,setFilterTab]=useState("flavor");
  const [selectedVariant,setSelectedVariant]=useState<Record<string,string>>({});
  const [compare,setCompare]=useState<string[]>([]);
  const [counter,setCounter]=useState<Record<string,number>>({});
  const [notice,setNotice]=useState<string|null>(null);
  const [detail,setDetail]=useState<Sku|null>(null);
  const [detailPhase,setDetailPhase]=useState<DetailPhase>("idle");
  const [detailSourceKey,setDetailSourceKey]=useState<string|null>(null);
  const detailOriginRectRef=useRef<DOMRect|null>(null);
  const detailHeroRef=useRef<HTMLDivElement|null>(null);
  const detailCloseTimerRef=useRef<ReturnType<typeof setTimeout>|null>(null);
  const browseCursorRef=useRef<number|null>(null);
  const [cutouts,setCutouts]=useState<Record<string,string>|null>(null);
  const [cutoutFailed,setCutoutFailed]=useState<Record<string,boolean>>({});
  const resultsRef=useRef<HTMLElement|null>(null);
  const gridRef=useRef<HTMLDivElement|null>(null);
  const browsePosRef=useRef<{page:number;resultsScrollTop:number;gridScrollTop:number}|null>(null);
  const [adminSession,setAdminSession]=useState<AdminSession|null>(null);
  const [page,setPage]=useState(0);
  const [showCompare,setShowCompare]=useState(false);
  const [showCounter,setShowCounter]=useState(false);
  const [counterPhase,setCounterPhase]=useState<"review"|"confirmed">("review");
  const [pickupCode,setPickupCode]=useState<string|null>(null);
  const [codeOpen,setCodeOpen]=useState(false);
  const [codeEntry,setCodeEntry]=useState("");
  const [codeError,setCodeError]=useState<string|null>(null);
  const [idleWarn,setIdleWarn]=useState<number|null>(null);
  const [bulkPrices,setBulkPrices]=useState<Record<string,number>>({});
  useEffect(()=>{
    const load=()=>{try{setBulkPrices(JSON.parse(window.localStorage.getItem("puffbuddy.bulkPrices")||"{}"));}catch{setBulkPrices({});}};
    load(); window.addEventListener("puffbuddy-bulk-prices",load);
    return ()=>window.removeEventListener("puffbuddy-bulk-prices",load);
  },[]);
  const priceOf=(p:Sku)=>bulkPrices[bulkSeriesKey(p.brand,p.series)]??bulkPrices[p.brand]??bulkPrices["All brands"]??p.price;
  const stockOf=(p:Sku)=>p.stock_label??"Ask staff";
  const [attractSettings,setAttractSettings]=useState<AttractSettings>(ATTRACT_DEFAULTS);
  const [exploreSettings,setExploreSettings]=useState<ExploreSettings>(EXPLORE_DEFAULTS);
  /* Browse look chosen by the admin (kiosk_settings on the kiosk database).
     Cached on the device so the first paint matches; refreshed on load and
     whenever the kiosk goes back to the welcome screen. */
  const [kioskLook,setKioskLook]=useState<KioskLook>(DEFAULT_KIOSK_LOOK);
  const [brandMenuOpen,setBrandMenuOpen]=useState(false);
  const [lookSaveStatus,setLookSaveStatus]=useState<"idle"|"saving"|"saved"|"failed">("idle");
  const changeKioskLook=useCallback((look:KioskLook)=>{
    if(!adminSession)return;
    setLookSaveStatus("saving");
    void adminSession.saveLook(look).then(ok=>{
      if(ok){setKioskLook(look);try{window.localStorage.setItem(KIOSK_LOOK_CACHE,look);}catch{ /* private mode */ }}
      setLookSaveStatus(ok?"saved":"failed");
    });
  },[adminSession]);
  const refreshKioskLook=useCallback(()=>{
    void fetchKioskLook().then(look=>{
      if(!look)return;
      setKioskLook(look);
      try{window.localStorage.setItem(KIOSK_LOOK_CACHE,look);}catch{ /* private mode */ }
    });
  },[]);
  useEffect(()=>{
    try{const cached=window.localStorage.getItem(KIOSK_LOOK_CACHE); if(cached)setKioskLook(sanitizeKioskLook(cached));}catch{ /* keep default */ }
    refreshKioskLook();
  },[refreshKioskLook]);
  useEffect(()=>{ if(screen==="attract")refreshKioskLook(); },[screen,refreshKioskLook]);
  useEffect(()=>{ if(!notice)return;
    const t=setTimeout(()=>setNotice(null),3600); return ()=>clearTimeout(t);
  },[notice]);
  const searchRef=useRef<HTMLInputElement|null>(null);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);

  useEffect(()=>{
    try{
      /* The on-device admin PIN was retired 2026-12-30; drop leftovers. */
      window.localStorage.removeItem("puffbuddy.adminPin");
      const raw=window.localStorage.getItem(ATTRACT_STORAGE_KEY);
      if(raw)setAttractSettings(sanitizeAttractSettings(JSON.parse(raw)));
      const rawEx=window.localStorage.getItem(EXPLORE_STORAGE_KEY);
      if(rawEx){const clean=sanitizeExploreSettings(JSON.parse(rawEx));
        setExploreSettings(clean);
        /* Persist one-time migration so later explicit toggles stick. */
        window.localStorage.setItem(EXPLORE_STORAGE_KEY,JSON.stringify(clean));}
    }catch{ /* keep defaults */ }
  },[]);
  const updateAttractSettings=useCallback((next:AttractSettings)=>{
    const clean=sanitizeAttractSettings(next);
    setAttractSettings(clean);
    try{window.localStorage.setItem(ATTRACT_STORAGE_KEY,JSON.stringify(clean));}catch{ /* private mode */ }
  },[]);
  const updateExploreSettings=useCallback((next:ExploreSettings)=>{
    const clean=sanitizeExploreSettings(next);
    setExploreSettings(clean);
    try{window.localStorage.setItem(EXPLORE_STORAGE_KEY,JSON.stringify(clean));}catch{ /* private mode */ }
  },[]);

  /* Voice search (D-018). The handler needs the grouped catalog defined
     further down, so it is reached through a ref. */
  const heardRef=useRef<(alternatives:string[])=>void>(()=>{});
  const {available:voiceReady,listening,interim,toggle:toggleVoice,
    cancel:cancelVoice,recheck:recheckVoice}=useVoiceSearch({lang,
    onHeard:useCallback((a:string[])=>heardRef.current(a),[]),
    onError:useCallback((e:VoiceError)=>setNotice(t(
      e==="unavailable"?"Voice search isn’t available right now. Please type instead."
      :e==="network"?"Voice search needs internet. Please type instead."
      :"I didn’t hear anything. Tap the mic and try again.")),[t])});
  useEffect(()=>{if(screen!=="explore")cancelVoice();},[screen,cancelVoice]);
  /* Idle/session reset keeps any saved pickup code on the device so the
     customer can recover the list with "Have a code?" (2h expiry). */
  const reset=useCallback(()=>{setScreen("attract");setMode("results");setCardTab("mood");
    setQuery("");setFilters(EMPTY_FILTERS);setFiltersOpen(false);
    setSelectedVariant({});setCompare([]);setCounter({});setPickupCode(null);
    setCounterPhase("review");setNotice(null);
    if(detailCloseTimerRef.current){clearTimeout(detailCloseTimerRef.current);detailCloseTimerRef.current=null;}
    setDetail(null);setDetailPhase("idle");setDetailSourceKey(null);detailOriginRectRef.current=null;browsePosRef.current=null;
    setPage(0);setShowCompare(false);
    setShowCounter(false);setCodeOpen(false);setIdleWarn(null);
    setSearchDocked(false);searchFlipRef.current=null;
    setLang("en");setVoiceNote(null);setAdOpen(null);cancelVoice();recheckVoice();},[cancelVoice,recheckVoice]);
  /* Leaving admin for any other screen ends the session at once, so the
     lock always asks for email + code. 5 idle minutes in admin resets. */
  const endAdminSession=useCallback(()=>{
    void adminSession?.signOut(); setAdminSession(null);
  },[adminSession]);
  useEffect(()=>{if(screen!=="admin"&&adminSession)endAdminSession();},
    [screen,adminSession,endAdminSession]);
  useAdminIdle(screen==="admin",reset);
  /* State-aware idle (spec 2026-12-20): browse/no-selection resets
     directly at 90s with no modal; selection/compare warns at 60s
     with a 15s "Still browsing?" countdown; Review/pickup gets
     2.5 minutes. Settings idleSec 0 = off; 45 shortens
     plain browsing to 45s (it did nothing before D-023).
     Activity = pointer/touch/key/input/scroll only. */
  const counterIds=Object.keys(counter);
  const counterCount=Object.values(counter).reduce((a,b)=>a+b,0);
  const hasSelection=counterCount>0||compare.length>0;
  const idleOff=exploreSettings.idleSec===0;
  const idlePlan=showCounter||codeOpen
    ? {totalMs:150_000,warnMs:15_000}
    : hasSelection ? {totalMs:75_000,warnMs:15_000}
    : {totalMs:exploreSettings.idleSec===45?45_000:90_000,warnMs:0};
  useEffect(()=>{
    if(screen==="attract"||screen==="admin"||idleOff){setIdleWarn(null);return;}
    let warnTimer:ReturnType<typeof setTimeout>|null=null;
    let tick:ReturnType<typeof setInterval>|null=null;
    const clearAll=()=>{if(timer.current)clearTimeout(timer.current);
      if(warnTimer)clearTimeout(warnTimer); if(tick)clearInterval(tick);};
    const arm=()=>{clearAll(); setIdleWarn(null);
      if(idlePlan.warnMs>0)warnTimer=setTimeout(()=>{
        let left=Math.ceil(idlePlan.warnMs/1000); setIdleWarn(left);
        tick=setInterval(()=>{left-=1; setIdleWarn(Math.max(left,0));},1000);
      },Math.max(idlePlan.totalMs-idlePlan.warnMs,0));
      timer.current=setTimeout(reset,idlePlan.totalMs);};
    const ev:(keyof WindowEventMap)[]=
      ["pointerdown","keydown","touchstart","input","scroll"];
    ev.forEach(e=>window.addEventListener(e,arm,{passive:true,capture:true}));
    arm();
    return ()=>{ev.forEach(e=>window.removeEventListener(e,arm,{capture:true}));
      clearAll();};
  },[screen,reset,idleOff,idlePlan.totalMs,idlePlan.warnMs]);
  /* Escape closes the topmost overlay (keyboard/accessibility;
     kiosk touch flow unchanged). */
  useEffect(()=>{const onKey=(e:KeyboardEvent)=>{if(e.key!=="Escape")return;
      if(adOpen)setAdOpen(null);
      else if(filtersOpen)closeFiltersRef.current();
      else if(codeOpen)setCodeOpen(false);
      else if(showCounter)setShowCounter(false);
      else if(showCompare)setShowCompare(false);
      else if(detail)closeDetailRef.current();};
    window.addEventListener("keydown",onKey);
    return ()=>window.removeEventListener("keydown",onKey);},
    [adOpen,filtersOpen,codeOpen,showCounter,showCompare,detail]);
  /* Persist selection+code once a code exists; clear when emptied. */
  useEffect(()=>{
    try{
      if(pickupCode&&counterCount>0)
        window.localStorage.setItem(PICKUP_STORAGE_KEY,JSON.stringify(
          {code:pickupCode,
           ids:Object.entries(counter).flatMap(([id,q])=>Array(q).fill(id)),
           expiresAt:Date.now()+PICKUP_TTL_MS}));
      else if(pickupCode&&counterCount===0){
        window.localStorage.removeItem(PICKUP_STORAGE_KEY); setPickupCode(null);
      }
    }catch{ /* private mode */ }
  },[pickupCode,counter,counterCount]);

  const [dbCatalog,setDbCatalog]=useState<Sku[]|null>(null);
  const [dbState,setDbState]=useState<"loading"|"db"|"unavailable">("loading");
  useEffect(()=>{
    const url=`${SUPABASE_URL}/rest/v1/flavors?status=eq.published&select=id,name,family,tags,short_description,sweetness,cooling,sourness,series(name,brands(name)),product_images(role,variant_id,public_url,card_url,width,height),variants(id,format,strength_kind,nicotine_percent,puff_count,price_cents,in_stock,stock_qty)&order=id&limit=1000`;
    const LAST_GOOD_KEY="puffbuddy.lastGoodCatalog.v1";
    // Ops products without a kiosk picture stay hidden, including ones saved earlier on this device.
    const withImages=(skus:Sku[])=>skus.filter(s=>{
      const opsId=(s as Sku & {ops_product_id?:string}).ops_product_id;
      if(!opsId) return true;
      return Boolean(getProductMedia({brand:s.brand,series:s.series,flavor_name:s.flavor_name,variant_id:s.variant_id??null,image_url:s.image_url,card_image_url:s.card_image_url,media_assets:s.media_assets},"kiosk-tile").src);
    });
    const showLastGood=()=>{
      try{
        const saved=JSON.parse(window.localStorage.getItem(LAST_GOOD_KEY)||"null");
        if(Array.isArray(saved)&&saved.length){const shown=withImages(saved as Sku[]);if(shown.length){setDbCatalog(shown);setDbState("db");return;}}
      }catch{ /* private mode */ }
      setDbState("unavailable"); /* never the sample products */
    };
    const saveLastGood=(skus:Sku[])=>{
      try{ window.localStorage.setItem(LAST_GOOD_KEY,JSON.stringify(skus)); }catch{ /* quota / private mode */ }
    };
    // With CATALOG_SOURCE=ops, /api/catalog serves the Ops master catalog.
    fetch("/api/catalog",{cache:"no-store"}).then(async r=>{
      const body=await r.json().catch(()=>null);
      if(!r.ok&&body&&body.source==="ops"){ showLastGood(); return; }
      if(body&&body.source==="ops"&&Array.isArray(body.skus)&&body.skus.length){
        setDbCatalog(withImages(body.skus as Sku[]));setDbState("db");
        if(!body.stale)saveLastGood(body.skus as Sku[]);
        return;
      }
      if(body&&body.source==="ops"){ showLastGood(); return; }
      // Flag off (or /api/catalog unreachable): the current kiosk database, as before.
      const res=await fetch(url,{headers:supabaseHeaders});
      if(!res.ok) throw new Error(String(res.status));
      const rows:DbPublished[]=await res.json();
      if(rows.length){const skus=toSkus(rows);setDbCatalog(skus);setDbState("db");saveLastGood(skus);}
      else showLastGood();
    }).catch(()=>showLastGood());
  },[]);
  // No sample flash: counts/cards wait for the catalog; samples are never shown.
  const baseGroups=useMemo(()=>groupFlavors(dbCatalog??[]),[dbCatalog]);
  /* Spanish search: each flavor also answers to its Spanish line, and
     the typed/spoken text is reduced to the same plain words. */
  const groups=useMemo(()=>lang==="es"?spanishGroups(baseGroups):baseGroups,[baseGroups,lang]);
  const searchText=lang==="es"?spanishSearch(query):query;
  const hits=useMemo(()=>searchGroups(groups,searchText,filters),[groups,searchText,filters]);
  /* Counter lookups use the same grouped catalog as tiles. Seed
     fallback SKUs are only consulted in seed mode, never mixed into
     a live DB session (stale pickup ids simply do not render). */
  const counterSkuById=useMemo(()=>{const m=new Map<string,Sku>();
    groups.forEach(g=>g.variants.forEach(v=>m.set(v.id,v)));
    return m;},[groups]);
  /* Flavor chips live in the filter drawer (Reddy 2026-12-20).
     Count = exact scoped grid count after tapping: same
     searchGroups matching with current filters applied. */
  const familyCounts=useMemo(()=>Object.fromEntries(FAMILY_CHIPS.map(f=>
    [f,searchGroups(groups,f,filters).length])),
    [groups,filters]);
  /* Browse tiles: 4 columns, 2 rows, matching the owner's browse mockups. */
  const capacity=4;
  /* A-Z within mood/brand/series (search score first when querying):
     flavor finding beats brand-diversifying the first screen. */
  const orderedHits=hits;
  /* The ad always holds the bottom-right cell, so flavors never move
     under it. Three rows already leave a spare cell there. */
  const cells=4;
  const perPage=ads.length>0?Math.min(capacity,cells-1):capacity;
  const pageCount=Math.max(1,Math.ceil(orderedHits.length/perPage));
  const safePage=Math.min(page,pageCount-1);
  const visibleHits=orderedHits.slice(safePage*perPage,(safePage+1)*perPage);
  useEffect(()=>{setPage(0);},[query,filters,mode]);
  /* Visible search glide (FLIP): animate the same search pill from
     its measured previous rect to its new rect. Previous keyframe
     started near-final with instant swap and read as a jump. */
  useLayoutEffect(()=>{
    const el=searchbarRef.current; const prev=searchFlipRef.current;
    searchFlipRef.current=null;
    if(!el||!prev||screen!=="explore")return;
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const next=el.getBoundingClientRect();
    const dx=prev.x-next.x, dy=prev.y-next.y;
    if(Math.abs(dx)<2&&Math.abs(dy)<2&&Math.abs(prev.width-next.width)<2)return;
    const docked=searchDocked||mode==="results";
    /* Scale FLIP (not width keyframes): width+%transform snapped at
       the end in measurement. Center-to-center translate + scale
       interpolates x/y/w/h smoothly with no end snap. */
    const cdx=(prev.x+prev.width/2)-(next.x+next.width/2);
    const cdy=(prev.y+prev.height/2)-(next.y+next.height/2);
    const sx=prev.width/next.width, sy=prev.height/next.height;
    const base=docked?"translate(-50%,0)":"translate(0,0)";
    const anim=el.animate(
      [{transform:`${base} translate(${cdx}px,${cdy}px) scale(${sx},${sy})`},
       {transform:`${base} translate(0,0) scale(1,1)`}],
      {duration:550,easing:"cubic-bezier(0.22,0.61,0.36,1)",fill:"both"});
    anim.finished.then(()=>anim.cancel()).catch(()=>{});
  },[searchDocked,mode,screen]);
  const counts=useMemo(
    ()=>filtersOpen?filterCounts(groups,searchText,filters):null,[filtersOpen,groups,searchText,filters]);
  /* Every option the catalog has keeps its place in the filter window;
     one with no match right now is greyed out, so nothing jumps. */
  const allCounts=useMemo(()=>filterCounts(groups,"",EMPTY_FILTERS),[groups]);
  const allFamilies=useMemo(()=>FAMILY_CHIPS.filter(f=>searchGroups(groups,f,EMPTY_FILTERS).length>0),[groups]);
  const activeCount=activeFilterCount(filters);
  const filterBadgeCount=activeCount-(filters.series?1:0);
  const correction=useMemo(
    ()=>searchText.trim()&&hits.length>0?searchCorrection(groups,searchText):null,
    [groups,searchText,hits.length]);
  const brandSeries=useMemo(()=>filters.brand
    ? [...new Set(groups.filter(g=>g.brand===filters.brand).map(g=>g.series))].sort()
        .map(sn=>({name:sn,count:searchGroups(groups,searchText,{...filters,series:sn}).length}))
    : [],[groups,filters,searchText]);
  const pageAd=ads.length>0?ads[safePage%ads.length]:null;
  const tileAd=screen==="explore"&&mode==="results"&&orderedHits.length>0?pageAd:null;
  useEffect(()=>{if(tileAd)countAd(tileAd,"tile");},[tileAd,safePage]);
  const dockVisible=compare.length>0||counterCount>0;
  useEffect(()=>{ if(screen==="explore"&&!cutouts){let live=true;loadCutoutManifest().then(m=>{if(live)setCutouts(m);});return ()=>{live=false;}} },[screen,detail,cutouts]);
  const detailGroup=detail
    ? groups.find(g=>g.variants.some(v=>v.id===detail.id)) : undefined;
  /* Compare vs selected (Reddy iPad 2026-12-20): Add-selected and
     compare-icon sets are separate, which read as a broken count
     (2 selected, Compare said "add 1 more"). If the compare set has
     fewer than 2 but >=2 are selected, Compare compares the
     selection (cap 4, existing max) and says so. A compare set of
     >=2 (tile scale icons) takes precedence, labeled Compare (M)
     beside the distinct "N selected" tray count. */
  const compareCap=exploreSettings.compareCap;
  const selectedGroupKeys=[...new Set(counterIds.map(id=>
    groups.find(g=>g.variants.some(v=>v.id===id))?.key).filter(Boolean)as string[])];
  const compareFromSelection=compare.length<2&&selectedGroupKeys.length>=2;
  const compareCount=compare.length>=2?compare.length
    :Math.min(selectedGroupKeys.length,compareCap);
  const openCompare=()=>{
    if(compareFromSelection)setCompare(selectedGroupKeys.slice(0,compareCap));
    setShowCompare(true);
  };
  const toggleCompare=(groupKey:string,flavorName:string)=>{
    if(compare.includes(groupKey))setCompare(compare.filter(x=>x!==groupKey));
    else if(compare.length>=compareCap)
      setNotice(t("Compare holds {n} flavors — remove one to add another.",{n:compareCap}));
    else {setCompare([...compare,groupKey]);
      setNotice(t("{name} added to compare.",{name:flavorName}));}
  };

  /* Spoken text lands in the same search as typed text. */
  heardRef.current=(alternatives)=>{
    const found=resolveSpoken(alternatives,groups,filters,lang);
    if(!found)return;
    if(mode==="idle"&&!searchDocked)captureSearchFlip();
    if(found.clearFilters)setFilters(EMPTY_FILTERS);
    setFiltersOpen(false);setQuery(found.query);setMode("results");
    const message=voiceMessage(found,lang);
    setVoiceNote(message?{message,shown:found.query}:null);
  };
  const switchLang=(next:Lang)=>{
    if(next===lang)return;
    cancelVoice();recheckVoice();setNotice(null);setVoiceNote(null);setLang(next);
    /* A search typed in one language rarely works in the other. */
    if(query.trim()){
      const chip=FAMILY_CHIPS.find(f=>translateValue(lang,f).toLowerCase()===query.trim().toLowerCase());
      if(chip)setQuery(translateValue(next,chip));
      else if(searchGroups(next==="es"?spanishGroups(baseGroups):baseGroups,
        next==="es"?spanishSearch(query):query,filters).length===0)clearQuery();
    }
  };
  const langToggle=<div className="ex-lang" role="group" aria-label="Language / Idioma"
    onClick={e=>e.stopPropagation()}>
    {(["en","es"] as const).map(l=><button key={l} type="button" lang={l}
      className={lang===l?"on":""} aria-pressed={lang===l}
      aria-label={l==="en"?"English":"Español"} onClick={()=>switchLang(l)}>{l.toUpperCase()}</button>)}
  </div>;
  /* The nicotine warning always stays in English; Spanish is added. */
  const warning=(m:Msg="WARNING: This product contains nicotine. Nicotine is an addictive chemical.")=>
    <p className="m1-warning"><span lang="en">{m}</span>
      {lang==="es"&&<span lang="es" className="m1-warning-es">{t(m)}</span>}</p>;

  /* Clear/X navigation (Reddy bug 2026-12-19): never strand the
     customer in an all-flavors grid with no context. Clearing the
     query / Clear all / removing the last context chip returns to
     Home discovery (Mood/Brand). Search X inside a brand/mood
     context returns to that context grid; otherwise Home. X never
     goes to attract/age gate. */
  const finishCloseDetail=useCallback(()=>{
    if(detailCloseTimerRef.current){clearTimeout(detailCloseTimerRef.current);detailCloseTimerRef.current=null;}
    setDetail(null);
    setDetailPhase("idle");
    setDetailSourceKey(null);
    detailOriginRectRef.current=null;
    const saved=browsePosRef.current;
    if(saved){
      setPage(saved.page);
      if(resultsRef.current)resultsRef.current.scrollTop=saved.resultsScrollTop;
      if(gridRef.current)gridRef.current.scrollTop=saved.gridScrollTop;
      if(typeof requestAnimationFrame==="function"){
        requestAnimationFrame(()=>{
          if(resultsRef.current)resultsRef.current.scrollTop=saved.resultsScrollTop;
          if(gridRef.current)gridRef.current.scrollTop=saved.gridScrollTop;
        });
      }
    }
  },[]);
  const openDetail=useCallback((p:Sku,groupKey:string,tileEl?:HTMLElement|null)=>{
    if(detailCloseTimerRef.current){clearTimeout(detailCloseTimerRef.current);detailCloseTimerRef.current=null;}
    browsePosRef.current={
      page:safePage,
      resultsScrollTop:resultsRef.current?.scrollTop??0,
      gridScrollTop:gridRef.current?.scrollTop??0,
    };
    const visualEl=tileEl?.querySelector<HTMLElement>(".ex-visual")??tileEl??null;
    detailOriginRectRef.current=visualEl?visualEl.getBoundingClientRect():null;
    setDetailSourceKey(groupKey);
    setDetail(p);
    setDetailPhase(prefersReducedMotion()?"open":"opening");
  },[safePage]);
  const closeDetail=useCallback((immediate=false)=>{
    if(!detail)return;
    if(immediate||prefersReducedMotion()){
      finishCloseDetail();
      return;
    }
    if(detailPhase==="closing")return;
    setDetailPhase("closing");
    const heroEl=detailHeroRef.current;
    let targetRect=detailOriginRectRef.current;
    if(detailSourceKey&&gridRef.current){
      const match=Array.from(gridRef.current.querySelectorAll<HTMLElement>(".ex-tile"))
        .find(el=>el.dataset.groupKey===detailSourceKey);
      const vis=match?.querySelector<HTMLElement>(".ex-visual")??match??null;
      if(vis)targetRect=vis.getBoundingClientRect();
    }
    if(heroEl&&targetRect&&targetRect.width>0&&targetRect.height>0){
      const cur=heroEl.getBoundingClientRect();
      if(cur.width>0&&cur.height>0){
        const dx=(targetRect.left+targetRect.width/2)-(cur.left+cur.width/2);
        const dy=(targetRect.top+targetRect.height/2)-(cur.top+cur.height/2);
        const scale=Math.max(0.28,Math.min(1,targetRect.width/cur.width));
        heroEl.style.transform=`translate3d(${dx}px,${dy}px,0) scale(${scale})`;
      }
    }
    if(detailCloseTimerRef.current)clearTimeout(detailCloseTimerRef.current);
    detailCloseTimerRef.current=setTimeout(finishCloseDetail,350);
  },[detail,detailPhase,detailSourceKey,finishCloseDetail]);
  const closeDetailRef=useRef<(immediate?:boolean)=>void>(()=>{});
  closeDetailRef.current=closeDetail;
  useLayoutEffect(()=>{
    if(detailPhase!=="opening")return;
    const heroEl=detailHeroRef.current;
    const origin=detailOriginRectRef.current;
    let raf1=0,raf2=0;
    if(heroEl&&origin&&origin.width>0&&origin.height>0){
      const target=heroEl.getBoundingClientRect();
      if(target.width>0&&target.height>0){
        const dx=(origin.left+origin.width/2)-(target.left+target.width/2);
        const dy=(origin.top+origin.height/2)-(target.top+target.height/2);
        const scale=Math.max(0.28,Math.min(1,origin.width/target.width));
        heroEl.style.transition="none";
        heroEl.style.transform=`translate3d(${dx}px,${dy}px,0) scale(${scale})`;
        raf1=requestAnimationFrame(()=>{
          raf2=requestAnimationFrame(()=>{
            heroEl.style.transition="";
            heroEl.style.transform="translate3d(0,0,0) scale(1)";
            setDetailPhase("open");
          });
        });
        return ()=>{cancelAnimationFrame(raf1);cancelAnimationFrame(raf2);};
      }
    }
    raf1=requestAnimationFrame(()=>setDetailPhase("open"));
    return ()=>cancelAnimationFrame(raf1);
  },[detailPhase,detail]);
  useEffect(()=>()=>{if(detailCloseTimerRef.current)clearTimeout(detailCloseTimerRef.current);},[]);

  const goHomeDiscovery=useCallback(()=>{
    if(detailCloseTimerRef.current){clearTimeout(detailCloseTimerRef.current);detailCloseTimerRef.current=null;}
    setDetail(null);setDetailPhase("idle");setDetailSourceKey(null);
    captureSearchFlip();
    setQuery("");setFilters(EMPTY_FILTERS);setFiltersOpen(false);setMode("results");setBrandMenuOpen(false);
    setSearchDocked(false);
    searchRef.current?.blur();
  },[captureSearchFlip]);
  /* One rule for every way back (2026-12-31, D-023): undo only what was
     tapped. Home comes back when nothing is left to show. */
  const settle=(q:string,next:ExploreFilters)=>{
    if(!q.trim()&&activeFilterCount(next)===0)goHomeDiscovery();
    else{setQuery(q);setFilters(next);setMode("results");}
  };
  const clearQuery=()=>{setVoiceNote(null);settle("",filters);};
  const exitSearch=()=>{clearQuery();searchRef.current?.blur();};
  const clearFilters=()=>settle(query,EMPTY_FILTERS);
  /* Filter panel: choices apply right away; closing shows the result. */
  const closeFilters=(showAll=false)=>{
    setFiltersOpen(false);
    if(!showAll&&!query.trim()&&activeCount===0){if(mode==="results")goHomeDiscovery();return;}
    if(mode==="idle"){captureSearchFlip();setMode("results");}
  };
  closeFiltersRef.current=()=>closeFilters();
  const openAdmin=(from:"attract"|"explore")=>{setAdminReturn(from);setScreen("admin");};
  const setQty=(p:Sku,qty:number)=>{
    setCounter(prev=>{const next={...prev};
      if(qty<=0)delete next[p.id]; else next[p.id]=qty; return next;});
  };
  const addToCounter=(p:Sku)=>{
    setQty(p,(counter[p.id]??0)+1);
    setNotice(t("{name} added to your selection.",{name:p.flavor_name}));
  };
  /* Stepper / Add control: preview variant is decoupled from the
     committed SKU. If the other variant is selected, label says
     "+ Add Pod/Kit" so both can be added without overwriting. */
  const renderAddControl=(p:Sku,g?:FlavorGroup<Sku>,large?:boolean)=>{
    const qty=counter[p.id]??0;
    const otherSelected=g?.variants.some(v=>v.id!==p.id&&(counter[v.id]??0)>0);
    const variantWord=p.format==="pod_refill"?"Pod":p.format==="pod_kit"?"Kit":"";
    if(qty>0)return <div className={`ex-stepper${large?" large":""}`}
      role="group" aria-label={t("{name} quantity",{name:p.flavor_name})}>
      <button type="button" aria-label={t("Remove one {name}",{name:p.flavor_name})}
        onClick={e=>{e.stopPropagation();setQty(p,qty-1);}}>
        <Minus size={18}/></button>
      <span aria-label={t("{n} selected",{n:qty})}>{qty}</span>
      <button type="button" aria-label={t("Add one more {name}",{name:p.flavor_name})}
        onClick={e=>{e.stopPropagation();setQty(p,qty+1);}}>
        <Plus size={18}/></button>
    </div>;
    return <button type="button" className={`ex-add${large?" large":""}`}
      aria-label={t("Add {name} to selection",{name:`${p.flavor_name}${variantWord?` ${variantWord}`:""}`})}
      onClick={e=>{e.stopPropagation();addToCounter(p);}}>
      <Plus size={16}/> {t("Add")}{otherSelected&&variantWord?` ${variantWord}`:""}
    </button>;
  };
  const confirmSelection=()=>{
    const code=pickupCode??String(Math.floor(1000+Math.random()*9000));
    /* Save synchronously at confirmation, before any Start over / reset
       clears the tray, so the code can always restore this selection. */
    try{window.localStorage.setItem(PICKUP_STORAGE_KEY,JSON.stringify(
      {code,ids:Object.entries(counter).flatMap(([id,q])=>Array(q).fill(id)),
       expiresAt:Date.now()+PICKUP_TTL_MS}));}catch{ /* private mode */ }
    setPickupCode(code);
    setCounterPhase("confirmed");
  };
  const startOver=()=>{
    /* Clear only the current tray. The confirmed selection+code stays
       saved on this kiosk (2h) so "Have a pickup code?" can restore it. */
    setPickupCode(null); setCounter({}); setCounterPhase("review");
    setShowCounter(false); goHomeDiscovery();
  };
  const restoreByCode=(code:string)=>{
    const saved=loadPickup();
    if(saved&&saved.code===code&&saved.ids.length>0){
      setCounter(saved.ids.reduce<Record<string,number>>((m,id)=>({...m,[id]:(m[id]??0)+1}),{})); setPickupCode(saved.code);
      setCounterPhase("confirmed"); setCodeOpen(false); setCodeEntry("");
      setCodeError(null);
      if(screen==="attract")setScreen("age");
      setNotice(t("Selection restored. Review it in your tray."));
    } else setCodeError(t("That code didn't match a saved selection on this kiosk, or it expired."));
  };
  const pickVariant=(g:FlavorGroup<Sku>,matched:Sku[]):Sku=>{
    const chosen=g.variants.find(v=>v.id===selectedVariant[g.key]);
    if(chosen&&matched.some(v=>v.id===chosen.id))return chosen;
    return matched[0]??g.variants[0];
  };
  const blurOnEmptyTap=(e:ReactPointerEvent)=>{
    if(e.target===e.currentTarget)searchRef.current?.blur();
  };

  /* What each tab of the filter panel offers right now (D-023). */
  const flavorOn=(f:string)=>query.trim().toLowerCase()===td(f).toLowerCase();
  const filterGroups=filtersOpen&&counts?([
    {id:"flavor",label:t("Flavor"),options:allFamilies.map(f=>({key:f,label:td(f),sub:"",on:flavorOn(f),
      off:!familyCounts[f],pick:()=>{setVoiceNote(null);setQuery(flavorOn(f)?"":td(f));}}))},
    {id:"strength",label:t("Strength"),options:STRENGTH_FILTERS.filter(x=>allCounts.strength[x]>0).map(x=>({key:x,label:x as string,
      sub:td(STRENGTH_SUBLABELS[x]),on:filters.strength===x,off:!counts.strength[x],
      pick:()=>setFilters(f=>({...f,strength:f.strength===x?null:x}))}))},
    {id:"brand",label:t("Brand"),options:Object.keys(allCounts.brand).filter(b=>allCounts.brand[b]>0).map(b=>({key:b,label:b,sub:"",
      on:filters.brand===b,off:!counts.brand[b],pick:()=>setFilters(f=>({...f,brand:f.brand===b?null:b,series:null}))}))},
    {id:"mood",label:t("Mood"),options:MOODS.filter(m=>allCounts.mood[m.id]>0).map(m=>({key:m.id,label:td(m.label),sub:"",
      on:filters.mood===m.id,off:!counts.mood[m.id],pick:()=>setFilters(f=>({...f,mood:f.mood===m.id?null:m.id}))}))},
  ]):[];
  const filterPanel=filterGroups.length>0&&<FilterPanel t={t} groups={filterGroups} tab={filterTab} onTab={setFilterTab}
    count={hits.length} canClear={activeCount>0||query.trim()!==""} onShow={()=>closeFilters(true)}
    onClear={()=>{setVoiceNote(null);setQuery("");setFilters(EMPTY_FILTERS);}}/>;
  /* Filters in use, always visible above the results. The search word
     stays in the search box, so it is not repeated here. */
  const activeChips=activeCount>0&&
    <div className="ex-activechips" role="group" aria-label={t("Active filters")}>
      {([["mood",td(MOODS.find(m=>m.id===filters.mood)?.label??""),{mood:null}],
        ["brand",filters.brand??"",{brand:null,series:null}],
        ["strength",td(filters.strength?.endsWith("%")?`${filters.strength} nicotine`:filters.strength??""),{strength:null}],
      ] as const).filter(([k])=>filters[k]).map(([k,label,off])=>
        <button key={k} type="button" className="ex-activechip"
          aria-label={t("Remove filter {name}",{name:label})}
          onClick={()=>settle(query,{...filters,...off})}>{label} <X size={15}/></button>)}
      {filterBadgeCount>1&&<button type="button" className="ex-clearall" onClick={goHomeDiscovery}>{t("Clear all")}</button>}
    </div>;
  const renderTile=(hit:(typeof visibleHits)[number],i:number)=>{
    const g=hit.group;
    const p=pickVariant(g,hit.matchedVariants);
    const inCompare=compare.includes(g.key);
    const selected=g.variants.some(v=>(counter[v.id]??0)>0);
    const price=priceOf(p);
    const priceLabel=price===null?t("Ask staff"):Number.isInteger(price)?`$${price}`:`$${price.toFixed(2)}`;
    const tileSrc=getProductMedia(p,"product-page-hero").src;
    const tileCut=cutoutFromManifest(cutouts,tileSrc);
    const useCut=Boolean(tileCut&&!cutoutFailed[tileCut]);
    const isFlightSource=detail!==null&&detailSourceKey===g.key;
    return <article key={g.key}
      data-group-key={g.key}
      className={`ex-tile br-tile${selected?" selected":""}${isFlightSource?" dk-flight-source":""}`}
      style={{...productGlowStyle(p),animationDelay:`${i*45}ms`}}
      onClick={e=>openDetail(p,g.key,e.currentTarget)}>
      <div className={`br-photo${useCut?" is-cutout":" is-photo"}`}>
        <button type="button"
          className={inCompare?"ex-comparebtn br-compare on":"ex-comparebtn br-compare"}
          aria-label={t(inCompare?"Remove {name} from compare":"Add {name} to compare",{name:g.flavorName})}
          aria-pressed={inCompare} title={t("Compare")}
          onClick={e=>{e.stopPropagation();toggleCompare(g.key,g.flavorName);}}>
          <Scale size={16}/></button>
        <button type="button" className={selected?"br-bookmark on":"br-bookmark"}
          aria-pressed={selected}
          aria-label={t(selected?"Remove {name} from My List":"Save {name} to My List",{name:g.flavorName})}
          onClick={e=>{e.stopPropagation();
            if(selected){setCounter(prev=>{const next={...prev};for(const v of g.variants)delete next[v.id];return next;});
              setNotice(t("{name} removed from My List.",{name:g.flavorName}));}
            else addToCounter(p);}}>
          <Bookmark size={18} strokeWidth={1.8} fill={selected?"currentColor":"none"}/></button>
        {useCut
          ? <img className="br-cutout" src={tileCut!} alt={`${g.brand} ${g.series} ${g.flavorName}`} draggable={false} loading="lazy"
              onError={()=>setCutoutFailed(prev=>({...prev,[tileCut!]:true}))}/>
          : <ProductImage product={p} surface="kiosk-tile"/>}
      {g.variants.length>1&&<div className="ex-chips br-variants" role="group"
        aria-label={t("{name} strengths",{name:g.flavorName})}>
        {g.variants.map(v=><button key={v.id} type="button"
          className={v.id===p.id?"ex-chip on":"ex-chip"} aria-pressed={v.id===p.id}
          onClick={e=>{e.stopPropagation();
            setSelectedVariant(prev=>({...prev,[g.key]:v.id}));}}>
          {(counter[v.id]??0)>0&&<span className="ex-variant-dot"
            aria-label={t("selected")}>✓</span>}{variantLabel(v)}</button>)}
      </div>}
      </div>
      <p className="ex-eyebrow br-eyebrow">{filters.brand?g.series:`${g.brand} · ${g.series}`}</p>
      <h2>{g.flavorName}</h2>
      {flavorLine(g.flavorName)&&<p className="ex-flavor-es" lang="es">{flavorLine(g.flavorName)}</p>}
      <div className="br-foot">
        {exploreSettings.showPrice&&<span className="ex-price br-price">{priceLabel}</span>}
        <div className="ex-tileactions br-add">{renderAddControl(p,g)}</div>
      </div>
    </article>;
  };

  return <>
    <section className="orientation-guard" role="status"><div className="orientation-card">
      <div className="orientation-icon"><RotateCw size={30} strokeWidth={1.6}/></div>
      <p className="orientation-eyebrow">{brandConfig.name.toUpperCase()} KIOSK</p>
      <h1>{t("Turn your iPad sideways")}</h1><p>{t("Designed for landscape. Rotate to continue.")}</p>
    </div></section>

    <main className={`m1-shell m1-screen-${screen} br-look-${kioskLook}`} data-look={kioskLook} aria-label={`${brandConfig.name} in-store kiosk`}>
      {(screen==="attract"||screen==="age")&&<>
        <header className="m1-top">
          <span className="m1-wordmark"><span className="m1-mark">p</span>{brandConfig.name}</span>
          <div className="ex-header-right">{langToggle}
          <Pill variant="icon" className="ex-adminbtn" aria-label="Admin settings" title="Admin settings"
            onClick={()=>openAdmin("attract")}><LockKeyhole size={17}/></Pill></div>
        </header>
        {screen==="attract"&&<section
          className={`m1-attract m1-screen-enter m1-attract-tap${ads.length>0?" with-ad":""}`}
          role="button" tabIndex={0} aria-label={t("Tap anywhere to explore {name}, 21 and older",{name:brandConfig.name})}
          onClick={()=>setScreen("age")}
          onKeyDown={e=>{if(e.target===e.currentTarget&&(e.key==="Enter"||e.key===" "))setScreen("age");}}>
          {ads.length>0&&<IdleAd ads={ads} lang={lang}/>}
          <h1>{td(brandConfig.tagline)}</h1>
          <AttractCarousel settings={attractSettings}/>
          <div className="m1-startrow">
            <Pill variant="dark" size="lg" active className="m1-start" onClick={()=>setScreen("age")}>{t("Tap to start")} <ArrowRight size={19}/></Pill>
            <button type="button" className="have-code"
              onClick={e=>{e.stopPropagation();setCodeOpen(true);setCodeEntry("");setCodeError(null);}}>
              {t("Have a pickup code?")}</button>
          </div>
          {warning()}
        </section>}
        {screen==="age"&&<section className="m1-attract"><div className="m1-agecard">
          <div className="m1-age" aria-hidden="true">21<span>+</span></div>
          <h2>{t("Are you 21")} <span>{t("or older?")}</span></h2>
          <p>{t("Please have your ID ready.")}</p>
          {warning()}
          <Pill variant="outline" size="lg" className="m1-age-yes ex-ghost-cta" onClick={()=>setScreen("explore")}>{t("Yes, I’m 21 or older")} <ArrowRight size={19}/></Pill>
          <Pill variant="outline" size="md" className="m1-age-no" onClick={reset}>{t("No, take me back")}</Pill>
        </div></section>}
      </>}

      {screen==="admin"&&!adminSession&&
        <AdminSignIn onSignedIn={setAdminSession} onClose={()=>setScreen(adminReturn)}/>}
      {screen==="admin"&&adminSession&&<div className="m1-screen-wrap m1-screen-enter">
        <div className="rv-tabs" role="group" aria-label="Admin section">
          <button type="button" className={adminTab==="review"?"on":""} aria-pressed={adminTab==="review"}
            onClick={()=>setAdminTab("review")}>Review queue</button>
          <button type="button" className={adminTab==="ads"?"on":""} aria-pressed={adminTab==="ads"}
            onClick={()=>setAdminTab("ads")}>Local ads</button>
          <button type="button" className={adminTab==="settings"?"on":""} aria-pressed={adminTab==="settings"}
            onClick={()=>setAdminTab("settings")}>Settings</button>
        </div>
        {adminTab==="review"
          ? <AdminReview saveReview={adminSession.saveReview} closeLabel={adminReturn==="explore"?"Back to Explore":"Back to attract"}
              onClose={()=>setScreen(adminReturn)}/>
          : adminTab==="ads"
          ? <AdsAdmin api={adminSession.ads} closeLabel={adminReturn==="explore"?"Back to Explore":"Back to attract"}
              onClose={()=>setScreen(adminReturn)}/>
          : <AttractAdmin settings={attractSettings} onChange={updateAttractSettings}
              look={{current:kioskLook,status:lookSaveStatus}} onLookChange={changeKioskLook}
              explore={exploreSettings} onExploreChange={updateExploreSettings}
              closeLabel={adminReturn==="explore"?"Back to Explore":"Back to attract"}
              onClose={()=>setScreen(adminReturn)} onLockSession={reset}/>}
      </div>}

      {screen==="explore"&&<div className={`${searchDocked&&mode==="idle"?"ex-wrap m1-screen-enter ex-search-docked-idle":"ex-wrap m1-screen-enter"}${detail?" mk-detail-open":""}`}>
        <header className="ex-header">
          {/* Logo tap returns to Mood/Brand discovery from any grid;
              selection tray + compare are preserved. */}
          <div className="ex-header-left">
            <button type="button" className="m1-wordmark ex-logobtn"
              aria-label={t("{name} — Home, back to Mood and Brand",{name:brandConfig.name})}
              onClick={goHomeDiscovery}>
              <span className="m1-mark">p</span>{brandConfig.name}</button>
          </div>
          <div className="ex-header-right">{langToggle}
          <Pill variant="icon" className="ex-adminbtn" aria-label="Admin settings" title="Admin settings"
            onClick={()=>openAdmin("explore")}><LockKeyhole size={17}/></Pill></div>
        </header>

        {/* Clear, never dark: a tap anywhere outside the small panel closes it. */}
        {filtersOpen&&<button type="button" className="fx-away" aria-label={t("Close filters")} onClick={()=>closeFilters()}/>}
        {/* One search bar DOM node: glides from hero to header so the
            iPad keyboard/focus survives the move. */}
        <div ref={searchbarRef}
          className={mode==="results"||searchDocked?"ex-searchbar results":"ex-searchbar idle"}
          role="search">
          <Search size={19} className="ex-searchglass" aria-hidden="true"/>
          <input ref={searchRef} value={listening?interim:query} enterKeyHint="search"
            placeholder={listening?t("Listening… say a flavor or brand"):t("Search flavors or brands")}
            aria-label={t("Search flavors, brands, strengths")}
            onFocus={()=>{cancelVoice();if(mode==="idle"&&!searchDocked){
              captureSearchFlip();setSearchDocked(true);}}}
            onBlur={()=>{if(mode==="idle"&&!query.trim()&&searchDocked){
              captureSearchFlip();setSearchDocked(false);}}}
            onChange={e=>{const v=e.target.value;setVoiceNote(null);
              if(detail)closeDetail(true);
              if(mode==="idle"&&!searchDocked)captureSearchFlip();
              setQuery(v);
              if(v.trim()){setFiltersOpen(false);setMode("results");}
              else if(activeCount>0)setMode("results");
              else if(mode==="results")goHomeDiscovery();}}/>
          {mode==="results"&&query.trim()&&<button type="button" className="ex-iconbtn"
              aria-label={t("Clear search, back to browsing")} title={t("Clear search")}
              onClick={exitSearch}><X size={18}/></button>}
            {voiceReady&&<button type="button"
              className={listening?"ex-iconbtn ex-micbtn on":"ex-iconbtn ex-micbtn"}
              aria-label={t(listening?"Stop listening":"Search by voice")}
              title={t(listening?"Stop listening":"Search by voice")}
              aria-pressed={listening}
              onClick={()=>{searchRef.current?.blur();setNotice(null);toggleVoice();}}>
              <Mic size={18}/></button>}
        </div>

        {searchDocked&&mode==="idle"&&<div className="ex-search-spacer" aria-hidden="true"/>}
        {mode==="idle"&&<>
          <section className="ex-hero">
            {cardTab==="mood"
              ? <h1>{t("What flavor are you")} <span>{t("in the mood for?")}</span></h1>
              : <h1>{t("Pick a")} <span>{t("brand")}</span></h1>}
          </section>
          <section className="ex-cards" aria-label={t("Browse by mood or brand")}>
            {dbState==="loading"&&<p className="ex-loading" role="status">{t("Loading flavors…")}</p>}
            <div className="ex-segtoggle" role="group" aria-label={t("Card type")}>
              <button type="button" className={cardTab==="mood"?"on":""}
                aria-pressed={cardTab==="mood"} onClick={()=>setCardTab("mood")}>{t("Mood")}</button>
              <button type="button" className={cardTab==="brand"?"on":""}
                aria-pressed={cardTab==="brand"} onClick={()=>setCardTab("brand")}>{t("Brand")}</button>
            </div>
            <div className="ex-cardrow" key={cardTab}>
              {cardTab==="mood"&&MOODS.filter(m=>groups.some(g=>g.variants.some(v=>matchesMood(v,m.id)))).map((m,i)=>{
                const Icon=MOOD_ICON[m.id];
                const n=groups.filter(g=>g.variants.some(v=>matchesMood(v,m.id))).length;
                return <button key={m.id} type="button" className="ex-bigcard"
                  style={{background:MOOD_TINT[m.id],animationDelay:`${i*60}ms`}}
                  onClick={()=>{captureSearchFlip();setFilters({...EMPTY_FILTERS,mood:m.id});setMode("results");}}>
                  <span className="ex-countbadge" aria-label={t("{n} flavors",{n})}>{n}</span>
                  <span className="ex-bigicon"><Icon size={30} strokeWidth={1.7}/></span>
                  <span className="ex-biglabel">{td(m.label)}</span>
                  <span className="ex-bigsub">{td(m.sub)}</span>
                  <span className="ex-bigexamples">{td(m.examples)}</span>
                </button>;})}
              {cardTab==="brand"&&BRAND_CARDS.filter(b=>groups.some(g=>g.brand===b)).map((b,i)=>{
                const bg=groups.filter(g=>g.brand===b);
                const seriesN=new Set(bg.map(g=>g.series)).size;
                const pcts=[...new Set(bg.flatMap(g=>g.variants)
                  .filter(v=>v.formula!=="nixodine"&&v.nicotine_pct>=0).map(v=>v.nicotine_pct))].sort((a,c)=>a-c);
                const hasNix=bg.some(g=>g.variants.some(v=>v.formula==="nixodine"));
                const range=pcts.length===0?"Nixodine"
                  : pcts.length===1?`${pcts[0]}% nicotine`
                  : `${pcts[0]}%–${pcts[pcts.length-1]}% nicotine`;
                return <button key={b} type="button" className="ex-bigcard ex-brandcard"
                  style={{animationDelay:`${i*60}ms`}}
                  onClick={()=>{captureSearchFlip();setFilters({...EMPTY_FILTERS,brand:b});setMode("results");}}>
                  <span className="ex-countbadge" aria-label={t("{n} flavors",{n:bg.length})}>{bg.length}</span>
                  <span className="ex-bigicon ex-brandinitial">{b.charAt(0)}</span>
                  <span className="ex-biglabel">{b}</span>
                  <span className="ex-bigsub">{t("{n} flavors",{n:bg.length})} · {t("{n} series",{n:seriesN})}</span>
                  <span className="ex-bigsub">{td(range)}{hasNix&&pcts.length>0?" · Nixodine":""}</span>
                </button>;})}
            </div>
            <div className="ex-idlefoot">
              {!dockVisible&&<button type="button" className="have-code"
                onClick={()=>{setCodeOpen(true);setCodeEntry("");setCodeError(null);}}>
                {t("Have a pickup code?")}</button>}
            </div>
          </section>
        </>}

        {mode==="results"&&<div className="br-head" hidden={Boolean(detail)} aria-hidden={detail?true:undefined}>
          <div className="br-titlerow">
            <h1 className="br-title">{query.trim()?t("Search results"):t("Explore flavors")}</h1>
            <div className="br-brandmenu">
              <button type="button" className="br-brandbtn" aria-expanded={brandMenuOpen} aria-haspopup="listbox"
                onClick={()=>setBrandMenuOpen(o=>!o)}>
                {filters.brand??t("Browse by brand")} <ChevronDown size={18} strokeWidth={2}/></button>
              {brandMenuOpen&&<div className="br-brandlist" role="listbox" aria-label={t("Browse by brand")}>
                <button type="button" role="option" aria-selected={!filters.brand}
                  className={!filters.brand?"on":""}
                  onClick={()=>{setFilters(f=>({...f,brand:null,series:null}));setBrandMenuOpen(false);}}>{t("All brands")}</button>
                {[...new Set(groups.map(g=>g.brand))].sort((a,b)=>a.localeCompare(b)).map(b=>
                  <button key={b} type="button" role="option" aria-selected={filters.brand===b}
                    className={filters.brand===b?"on":""}
                    onClick={()=>{setFilters(f=>({...f,brand:b,series:null}));setMode("results");setBrandMenuOpen(false);}}>{b}</button>)}
              </div>}
            </div>
          </div>
          <div className="br-chips" role="group" aria-label={t("Flavor categories")}>
            <button type="button" className={!filters.mood?"br-chip on":"br-chip"} aria-pressed={!filters.mood}
              onClick={()=>setFilters(f=>({...f,mood:null}))}>{t("All flavors")}</button>
            {([["fruity","Fruity"],["extra-icy","Extra icy"],["sweet-dessert","Sweet & dessert"],["mint-menthol","Mint & menthol"],["hookah","Hookah"],["devices","Devices"]] as const)
              .map(([id,label])=><button key={id} type="button"
                className={filters.mood===id?"br-chip on":"br-chip"} aria-pressed={filters.mood===id}
                onClick={()=>setFilters(f=>({...f,mood:f.mood===id?null:id}))}>{t(label)}</button>)}
          </div>
        </div>}

        {mode==="results"&&<section ref={resultsRef}
          className={`ex-results ex-rows-${exploreSettings.rows}${filters.brand?" ex-results-brand":""}${detail&&detailPhase!=="closing"?" ex-results-dimmed":""}`}
          aria-hidden={detail&&detailPhase!=="closing"?true:undefined}
          aria-label={t("Flavor results")} onPointerDown={blurOnEmptyTap}>
          {(activeChips||(filters.brand&&brandSeries.length>1))&&<div className="ex-chipbar">
          {activeChips}
          {filters.brand&&brandSeries.length>1&&
            <div className="ex-serieschips" role="group" aria-label={t("{brand} series",{brand:filters.brand})}>
              {brandSeries.filter(sn=>sn.count>0).map(sn=>
                <button key={sn.name} type="button"
                  className={filters.series===sn.name?"ex-serieschip on":"ex-serieschip"}
                  aria-pressed={filters.series===sn.name}
                  onClick={()=>setFilters(f=>({...f,series:f.series===sn.name?null:sn.name}))}>
                  {sn.name}{filters.series===sn.name&&<X size={15} aria-hidden="true"/>}</button>)}
            </div>}
          </div>}
          {voiceNote&&voiceNote.shown===query
            ? <p className="ex-correction" role="status">{voiceNote.message}</p>
            : correction&&<p className="ex-correction" role="status">
              {t("Showing matches for “{to}” — you typed “{from}”.",correction)}</p>}
          {visibleHits.length>0
            ? <div ref={gridRef} className="ex-grid" onPointerDown={blurOnEmptyTap}
                onTouchStart={e=>{const x=e.touches[0];swipeRef.current=e.touches.length===1?{x:x.clientX,y:x.clientY}:null;}}
                onTouchEnd={e=>{const from=swipeRef.current;swipeRef.current=null;const to=e.changedTouches[0];if(!from||!to)return;
                  const dx=to.clientX-from.x;if(Math.abs(dx)<70||Math.abs(dx)<2*Math.abs(to.clientY-from.y))return;
                  const next=safePage+(dx<0?1:-1);if(next>=0&&next<pageCount)setPage(next);}}
                style={{gridTemplateColumns:"repeat(4,minmax(0,1fr))",
                        gridTemplateRows:"repeat(1,minmax(0,1fr))"}}>
                {visibleHits.map(renderTile)}
                {Array.from({length:Math.max(0,perPage-visibleHits.length)},
                  (_,k)=><div key={`filler-${k}`} className="ex-tile ex-tile-filler"
                    aria-hidden="true"/>)}
                {pageAd&&<AdTile ad={pageAd} lang={lang} onOpen={()=>{countAd(pageAd,"opened");setAdOpen(pageAd);}}/>}
              </div>
            : dbState==="loading"
              ? <div className="m1-empty ex-empty"><h2>{t("Loading flavors…")}</h2></div>
            : dbState==="unavailable"
              ? <div className="m1-empty ex-empty" role="status"><h2>{t("Catalog unavailable")}</h2><p>{t("Please ask staff.")}</p></div>
              : <div className="m1-empty ex-empty"><h2>{t("No flavors match")}</h2>
                <p>{t("Check the spelling, or clear the search and filters to browse everything.")}</p>
                <div className="detail-actions">
                  {query.trim()&&<Pill variant="outline" size="md" onClick={clearQuery}>{t("Clear search")}</Pill>}
                  {activeCount>0&&<Pill variant="outline" size="md"
                    onClick={clearFilters}>{t("Clear filters")}</Pill>}
                  <Pill variant="outline" size="md" onClick={goHomeDiscovery}>{t("Browse by mood or brand")}</Pill>
                </div>
              </div>}

        </section>}

        {detail&&(()=>{
          const glowRgb=productGlowRgb(detail);
          const [gr,gg,gb]=glowRgb.split(",").map(v=>Number(v.trim()));
          const lightRgb=[gr,gg,gb].map(c=>Math.round(c+(255-c)*0.58)).join(", ");
          const heroSrc=getProductMedia(detail,"product-page-hero").src;
          const heroCut=cutoutFromManifest(cutouts,heroSrc);
          const heroIsCut=Boolean(heroCut&&!cutoutFailed[heroCut]);
          const price=priceOf(detail);
          const priceText=price===null?t("Ask staff"):Number.isInteger(price)?`$${price}`:`$${price.toFixed(2)}`;
          const nicText=detail.format==="battery"?t("Battery")
            :detail.formula==="nixodine"?t("Nixodine")
            :detail.nicotine_pct<0?t("Ask staff"):`${detail.nicotine_pct}%`;
          /* Series thumbnails can jump to a flavor outside the current
             search/filter list; prev/next then continue from the last
             flavor that was in the browse list. */
          const foundIdx=detailGroup?orderedHits.findIndex(h=>h.group.key===detailGroup.key):-1;
          if(foundIdx>=0)browseCursorRef.current=foundIdx;
          const listIdx=foundIdx>=0?foundIdx
            :(browseCursorRef.current!==null&&browseCursorRef.current<orderedHits.length?browseCursorRef.current:-1);
          const stepFlavor=(dir:number)=>{
            if(listIdx<0||orderedHits.length<1)return;
            const n=orderedHits.length;
            const target=foundIdx>=0?(listIdx+dir+n)%n
              :dir>0?(listIdx+1)%n:listIdx;
            if(n<2&&foundIdx>=0)return;
            const h=orderedHits[target];
            const g=h.group;
            setDetail(pickVariant(g,h.matchedVariants));
            setDetailSourceKey(g.key);
          };
          const seriesGroups=groups.filter(g=>g.brand===detail.brand&&g.series===detail.series);
          const sIdx=detailGroup?seriesGroups.findIndex(g=>g.key===detailGroup.key):-1;
          const thumbGroups=sIdx<0?[]:Array.from({length:Math.min(3,seriesGroups.length)},
            (_,i)=>seriesGroups[(sIdx+i)%seriesGroups.length]);
          const inCompare=Boolean(detailGroup&&compare.includes(detailGroup.key));
          return <div className={`dk-detail-layer mk-layer dk-phase-${detailPhase}`} data-phase={detailPhase}
            style={{...productGlowStyle(detail),"--accent-light-rgb":lightRgb} as CSSProperties}>
          <div className="m1-detail dk-detail mk-detail" role="dialog" aria-modal="false" aria-label={`${detail.brand} ${detail.flavor_name}`}>
            <div className="mk-info dk-detail-info">
              <p className="mk-eyebrow">{detail.brand} <span aria-hidden="true">/</span> {detail.series}</p>
              <h2 className="mk-title">{detail.flavor_name}</h2>
              {flavorLine(detail.flavor_name)&&<p className="ex-flavor-es detail mk-es" lang="es">{flavorLine(detail.flavor_name)}</p>}
              {detail.secondary_note&&<p className="mk-desc">{detail.secondary_note}</p>}
              <div className="mk-stats">
                {detail.format!=="battery"&&<span><b>{detail.max_puffs?detail.max_puffs.toLocaleString():t("Ask staff")}</b><small>{t("Max puffs")}</small></span>}
                {detail.format==="battery"&&detail.battery_mah&&<span><b>{detail.battery_mah.toLocaleString()} mAh</b><small>{t("Battery")}</small></span>}
                {detail.format!=="battery"&&<span><b>{nicText}</b><small>{detail.formula==="nixodine"?t("Formula"):t("Nicotine")}</small></span>}
                {exploreSettings.showPrice&&<span><b>{priceText}</b><small>{t("Price")}</small></span>}
              </div>
              {detailGroup&&detailGroup.variants.length>1&&
                <div className="ex-chips ex-detailchips mk-variants" role="group" aria-label={t("Strength")}>
                  {detailGroup.variants.map(v=><button key={v.id} type="button"
                    className={v.id===detail.id?"ex-chip on":"ex-chip"}
                    aria-pressed={v.id===detail.id}
                    onClick={()=>{setDetail(v);
                      setSelectedVariant(prev=>({...prev,[detailGroup.key]:v.id}));}}>
                    {(counter[v.id]??0)>0&&<span className="ex-variant-dot"
                      aria-label={t("selected")}>✓</span>}{variantLabel(v)}</button>)}
                </div>}
              {(detail.sweetness_level>=0||detail.cooling_level>=0)&&<div className="mk-scores">
                {detail.sweetness_level>=0&&<Meter label="Sweetness" value={detail.sweetness_level} lang={lang}/>}
                {detail.cooling_level>=0&&<Meter label="Coolness" value={detail.cooling_level} lang={lang}/>}
                <p className="m1-note ex-draftnote">{t("Scores published by {brand}.",{brand:detail.brand})}</p>
              </div>}
              {(displayConfig.showShelfSlot&&detail.shelf_slot)&&<p className="m1-note">{t("Shelf {slot}",{slot:detail.shelf_slot})}</p>}
              <div className="mk-actions">
                {(counter[detail.id]??0)>0
                  ? renderAddControl(detail,detailGroup,true)
                  : <button type="button" className="mk-add"
                      aria-label={t("Add {name} to selection",{name:detail.flavor_name})}
                      onClick={()=>addToCounter(detail)}>
                      <Plus size={20} strokeWidth={1.8}/> {t("Add to my list")}</button>}
                {detailGroup&&<button type="button" className={inCompare?"mk-compare on":"mk-compare"}
                  aria-pressed={inCompare}
                  aria-label={inCompare?t("Remove from compare"):t("Add to compare")}
                  title={inCompare?t("In compare ✓"):t("Add to compare")}
                  onClick={()=>toggleCompare(detailGroup.key,detail.flavor_name)}>
                  <Columns2 size={22} strokeWidth={1.8}/></button>}
                {(counter[detail.id]??0)>0&&<span className="mk-added">{t("Selected for counter")}</span>}
              </div>
              <button type="button" className="mk-allflavors dk-backbtn" onClick={()=>closeDetail()}>
                <LayoutGrid size={20} strokeWidth={1.7}/> {t("All flavors")}</button>
            </div>
            <div className="mk-stage dk-detail-stage">
              <div className="mk-rings dk-detail-glow" aria-hidden="true"/>
              <div ref={detailHeroRef} className={`dk-detail-hero mk-hero${heroIsCut?" is-cutout":" is-photo"}`}>
                {heroIsCut
                  ? <img className="mk-cutout" src={heroCut!} alt={`${detail.brand} ${detail.series} ${detail.flavor_name}`} draggable={false}
                      onError={()=>setCutoutFailed(prev=>({...prev,[heroCut!]:true}))}/>
                  : <ProductImage product={detail} surface="product-page-hero" eager/>}
              </div>
              {thumbGroups.length>1&&<div className="mk-thumbs" role="group" aria-label={t("Other flavors in {series}",{series:detail.series})}>
                {thumbGroups.map(g=>{
                  const tp=pickVariant(g,g.variants);
                  const tSrc=getProductMedia(tp,"product-page-hero").src;
                  const tCut=cutoutFromManifest(cutouts,tSrc);
                  const useCut=Boolean(tCut&&!cutoutFailed[tCut]);
                  const on=detailGroup?.key===g.key;
                  return <button key={g.key} type="button" className={on?"mk-thumb on":"mk-thumb"}
                    style={productGlowStyle(tp)} aria-pressed={on}
                    aria-label={t("Show {name}",{name:g.flavorName})}
                    onClick={()=>{if(on)return;setDetail(tp);setDetailSourceKey(g.key);}}>
                    {useCut
                      ? <img src={tCut!} alt="" draggable={false} loading="eager"
                          onError={()=>setCutoutFailed(prev=>({...prev,[tCut!]:true}))}/>
                      : <ProductImage product={tp} surface="product-page-hero" eager/>}
                  </button>;
                })}
              </div>}
            </div>
          </div>
          <nav className="mk-bottom" aria-label={t("Kiosk navigation")}>
            <div className="mk-nav">
              <button type="button" onClick={goHomeDiscovery}><Home size={22} strokeWidth={1.7}/>{t("Home")}</button>
              <button type="button" onClick={()=>{
                  if(detailGroup&&!compare.includes(detailGroup.key)&&compare.length<2)toggleCompare(detailGroup.key,detail.flavor_name);
                  openCompare();}}><Columns2 size={22} strokeWidth={1.7}/>{t("Compare")}
                {compare.length>0&&<span className="mk-navcount">{compare.length}</span>}</button>
              <button type="button" onClick={()=>{setCounterPhase(pickupCode?"confirmed":"review");setShowCounter(true);}}>
                <Bookmark size={22} strokeWidth={1.7}/>{t("My List")}
                {counterCount>0&&<span className="mk-navcount">{counterCount}</span>}</button>
            </div>
            <div className="mk-bottom-right">
              <button type="button" className="mk-filters" aria-controls="kiosk-filters" aria-expanded={filtersOpen}
                aria-label={filterBadgeCount>0?t("Filters, {n} active",{n:filterBadgeCount}):t("Filters")}
                onClick={()=>{searchRef.current?.blur();cancelVoice();closeDetail(true);setFiltersOpen(true);}}>
                <SlidersHorizontal size={20} strokeWidth={1.8}/>{t("Filters")}
                {filterBadgeCount>0&&<span className="ex-filterbadge" aria-hidden="true">{filterBadgeCount}</span>}
              </button>
              <button type="button" className="mk-arrow" aria-label={t("Previous flavor")} title={t("Previous flavor")}
                disabled={orderedHits.length<1||listIdx<0||(orderedHits.length<2&&foundIdx>=0)} onClick={()=>stepFlavor(-1)}><ChevronLeft size={22} strokeWidth={1.8}/></button>
              <button type="button" className="mk-arrow" aria-label={t("Next flavor")} title={t("Next flavor")}
                disabled={orderedHits.length<1||listIdx<0||(orderedHits.length<2&&foundIdx>=0)} onClick={()=>stepFlavor(1)}><ChevronRight size={22} strokeWidth={1.8}/></button>
            </div>
          </nav>
        </div>;})()}

        <span className="br-pagestatus" hidden role="status">{hits.length>0?`${safePage*perPage+1}–${safePage*perPage+visibleHits.length} of ${hits.length}`:""}</span>
        {!detail&&<nav className="mk-bottom br-bottom" aria-label={t("Kiosk navigation")}>
          <div className="mk-nav">
            <button type="button" onClick={goHomeDiscovery}><Home size={22} strokeWidth={1.7}/>{t("Home")}</button>
            <button type="button" onClick={openCompare}><Columns2 size={22} strokeWidth={1.7}/>{t("Compare")}
              {compare.length>0&&<span className="mk-navcount">{compare.length}</span>}</button>
            <button type="button" onClick={()=>{setCounterPhase(pickupCode?"confirmed":"review");setShowCounter(true);}}>
              <Bookmark size={22} strokeWidth={1.7}/>{t("My List")}
              {counterCount>0&&<span className="mk-navcount">{counterCount}</span>}</button>
          </div>
          <div className="mk-bottom-right">
            <button type="button" className="mk-filters br-filters" aria-controls="kiosk-filters" aria-expanded={filtersOpen}
              aria-label={filterBadgeCount>0?t("Filters, {n} active",{n:filterBadgeCount}):t("Filters")}
              onClick={()=>{searchRef.current?.blur();cancelVoice();if(filtersOpen)closeFilters();else setFiltersOpen(true);}}>
              <SlidersHorizontal size={20} strokeWidth={1.8}/>{t("Filters")}
              {filterBadgeCount>0&&<span className="ex-filterbadge" aria-hidden="true">{filterBadgeCount}</span>}
            </button>
            <button type="button" className="mk-arrow" aria-label={t("Previous page")} title={t("Previous page")}
              disabled={safePage===0} onClick={()=>setPage(safePage-1)}><ChevronLeft size={22} strokeWidth={1.8}/></button>
            <button type="button" className="mk-arrow" aria-label={t("Next page")} title={t("Next page")}
              disabled={safePage>=pageCount-1} onClick={()=>setPage(safePage+1)}><ChevronRight size={22} strokeWidth={1.8}/></button>
          </div>
        </nav>}

        {/* Thumb corner: filters and page arrows stay in the same
            bottom-right place on every browse screen (one hand, D-023). */}
        <div className="ex-thumb">
          {filterPanel}
        </div>
        <footer className={dockVisible?"m1-dock show ex-tray":"m1-dock ex-tray"}
          aria-hidden={!dockVisible}>
          {counterCount>0&&<span className="ex-traycount" role="status">
            <ShoppingBag size={18}/> {t("{n} selected",{n:counterCount})}
            {pickupCode?` · ${t("code {code}",{code:pickupCode})}`:""}</span>}
          {(compare.length>0||selectedGroupKeys.length>=2)&&<Pill variant="outline" size="md" disabled={compareCount<2}
            onClick={openCompare}>
            <Scale size={17}/> {compare.length>=2?t("Compare ({n})",{n:compare.length})
              :selectedGroupKeys.length>=2?t("Compare selected ({n})",{n:selectedGroupKeys.length>compareCap?t("{a} of {b}",{a:compareCount,b:selectedGroupKeys.length}):compareCount})
              :t("Compare — add 1 more")}</Pill>}
          <Pill variant="ghost" size="md"
            onClick={()=>{setCounter({});setCompare([]);setPickupCode(null);
              setNotice(t("Selection cleared."));}}>{t("Clear")}</Pill>
          {counterCount>0&&<Pill variant="dark" size="md" active
            className="ex-review-primary"
            onClick={()=>{setCounterPhase(pickupCode?"confirmed":"review");setShowCounter(true);}}>
            {t("Review selection ({n})",{n:counterCount})} <ArrowRight size={17}/></Pill>}
        </footer>
      </div>}



      {adOpen&&screen==="explore"&&<AdOffer ad={adOpen} lang={lang} onClose={()=>setAdOpen(null)}/>}
      {showCompare&&<div className="m1-overlay" onClick={()=>setShowCompare(false)}>
        <div className="sheet" role="dialog" aria-modal="true" aria-label={t("Compare flavors")} onClick={e=>e.stopPropagation()}>
          <div className="sheet-head"><h2>{t("Compare")}</h2>
            <button type="button" className="detail-close" aria-label={t("Close compare")} title={t("Close")}
              onClick={()=>setShowCompare(false)}><X size={18}/></button></div>
          <p className="m1-note">{t("Highlighted rows are where these differ.")}</p>
          {(()=>{const compareGroups=compare.map(k=>groups.find(g=>g.key===k))
              .filter((g):g is FlavorGroup<Sku>=>Boolean(g));
            const items=compareGroups.map(g=>pickVariant(g,g.variants));
            const rows:{label:Msg;value:(p:Sku)=>string}[]=[
              ...(exploreSettings.showPrice?[{label:"Price" as const,value:(p:Sku)=>priceOf(p)!==null?`$${priceOf(p)!.toFixed(2)}`:"Ask staff"}]:[]),
              ...(exploreSettings.showStock?[{label:"Stock" as const,value:(p:Sku)=>stockOf(p)}]:[]),
              {label:"Puffs",value:p=>p.max_puffs?p.max_puffs.toLocaleString():"Ask staff"},
              {label:"Strength",value:p=>strengthPill(p)},
              {label:"Format",value:p=>formatLabel(p)},
              {label:"Profile",value:p=>p.flavor_family==="Clear"?"Clear flavor":familyLabel(p.flavor_family)},
              ...(items.some(p=>p.battery_mah)?[{label:"Battery" as const,value:(p:Sku)=>p.battery_mah?`${p.battery_mah.toLocaleString()} mAh`:"—"}]:[]),
              ...(items.some(p=>p.liquid_ml)?[{label:"Liquid" as const,value:(p:Sku)=>p.liquid_ml?`${p.liquid_ml} ml`:"—"}]:[]),
              ...(items.some(p=>p.sweetness_level>=0)?[{label:"Sweet" as const,value:(p:Sku)=>p.sweetness_level>=0?`${p.sweetness_level}/3`:"—"}]:[]),
              ...(items.some(p=>p.cooling_level>=0)?[{label:"Ice" as const,value:(p:Sku)=>p.cooling_level>=0?`${p.cooling_level}/3 · ${iceLabel(p.cooling_level)}`:"—"}]:[]),
            ];
            return <div className="compare-grid" style={{gridTemplateColumns:`repeat(${Math.max(items.length,1)},1fr)`}}>
            {items.map((p,ci)=><article key={compareGroups[ci].key} className="compare-col" style={productGlowStyle(p)}>
                <ProductImage product={p} surface="compare"/>
                <p className="m1-brandline">{p.brand} · {p.series}</p>
                <h3>{p.flavor_name}</h3>
                {flavorLine(p.flavor_name)&&<p className="ex-flavor-es" lang="es">{flavorLine(p.flavor_name)}</p>}
                <dl>{rows.map(r=>{
                  /* Highlight only cells that differ from the common
                     (majority) value: three $20s stay plain, the $15
                     stands out. All-different rows highlight all. */
                  const vals=items.map(r.value);
                  const mode=vals.slice().sort((a,b)=>
                    vals.filter(v=>v===b).length-vals.filter(v=>v===a).length)[0];
                  const differs=new Set(vals).size>1&&r.value(p)!==mode;
                  return <div key={r.label} className={differs?"compare-diff":""}>
                    <dt>{t(r.label)}</dt><dd>{td(r.value(p))}</dd></div>;})}
                </dl>
                {lang==="en"&&p.secondary_note&&<p className="compare-note">{p.secondary_note}</p>}
                {compareGroups[ci].variants.length>1&&
                  <div className="ex-chips compare-variantchips" role="group"
                    aria-label={t("{name} variant",{name:p.flavor_name})}>
                    {compareGroups[ci].variants.map(v=><button key={v.id} type="button"
                      className={v.id===p.id?"ex-chip on":"ex-chip"}
                      aria-pressed={v.id===p.id}
                      onClick={()=>setSelectedVariant(prev=>
                        ({...prev,[compareGroups[ci].key]:v.id}))}>
                      {(counter[v.id]??0)>0&&<span className="ex-variant-dot"
                        aria-label={t("selected")}>✓</span>}{variantLabel(v)}
                      </button>)}
                  </div>}
                <div className="compare-actions">
                {renderAddControl(p,compareGroups[ci])}
                <Pill variant="ghost" size="sm"
                  onClick={()=>toggleCompare(compareGroups[ci].key,p.flavor_name)}>
                  {t("Remove from compare")}</Pill>
                </div>
              </article>)}
          </div>;})()}
        </div></div>}
      {showCounter&&<div className="m1-overlay" onClick={()=>setShowCounter(false)}>
        <div className="sheet counter-sheet" role="dialog" aria-modal="true" aria-label={t("Review your selection")} onClick={e=>e.stopPropagation()}>
          <div className="sheet-head">
            <h2>{t(counterPhase==="confirmed"?"Selected for counter":"Review your selection")}</h2>
            <button type="button" className="detail-close" aria-label={t("Close selection")} title={t("Close")}
              onClick={()=>setShowCounter(false)}><X size={18}/></button></div>
          {counterPhase==="confirmed"&&pickupCode
            ? <div className="pickup-code" role="status">
                <div className="pickup-code-main">
                  <span>{t("Your pickup code")}</span><b>{pickupCode}</b>
                  <p>{t("Show this screen or code at the counter — staff will grab these for you. Code works on this kiosk for 2 hours if the screen resets (“Have a pickup code?”).")}</p>
                </div>
                <div className="pickup-qr-wrap">
                  <PickupQr code={pickupCode} summary={counterIds.map(id=>{const s=counterSkuById.get(id);return s?`${counter[id]??1}x ${s.brand} ${s.flavor_name}`:id;}).join(", ")}/>
                </div>
              </div>
            : <p className="m1-note">{t("Check your flavors, then confirm to get a 4-digit pickup code to show at the counter.")}</p>}
          <ol className="counter-list">
            {counterIds.map(id=>{const p=counterSkuById.get(id); if(!p)return null;
              return <li key={id}><ProductImage product={p} surface="counter"/>
                <span><b>{p.flavor_name}</b><small>{p.brand} · {p.series} · {td(strengthPill(p))}
                {exploreSettings.showPrice?` · ${priceOf(p)!==null?`$${priceOf(p)!.toFixed(2)}`:t("Ask staff for price")}`:""}
                {exploreSettings.showStock?` · ${td(stockOf(p))}`:""}</small></span>
                {renderAddControl(p)}
                <button type="button" className="counter-remove" aria-label={t("Remove {name}",{name:p.flavor_name})} title={t("Remove")}
                  onClick={()=>setQty(p,0)}><X size={17}/></button></li>;})}
          </ol>
          {counterCount===0&&<p className="m1-note">{t("Your selection is empty. Add a flavor to get started.")}</p>}
          {exploreSettings.showPrice&&counterCount>0&&(()=>{const items=counterIds.map(id=>counterSkuById.get(id)).filter(Boolean) as Sku[];
            const known=items.filter(p=>priceOf(p)!==null)
              .map(p=>(priceOf(p) as number)*(counter[p.id]??1));
            return <p className="m1-note counter-total">{known.length===0
              ? <>{t("Total")}: <b>{t("ask staff")}</b></>
              : <>{t("Total")}{known.length<items.length?` (${t("known prices, {n} ask staff",{n:items.length-known.length})})`:""}: <b>${known.reduce((a,b)=>a+b,0).toFixed(2)}</b></>}</p>;})()}
          <div className="detail-actions counter-actions">
            {counterPhase==="review"
              ? <>
                  <Pill variant="outline" size="md" onClick={()=>setShowCounter(false)}>{t("Add another")}</Pill>
                  <Pill variant="outline" size="lg" disabled={counterCount===0}
                    onClick={confirmSelection}>{t("Confirm selection")}</Pill>
                </>
              : <>
                  <Pill variant="outline" size="md" onClick={()=>setShowCounter(false)}>
                    {t("Back to browse")}</Pill>
                  <Pill variant="ghost" size="md" onClick={startOver}>{t("Start over")}</Pill>
                  <Pill variant="outline" size="md" onClick={()=>setShowCounter(false)}>
                    {t("Done — show at counter")}</Pill>
                </>}
          </div>
        </div></div>}
      {codeOpen&&<div className="m1-overlay" onClick={()=>setCodeOpen(false)}>
        <div className="pin-card" role="dialog" aria-modal="true" aria-label={t("Have a pickup code?")} onClick={e=>e.stopPropagation()}>
          <ShoppingBag size={28}/>
          <h2>{t("Have a pickup code?")}</h2>
          <p>{t("Enter your 4-digit code to restore your selection on this kiosk.")}</p>
          <div className="pin-dots" aria-label={t("{n} digits entered",{n:codeEntry.length})}>
            {[0,1,2,3].map(i=><i key={i} className={i<codeEntry.length?"on":""}/>)}
          </div>
          {codeError&&<p className="pin-error">{codeError}</p>}
          <div className="pin-pad">
            {["1","2","3","4","5","6","7","8","9","","0","⌫"].map(k=>
              <button key={k||"blank"} type="button" disabled={!k}
                onClick={()=>{
                  if(k==="⌫"){setCodeEntry(codeEntry.slice(0,-1));return;}
                  const next=(codeEntry+k).slice(0,4); setCodeEntry(next); setCodeError(null);
                  if(next.length===4)restoreByCode(next);
                }}>{k}</button>)}
          </div>
          <Pill variant="outline" size="md" onClick={()=>setCodeOpen(false)}>
            <ArrowLeft size={15}/> {t("Back to browse")}</Pill>
        </div></div>}
      {idleWarn!==null&&<div className="m1-overlay idle-overlay" role="alertdialog" aria-modal="true"
        aria-label={t("Still browsing?")}>
        <div className="pin-card idle-card">
          <h2>{t("Still browsing?")}</h2>
          <p>{t("This screen resets in")} <b>{idleWarn}</b> {t(idleWarn===1?"second":"seconds")}.
            {counterCount>0?` ${t("Your pickup code can restore your selection.")}`:""}</p>
          <Pill variant="outline" size="lg" onClick={()=>setIdleWarn(null)}>
            {t("Keep browsing")}</Pill>
          <Pill variant="ghost" size="md" onClick={reset}>{t("Start over")}</Pill>
        </div></div>}
      {notice&&<div className="m1-toast" role="status"><span>{notice}</span>
        <button aria-label={t("Dismiss message")} title={t("Close")} onClick={()=>setNotice(null)}><X size={17}/></button></div>}
    </main>
  </>;
}
