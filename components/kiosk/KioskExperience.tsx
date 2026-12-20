"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState,
  type PointerEvent as ReactPointerEvent } from "react";
import { ArrowLeft, ArrowRight, CakeSlice, Check, Citrus,
  House, Leaf, LockKeyhole, Minus, Plus, RotateCw, Scale, Search, ShoppingBag,
  SlidersHorizontal, Snowflake, Wind, X } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { displayConfig } from "@/config/display";
import { catalog, type FlavorFamily, type Sku } from "@/data/catalog";
import { SUPABASE_URL, supabaseHeaders } from "@/config/supabase";
import { Pill } from "@/components/kiosk/Pill";
import { AttractCarousel } from "@/components/kiosk/AttractCarousel";
import { AdminReview } from "@/components/kiosk/AdminReview";
import { AttractAdmin, EXPLORE_DEFAULTS, EXPLORE_STORAGE_KEY, bulkSeriesKey,
  sanitizeExploreSettings, type ExploreSettings } from "@/components/kiosk/AttractAdmin";
import { ATTRACT_DEFAULTS, ATTRACT_STORAGE_KEY, sanitizeAttractSettings,
  type AttractSettings } from "@/config/attract";
import { BRAND_CARDS, EMPTY_FILTERS, MOODS, STRENGTH_FILTERS, STRENGTH_SUBLABELS,
  activeFilterCount, capacityForRows, columnsForRows,
  familyLabel, filterCounts, groupFlavors, iceLabel, matchesMood, searchCorrection,
  searchGroups, strengthLabel, type ExploreFilters, type FlavorGroup, type MoodId,
  } from "@/components/kiosk/explore-search";

/* Screen 3 Explore (owner-approved design board, 2026-12-16) replaces the
   old brand-tab deck. Fixed logo+lock base layer; idle mood/brand cards;
   search bar glides into the header; icon-only filter button; one X icon
   button clears and exits. PIN admin stays deferred (owner decision). */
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
const TINT: Record<string,string> = {
  "Fruit":"#ff7eb0","Candy/Sour":"#7ed957","Mint/Menthol":"#2ec4a6",
  "Slush/Beverage":"#4a9cf7","Dessert/Cereal/Cream":"#e09a6c","Tobacco":"#b08d57",
  "Shisha/Herbal":"#8b7cf0","Clear":"#c7c7cc",
};
const MOOD_ICON: Record<MoodId, typeof Snowflake> = {
  "extra-icy": Snowflake, "fruity": Citrus, "sweet-dessert": CakeSlice,
  "mint-menthol": Leaf, "hookah": Wind,
};
const MOOD_TINT: Record<MoodId,string> = {
  "extra-icy":"#e3f2fd","fruity":"#ffeef5","sweet-dessert":"#fdf0e4",
  "mint-menthol":"#e2f5ee","hookah":"#efeafd",
};

function Meter({label,value}:{label:string;value:number}){
  return <div className="m1-meter"><span>{label}</span>
    <span className="m1-bar" role="img" aria-label={`${label} ${value} of 3`}>
      {[0,1,2].map(i=><i key={i} className={i<value?"on":""}/>)}</span>
    <span className="m1-meterval">{value}/3</span></div>;
}
function DeviceArt({p,large}:{p:Sku;large?:boolean}){
  const [imgFailed,setImgFailed]=useState(false);
  const [imgLoaded,setImgLoaded]=useState(false);
  const [landscape,setLandscape]=useState(false);
  const src=large?p.image_url:(p.card_image_url??p.image_url);
  useEffect(()=>{setImgFailed(false);setImgLoaded(false);setLandscape(false);},[src]);
  if(src&&!imgFailed) return <span className="device-wrap" aria-busy={!imgLoaded}>
    {!imgLoaded&&<span className="device-skeleton" aria-hidden="true"/>}
    <img className={`m1-photo${imgLoaded?" loaded":""}${landscape?" landscape":""}`} src={src}
      alt={`${p.brand} ${p.series} ${p.flavor_name}`} loading="lazy"
      onLoad={e=>{setImgLoaded(true);
        setLandscape(e.currentTarget.naturalWidth>e.currentTarget.naturalHeight*1.15);}}
      onError={()=>setImgFailed(true)}/></span>;
  const c=TINT[p.flavor_family]??"#c7c7cc";
  return <svg className={large?"m1-device large":"m1-device"} viewBox="0 0 120 220" role="img"
    aria-label={`${p.brand} ${p.series} ${p.flavor_name}`}>
    <rect x="27" y="8" width="66" height="204" rx="26" fill={c}/>
    <rect x="27" y="8" width="66" height="204" rx="26" fill="url(#sheen)"/>
    <defs><linearGradient id="sheen" x1="0" x2="1">
      <stop offset="0" stopColor="#fff" stopOpacity=".45"/>
      <stop offset=".45" stopColor="#fff" stopOpacity="0"/>
      <stop offset="1" stopColor="#000" stopOpacity=".14"/></linearGradient></defs>
    <rect x="47" y="30" width="26" height="52" rx="8" fill="rgba(255,255,255,.55)"/>
    <text x="60" y="194" textAnchor="middle" fontSize="8.5" fontWeight="700"
      fill="rgba(255,255,255,.92)" style={{letterSpacing:.6}}>{p.brand.toUpperCase()}</text>
  </svg>;
}
function MiniBars({sweet,cool}:{sweet:number;cool:number}){
  const bar=(label:string,v:number,cls:string)=>
    <span className="ex-minibar"><span>{label}</span>
      <span className="ex-minitrack" role="img" aria-label={`${label} ${v} of 3`}>
        {[0,1,2].map(i=><i key={i} className={i<v?`on ${cls}`:""}/>)}</span></span>;
  return <div className="ex-minibars">{bar("Sweet",sweet,"sweet")}{bar("Ice",cool,"ice")}</div>;
}

interface DbPublished {
  id: number; name: string; family: string | null; tags: string[] | null;
  short_description: string | null; sweetness: number | null;
  cooling: number | null; sourness: number | null;
  series: { name: string; brands: { name: string } | null } | null;
  product_images: { role: string; variant_id: number | null; public_url: string | null; card_url: string | null }[] | null;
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
  /* Flavor-level primary is the tile default; variant-level images
     (e.g. Mate pod, Foger kit/pod) override per variant. */
  const primary = r.product_images?.find((i) => i.role === "primary" && i.variant_id == null)
    ?? r.product_images?.find((i) => i.role === "primary");
  const vs = r.variants?.length ? r.variants : [{ id: 0, format: "disposable",
    strength_kind: "nicotine", nicotine_percent: 5, puff_count: null, price_cents: null, in_stock: null, stock_qty: null }];
  return vs.map((v): Sku => {
    const vimg = r.product_images?.find((i) => i.variant_id === v.id);
    const img = vimg?.public_url ?? primary?.public_url ?? undefined;
    const cardImg = vimg?.card_url ?? vimg?.public_url ?? primary?.card_url ?? img;
    return ({
    id: `db-${r.id}-${v.id}`, brand: r.series?.brands?.name ?? "",
    series: r.series?.name ?? "", flavor_name: r.name,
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
    image_url: img, card_image_url: cardImg,
  });});
});

const variantLabel = (v: Sku): string =>
  [v.nicotine_pct < 0 && v.formula !== "nixodine" ? "" : strengthLabel(v),
   v.format === "pod_kit" ? "Kit" : v.format === "pod_refill" ? "Pod" : ""]
   .filter(Boolean).join(" ");
/** Prominent strength pill text: value + what it means. */
const strengthPill = (v: Sku): string =>
  v.formula === "nixodine" ? "Nixodine · no nicotine"
  : v.nicotine_pct < 0 ? "Strength not published"
  : v.nicotine_pct === 0 ? "0% · nicotine-free"
  : `${v.nicotine_pct}% nicotine`;
const formatLabel = (v: Sku): string =>
  v.format === "pod_kit" ? "Pod kit" : v.format === "pod_refill" ? "Replacement pod"
  : v.format === "hookah_head" ? "Hookah" : "Disposable";

const FAMILY_CHIPS=["Berry","Mango","Mint","Watermelon","Blue Razz","Peach","Strawberry","Ice"];
export function KioskExperience(){
  const [screen,setScreen]=useState<Screen>("attract");
  const [adminReturn,setAdminReturn]=useState<"attract"|"explore">("attract");
  const [adminTab,setAdminTab]=useState<"settings"|"review">("review");
  const [mode,setMode]=useState<"idle"|"results">("idle");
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
  const [filters,setFilters]=useState<ExploreFilters>(EMPTY_FILTERS);
  const [filtersOpen,setFiltersOpen]=useState(false);
  const [selectedVariant,setSelectedVariant]=useState<Record<string,string>>({});
  const [compare,setCompare]=useState<string[]>([]);
  const [counter,setCounter]=useState<Record<string,number>>({});
  const [notice,setNotice]=useState<string|null>(null);
  const [detail,setDetail]=useState<Sku|null>(null);
  /* Inline-expansion prototype (Preview only, Reddy mock 2026-12-19):
     tile tap expands in place spanning 2 columns instead of opening
     the detail modal. Modal code kept intact below; reversible by
     restoring onClick to setDetail(p). */
  const [expandedKey,setExpandedKey]=useState<string|null>(null);
  const tileRefs=useRef(new Map<string,HTMLElement>());
  const prevRects=useRef(new Map<string,DOMRect>());
  const [pinOk,setPinOk]=useState(false);
  const [pinEntry,setPinEntry]=useState("");
  const [pinError,setPinError]=useState(false);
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
  useEffect(()=>{ if(!notice)return;
    const t=setTimeout(()=>setNotice(null),3600); return ()=>clearTimeout(t);
  },[notice]);
  const searchRef=useRef<HTMLInputElement|null>(null);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);

  useEffect(()=>{
    try{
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

  /* Idle/session reset keeps any saved pickup code on the device so the
     customer can recover the list with "Have a code?" (2h expiry). */
  const reset=useCallback(()=>{setScreen("attract");setMode("idle");setCardTab("mood");
    setQuery("");setFilters(EMPTY_FILTERS);setFiltersOpen(false);
    setSelectedVariant({});setCompare([]);setCounter({});setPickupCode(null);
    setCounterPhase("review");setNotice(null);setDetail(null);setPinOk(false);
    setPinEntry("");setPinError(false);setPage(0);setShowCompare(false);
    setShowCounter(false);setCodeOpen(false);setIdleWarn(null);
    setSearchDocked(false);searchFlipRef.current=null;},[]);
  /* State-aware idle (spec 2026-12-20): browse/no-selection resets
     directly at 90s with no modal; selection/compare warns at 60s
     with a 15s "Still browsing?" countdown; Review/pickup gets
     2.5 minutes. Settings idleSec 0 = off; otherwise spec timings
     govern (45/90 setting kept for compatibility, browse uses 90s).
     Activity = pointer/touch/key/input/scroll only. */
  const counterIds=Object.keys(counter);
  const counterCount=Object.values(counter).reduce((a,b)=>a+b,0);
  const hasSelection=counterCount>0||compare.length>0;
  const idleOff=exploreSettings.idleSec===0;
  const idlePlan=showCounter||codeOpen
    ? {totalMs:150_000,warnMs:15_000}
    : hasSelection ? {totalMs:75_000,warnMs:15_000}
    : {totalMs:90_000,warnMs:0};
  useEffect(()=>{
    if(screen==="attract"||screen==="admin"||idleOff){setIdleWarn(null);return;}
    let warnTimer:ReturnType<typeof setTimeout>|null=null;
    let tick:ReturnType<typeof setInterval>|null=null;
    const clearAll=()=>{if(timer.current)clearTimeout(timer.current);
      if(warnTimer)clearTimeout(warnTimer); if(tick)clearInterval(tick);};
    const arm=()=>{clearAll(); setIdleWarn(null);
      if(idlePlan.warnMs>0)warnTimer=setTimeout(()=>{
        let left=Math.ceil(idlePlan.warnMs/1000); setIdleWarn(left);
        tick=setInterval(()=>{left-=1; if(left>0)setIdleWarn(left);},1000);
      },Math.max(idlePlan.totalMs-idlePlan.warnMs,0));
      timer.current=setTimeout(reset,idlePlan.totalMs);};
    const ev:(keyof WindowEventMap)[]=
      ["pointerdown","keydown","touchstart","input","scroll"];
    ev.forEach(e=>window.addEventListener(e,arm,{passive:true,capture:true}));
    arm();
    return ()=>{ev.forEach(e=>window.removeEventListener(e,arm,{capture:true}));
      clearAll();};
  },[screen,reset,idleOff,idlePlan.totalMs,idlePlan.warnMs]);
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
  const [dbState,setDbState]=useState<"loading"|"db"|"seed">("loading");
  useEffect(()=>{
    const url=`${SUPABASE_URL}/rest/v1/flavors?status=eq.published&select=id,name,family,tags,short_description,sweetness,cooling,sourness,series(name,brands(name)),product_images(role,variant_id,public_url,card_url),variants(id,format,strength_kind,nicotine_percent,puff_count,price_cents,in_stock,stock_qty)&order=id&limit=1000`;
    fetch(url,{headers:supabaseHeaders})
      .then(r=>r.ok?r.json():Promise.reject(new Error(String(r.status))))
      .then((rows:DbPublished[])=>{ if(rows.length){setDbCatalog(toSkus(rows));setDbState("db");} else setDbState("seed"); })
      .catch(()=>setDbState("seed")); /* seed fallback only after DB fails */
  },[]);
  // No seed flash: counts/cards wait for DB; seed only on failure.
  const groups=useMemo(()=>groupFlavors(dbCatalog??(dbState==="seed"?catalog:[])),[dbCatalog,dbState]);
  const hits=useMemo(()=>searchGroups(groups,query,filters),[groups,query,filters]);
  /* Flavor row shows ONLY in a selected brand grid (Reddy
     2026-12-19: gone from Home/always). Chip count = exact scoped
     grid count after tapping: same searchGroups matching with the
     current brand/series/strength/mood filters applied. */
  const familyCounts=useMemo(()=>Object.fromEntries(FAMILY_CHIPS.map(f=>
    [f,filters.brand?searchGroups(groups,f,filters).length:0])),
    [groups,filters]);
  const capacity=capacityForRows(exploreSettings.rows);
  /* A-Z within mood/brand/series (search score first when querying):
     flavor finding beats brand-diversifying the first screen. */
  const orderedHits=hits;
  const pageCount=Math.max(1,Math.ceil(orderedHits.length/capacity));
  const safePage=Math.min(page,pageCount-1);
  const visibleHits=orderedHits.slice(safePage*capacity,(safePage+1)*capacity);
  useEffect(()=>{setPage(0);setExpandedKey(null);},[query,filters,mode]);
  /* FLIP: siblings glide to their new slots over 520ms when a tile
     expands/collapses; expanded tile content fades/slides in. */
  useLayoutEffect(()=>{
    const next=new Map<string,DOMRect>();
    tileRefs.current.forEach((el,key)=>{
      const r=el.getBoundingClientRect(); next.set(key,r);
      const prev=prevRects.current.get(key);
      if(prev&&(Math.abs(prev.x-r.x)>1||Math.abs(prev.y-r.y)>1)){
        el.animate(
          [{transform:`translate(${prev.x-r.x}px,${prev.y-r.y}px)`},
           {transform:"translate(0,0)"}],
          {duration:520,easing:"cubic-bezier(0.22,1,0.36,1)"});
      }
    });
    prevRects.current=next;
  },[expandedKey,safePage,visibleHits.length]);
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
    ()=>filtersOpen?filterCounts(groups,query,filters):null,[filtersOpen,groups,query,filters]);
  const activeCount=activeFilterCount(filters);
  const correction=useMemo(
    ()=>query.trim()&&hits.length>0?searchCorrection(groups,query):null,
    [groups,query,hits.length]);
  const brandSeries=useMemo(()=>filters.brand
    ? [...new Set(groups.filter(g=>g.brand===filters.brand).map(g=>g.series))].sort()
        .map(sn=>({name:sn,count:searchGroups(groups,query,{...filters,series:sn}).length}))
    : [],[groups,filters,query]);
  const dockVisible=compare.length>0||counterCount>0;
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
      setNotice(`Compare holds ${compareCap} flavors — remove one to add another.`);
    else {setCompare([...compare,groupKey]);
      setNotice(`${flavorName} added to compare.`);}
  };

  const toggle=(list:string[],set:(v:string[])=>void,id:string,max=99)=>{
    if(list.includes(id))set(list.filter(x=>x!==id));
    else if(list.length>=max)setNotice(`Compare holds up to ${max}. Remove one first.`);
    else set([...list,id]);
  };
  /* Clear/X navigation (Reddy bug 2026-12-19): never strand the
     customer in an all-flavors grid with no context. Clearing the
     query / Clear all / removing the last context chip returns to
     Home discovery (Mood/Brand). Search X inside a brand/mood
     context returns to that context grid; otherwise Home. X never
     goes to attract/age gate. */
  const goHomeDiscovery=useCallback(()=>{
    captureSearchFlip();
    setQuery("");setFilters(EMPTY_FILTERS);setFiltersOpen(false);setMode("idle");
    setSearchDocked(false);
    searchRef.current?.blur();
  },[captureSearchFlip]);
  const exitSearch=useCallback(()=>{
    if(filters.brand||filters.mood){
      setQuery("");setFiltersOpen(false);setMode("results");
      searchRef.current?.blur();
    } else goHomeDiscovery();
  },[filters.brand,filters.mood,goHomeDiscovery]);
  const clearQuery=useCallback(()=>{
    if(filters.brand||filters.mood){setQuery("");setMode("results");}
    else goHomeDiscovery();
  },[filters.brand,filters.mood,goHomeDiscovery]);
  const removeContextChip=(next:ExploreFilters)=>{
    /* Removing the last brand/mood context returns Home, even if a
       query/strength remains — no contextless grid. */
    if(!next.brand&&!next.mood) goHomeDiscovery();
    else setFilters(next);
  };
  const removeFilterChip=(next:ExploreFilters)=>{
    if(activeFilterCount(next)===0&&!query.trim()) goHomeDiscovery();
    else setFilters(next);
  };
  const openAdmin=(from:"attract"|"explore")=>{setAdminReturn(from);setPinEntry("");setPinError(false);setPinOk(!exploreSettings.pinGate);setScreen("admin");};
  const setQty=(p:Sku,qty:number)=>{
    setCounter(prev=>{const next={...prev};
      if(qty<=0)delete next[p.id]; else next[p.id]=qty; return next;});
  };
  const addToCounter=(p:Sku)=>{
    setQty(p,(counter[p.id]??0)+1);
    setNotice(`${p.flavor_name} added to your selection.`);
  };
  const toggleCounter=(p:Sku)=>{
    if(counter[p.id]){setQty(p,0);
      setNotice(`${p.flavor_name} removed from your selection.`);}
    else addToCounter(p);
  };
  /* Stepper / Add control: preview variant is decoupled from the
     committed SKU. If the other variant is selected, label says
     "+ Add Pod/Kit" so both can be added without overwriting. */
  const renderAddControl=(p:Sku,g?:FlavorGroup<Sku>,large?:boolean)=>{
    const qty=counter[p.id]??0;
    const otherSelected=g?.variants.some(v=>v.id!==p.id&&(counter[v.id]??0)>0);
    const variantWord=p.format==="pod_refill"?"Pod":p.format==="pod_kit"?"Kit":"";
    if(qty>0)return <div className={`ex-stepper${large?" large":""}`}
      role="group" aria-label={`${p.flavor_name} quantity`}>
      <button type="button" aria-label={`Remove one ${p.flavor_name}`}
        onClick={e=>{e.stopPropagation();setQty(p,qty-1);}}>
        <Minus size={18}/></button>
      <span aria-label={`${qty} selected`}>{qty}</span>
      <button type="button" aria-label={`Add one more ${p.flavor_name}`}
        onClick={e=>{e.stopPropagation();setQty(p,qty+1);}}>
        <Plus size={18}/></button>
    </div>;
    return <button type="button" className={`ex-add${large?" large":""}`}
      aria-label={`Add ${p.flavor_name}${variantWord?` ${variantWord}`:""} to selection`}
      onClick={e=>{e.stopPropagation();addToCounter(p);}}>
      <Plus size={16}/> Add{otherSelected&&variantWord?` ${variantWord}`:""}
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
      setNotice("Selection restored. Review it in your tray.");
    } else setCodeError("That code didn't match a saved selection on this kiosk, or it expired.");
  };
  const pickVariant=(g:FlavorGroup<Sku>,matched:Sku[]):Sku=>{
    const chosen=g.variants.find(v=>v.id===selectedVariant[g.key]);
    if(chosen&&matched.some(v=>v.id===chosen.id))return chosen;
    return matched[0]??g.variants[0];
  };
  const blurOnEmptyTap=(e:ReactPointerEvent)=>{
    if(e.target===e.currentTarget)searchRef.current?.blur();
  };

  const familyChips=()=><div className="ex-familychips"
    role="group" aria-label={`${filters.brand??""} flavors`}>
    <span className="ex-chiplabel" aria-hidden="true">Flavor</span>
    {FAMILY_CHIPS.map(f=>{const n=familyCounts[f]??0;
      const on=query.trim().toLowerCase()===f.toLowerCase();
      return <button key={f} type="button" disabled={n===0}
        className={on?"ex-familychip on":"ex-familychip"} aria-pressed={on}
        onClick={()=>{if(on)clearQuery();else{setQuery(f);setMode("results");}}}>
        {f} <span>{n}</span></button>;})}
  </div>;
  const renderTile=(hit:(typeof visibleHits)[number],i:number)=>{
    const g=hit.group;
    const p=pickVariant(g,hit.matchedVariants);
    const inCompare=compare.includes(g.key);
    const selected=g.variants.some(v=>(counter[v.id]??0)>0);
    const price=priceOf(p);
    const expanded=expandedKey===g.key;
    const dimmed=expandedKey!==null&&!expanded;
    const variantChips=g.variants.length>1&&<div className="ex-chips" role="group"
        aria-label={`${g.flavorName} strengths`}>
        {g.variants.map(v=><button key={v.id} type="button"
          className={v.id===p.id?"ex-chip on":"ex-chip"} aria-pressed={v.id===p.id}
          onClick={e=>{e.stopPropagation();
            setSelectedVariant(prev=>({...prev,[g.key]:v.id}));}}>
          {(counter[v.id]??0)>0&&<span className="ex-variant-dot"
            aria-label="selected">✓</span>}{variantLabel(v)}{priceOf(v)!==null?` · $${priceOf(v)!.toFixed(2)}`:""}</button>)}
      </div>;
    const priceStock=(exploreSettings.showPrice||exploreSettings.showStock)&&
        <div className="ex-pricestock">
          {exploreSettings.showPrice&&price!==null&&
            <span className="ex-price">${price.toFixed(2)}</span>}
          {exploreSettings.showPrice&&price===null&&exploreSettings.showStock&&stockOf(p)==="Ask staff"
            ? <span className="ex-stock">Price &amp; stock: ask staff</span>
            : <>
                {exploreSettings.showPrice&&price===null&&
                  <span className="ex-stock">Price: ask staff</span>}
                {exploreSettings.showStock&&
                  <span className="ex-stock">{stockOf(p)}</span>}
              </>}
        </div>;
    const actions=<div className="ex-tileactions">
        {renderAddControl(p,g)}
      </div>;
    const compareBtn=<button type="button"
        className={inCompare?"ex-comparebtn on":"ex-comparebtn"}
        aria-label={inCompare?`Remove ${g.flavorName} from compare`:`Add ${g.flavorName} to compare`}
        aria-pressed={inCompare} title="Compare"
        onClick={e=>{e.stopPropagation();toggleCompare(g.key,g.flavorName);}}>
        <Scale size={20}/>
      </button>;

    return <article key={g.key}
      ref={el=>{if(el)tileRefs.current.set(g.key,el);else tileRefs.current.delete(g.key);}}
      className={`ex-tile${selected?" selected":""}${expanded?" expanded":""}${dimmed?" dimmed":""}`}
      style={{animationDelay:`${i*45}ms`}}
      aria-expanded={expanded}
      onClick={()=>setExpandedKey(expanded?null:g.key)}>
      {selected&&<span className="ex-selected-badge" aria-label="Selected">
        <Check size={16} strokeWidth={3}/></span>}
      {compareBtn}
      <div className="ex-tile-main">
      <p className="ex-eyebrow">{g.brand} · {g.series}</p>
      <h2>{g.flavorName}</h2>
      <p className="ex-strengthpill">{strengthPill(p)}
        {p.format!=="one_piece"?` · ${formatLabel(p)}`:""}
        {p.max_puffs?` · ${Math.round(p.max_puffs/1000)}k`:""}</p>
      {!expanded&&g.secondaryNote.trim()&&<p className="ex-snippet">{g.secondaryNote.trim()}</p>}
      <div className="ex-visual"><DeviceArt p={p}/></div>
      {!expanded&&variantChips}
      {!expanded&&priceStock}
      {!expanded&&(g.sweetness>=0||g.cooling>=0)&&<MiniBars sweet={Math.max(g.sweetness,0)} cool={Math.max(g.cooling,0)}/>}
      {!expanded&&actions}
      </div>
      {expanded&&<div className="ex-expand-panel" onClick={e=>e.stopPropagation()}>
        <button type="button" className="ex-collapse" aria-label={`Close ${g.flavorName} details`}
          title="Close" onClick={()=>setExpandedKey(null)}><X size={18}/></button>
        {g.secondaryNote.trim()
          ? <p className="ex-expand-desc">{g.secondaryNote.trim()}</p>
          : <p className="ex-expand-desc ex-expand-nodesc">No flavor description yet — ask staff.</p>}
        <div className="ex-expand-facts">
          <span><b>{familyLabel(p.flavor_family)}</b><small>Profile</small></span>
          <span><b>{p.max_puffs?p.max_puffs.toLocaleString():"Ask staff"}</b><small>Puffs</small></span>
          <span><b>{formatLabel(p)}</b><small>Format</small></span>
          <span><b>{strengthPill(p)}</b><small>Strength</small></span>
        </div>
        {variantChips}
        {priceStock}
        {(g.sweetness>=0||g.cooling>=0)&&<MiniBars sweet={Math.max(g.sweetness,0)} cool={Math.max(g.cooling,0)}/>}
        {actions}
        {selected&&<p className="ex-expand-next">Selected ✓ — tap <b>Review selection</b> in the tray, confirm, show your pickup code at the counter.</p>}
      </div>}
    </article>;
  };

  return <>
    <section className="orientation-guard" role="status"><div className="orientation-card">
      <div className="orientation-icon"><RotateCw size={30} strokeWidth={1.6}/></div>
      <p className="orientation-eyebrow">{brandConfig.name.toUpperCase()} KIOSK</p>
      <h1>Turn your iPad sideways</h1><p>Designed for landscape. Rotate to continue.</p>
    </div></section>

    <main className={`m1-shell m1-screen-${screen}`} aria-label={`${brandConfig.name} in-store kiosk`}>
      {(screen==="attract"||screen==="age")&&<>
        <header className="m1-top">
          <span className="m1-wordmark"><span className="m1-mark">p</span>{brandConfig.name}</span>
          <Pill variant="icon" className="ex-adminbtn" aria-label="Admin settings" title="Admin settings"
            onClick={()=>openAdmin("attract")}><LockKeyhole size={17}/></Pill>
        </header>
        {screen==="attract"&&<section className="m1-attract m1-screen-enter m1-attract-tap"
          role="button" tabIndex={0} aria-label={`Tap anywhere to explore ${brandConfig.name}, 21 and older`}
          onClick={()=>setScreen("age")}
          onKeyDown={e=>{if(e.key==="Enter"||e.key===" ")setScreen("age");}}>
          <p className="m1-store-name">{brandConfig.name}</p>
          <h1>{brandConfig.tagline}</h1>
          <AttractCarousel settings={attractSettings}/>
          <Pill variant="outline" size="lg" className="ex-ghost-cta" onClick={()=>setScreen("age")}>21+ · Tap to Explore <ArrowRight size={19}/></Pill>
          <p className="m1-fine">For adults 21 and older only. Please have valid ID ready.</p>
          <p className="m1-warning">WARNING: This product contains nicotine. Nicotine is an addictive chemical.</p>
          <button type="button" className="have-code"
            onClick={e=>{e.stopPropagation();setCodeOpen(true);setCodeEntry("");setCodeError(null);}}>
            Have a pickup code?</button>
        </section>}
        {screen==="age"&&<section className="m1-attract"><div className="m1-agecard">
          <p className="m1-eyebrow">Before we begin</p><div className="m1-age">21<span>+</span></div>
          <h2>Are you 21 <span>or older?</span></h2>
          <p>By continuing you confirm you meet the legal age to view age-restricted products here.</p>
          <p className="m1-warning">WARNING: This product contains nicotine. Nicotine is an addictive chemical.</p>
          <Pill variant="outline" size="lg" className="m1-age-yes ex-ghost-cta" onClick={()=>setScreen("explore")}>Yes, I’m 21 or older <ArrowRight size={19}/></Pill>
          <Pill variant="outline" size="md" className="m1-age-no" onClick={reset}>No, take me back</Pill>
        </div></section>}
      </>}

      {screen==="admin"&&!pinOk&&<div className="m1-screen-wrap m1-screen-enter pin-wrap">
        <div className="pin-card">
          <LockKeyhole size={28}/>
          <h2>Admin PIN</h2>
          <p>Enter the 4-digit PIN to open review and settings.</p>
          <div className="pin-dots" aria-label={`${pinEntry.length} digits entered`}>
            {[0,1,2,3].map(i=><i key={i} className={i<pinEntry.length?"on":""}/>)}
          </div>
          {pinError&&<p className="pin-error">Wrong PIN. Try again.</p>}
          <div className="pin-pad">
            {["1","2","3","4","5","6","7","8","9","","0","⌫"].map(k=>
              <button key={k||"blank"} type="button" disabled={!k}
                onClick={()=>{
                  if(k==="⌫"){setPinEntry(pinEntry.slice(0,-1));return;}
                  const next=(pinEntry+k).slice(0,4); setPinEntry(next); setPinError(false);
                  if(next.length===4){
                    const saved=window.localStorage.getItem("puffbuddy.adminPin")||"2468";
                    if(next===saved){setPinOk(true);setPinEntry("");}
                    else{setPinError(true);setPinEntry("");}
                  }
                }}>{k}</button>)}
          </div>
          <Pill variant="ghost" size="sm" onClick={()=>{setPinEntry("");setPinError(false);setScreen(adminReturn);}}>
            <ArrowLeft size={15}/> Back</Pill>
        </div>
      </div>}
      {screen==="admin"&&pinOk&&<div className="m1-screen-wrap m1-screen-enter">
        <div className="rv-tabs" role="group" aria-label="Admin section">
          <button type="button" className={adminTab==="review"?"on":""} aria-pressed={adminTab==="review"}
            onClick={()=>setAdminTab("review")}>Review queue</button>
          <button type="button" className={adminTab==="settings"?"on":""} aria-pressed={adminTab==="settings"}
            onClick={()=>setAdminTab("settings")}>Settings</button>
        </div>
        {adminTab==="review"
          ? <AdminReview closeLabel={adminReturn==="explore"?"Back to Explore":"Back to attract"}
              onClose={()=>setScreen(adminReturn)}/>
          : <AttractAdmin settings={attractSettings} onChange={updateAttractSettings}
              explore={exploreSettings} onExploreChange={updateExploreSettings}
              closeLabel={adminReturn==="explore"?"Back to Explore":"Back to attract"}
              onClose={()=>setScreen(adminReturn)} onLockSession={reset}/>}
      </div>}

      {screen==="explore"&&<div className={searchDocked&&mode==="idle"?"ex-wrap m1-screen-enter ex-search-docked-idle":"ex-wrap m1-screen-enter"}>
        <header className="ex-header">
          {/* Persistent Home navigation (Reddy 2026-12-19: "From here i
              dont have an option to go anywhere"). Logo tap and the
              explicit Home button both return to Mood/Brand discovery
              from any grid; selection tray + compare are preserved. */}
          <div className="ex-header-left">
            {mode==="results"&&<button type="button" className="ex-homebtn"
              aria-label="Home — back to Mood and Brand"
              onClick={goHomeDiscovery}>
              <ArrowLeft size={18}/><House size={18}/> Home</button>}
            <button type="button" className="m1-wordmark ex-logobtn"
              aria-label={`${brandConfig.name} — Home, back to Mood and Brand`}
              onClick={goHomeDiscovery}>
              <span className="m1-mark">p</span>{brandConfig.name}</button>
          </div>
          <Pill variant="icon" className="ex-adminbtn" aria-label="Admin settings" title="Admin settings"
            onClick={()=>openAdmin("explore")}><LockKeyhole size={17}/></Pill>
        </header>

        {/* One search bar DOM node: glides from hero to header so the
            iPad keyboard/focus survives the move. */}
        <div ref={searchbarRef}
          className={mode==="results"||searchDocked?"ex-searchbar results":"ex-searchbar idle"}
          role="search">
          <Search size={19} className="ex-searchglass" aria-hidden="true"/>
          <input ref={searchRef} value={query} enterKeyHint="search"
            placeholder="Search flavors, brands, strengths…"
            aria-label="Search flavors, brands, strengths"
            onFocus={()=>{if(mode==="idle"&&!searchDocked){
              captureSearchFlip();setSearchDocked(true);}}}
            onBlur={()=>{if(mode==="idle"&&!query.trim()&&searchDocked){
              captureSearchFlip();setSearchDocked(false);}}}
            onChange={e=>{const v=e.target.value;
              if(mode==="idle"&&!searchDocked)captureSearchFlip();
              setQuery(v);
              if(v.trim())setMode("results");
              else if(filters.brand||filters.mood)setMode("results");
              else if(mode==="results")goHomeDiscovery();}}/>
          {mode==="results"&&<>
            {query.trim()&&<button type="button" className="ex-iconbtn"
              aria-label="Clear search, back to browsing" title="Clear search"
              onClick={exitSearch}><X size={18}/></button>}
            <button type="button"
              className={filtersOpen?"ex-iconbtn ex-filterbtn open":"ex-iconbtn ex-filterbtn"}
              aria-label={activeCount>0?`Filters, ${activeCount} active`:"Filters"}
              aria-expanded={filtersOpen} title="Filters"
              onClick={()=>setFiltersOpen(!filtersOpen)}>
              <SlidersHorizontal size={18}/>
              {activeCount>0&&<span className="ex-activedot" aria-hidden="true"/>}
            </button>
          </>}
        </div>

        {searchDocked&&mode==="idle"&&<div className="ex-search-spacer" aria-hidden="true"/>}
        {mode==="results"&&filtersOpen&&counts&&
          <div className="ex-popover" role="dialog" aria-label="Refine results">
            <p className="m1-pophead">Strength</p>
            <div className="m1-pillrow">{STRENGTH_FILTERS.map(s=>
              <Pill key={s} variant="outline" size="sm" className="ex-strengthfilter"
                disabled={counts.strength[s]===0&&filters.strength!==s} active={filters.strength===s}
                onClick={()=>setFilters(f=>({...f,strength:f.strength===s?null:s}))}>
                <span className="ex-sf-main">{s} <span className="ex-pillcount">{counts.strength[s]}</span></span>
                <span className="ex-sf-sub">{STRENGTH_SUBLABELS[s]}</span></Pill>)}</div>
            <p className="m1-pophead">Brand</p>
            <div className="m1-pillrow">{Object.keys(counts.brand).map(b=>
              <Pill key={b} variant="outline" size="sm"
                disabled={counts.brand[b]===0&&filters.brand!==b} active={filters.brand===b}
                onClick={()=>setFilters(f=>({...f,brand:f.brand===b?null:b}))}>
                {b} <span className="ex-pillcount">{counts.brand[b]}</span></Pill>)}</div>
            <p className="m1-pophead">Mood</p>
            <div className="m1-pillrow">{MOODS.map(m=>
              <Pill key={m.id} variant="outline" size="sm" disabled={counts.mood[m.id]===0&&filters.mood!==m.id} active={filters.mood===m.id}
                onClick={()=>setFilters(f=>({...f,mood:f.mood===m.id?null:m.id}))}>
                {m.label} <span className="ex-pillcount">{counts.mood[m.id]}</span></Pill>)}</div>
            <div className="ex-popfoot">
              <Pill variant="ghost" size="sm" disabled={activeCount===0&&!query.trim()}
                onClick={goHomeDiscovery}>Clear all</Pill>
              <Pill variant="outline" size="sm" onClick={()=>setFiltersOpen(false)}>
                Show {hits.length} {hits.length===1?"flavor":"flavors"}</Pill>
            </div>
          </div>}

        {mode==="idle"&&<>
          <section className="ex-hero">
            {cardTab==="mood"
              ? <h1>What flavor are you <span>in the mood for?</span></h1>
              : <h1>Pick a <span>brand</span></h1>}
          </section>
          <section className="ex-cards" aria-label="Browse by mood or brand">
            {dbState==="loading"&&<p className="ex-loading" role="status">Loading flavors…</p>}
            <div className="ex-segtoggle" role="group" aria-label="Card type">
              <button type="button" className={cardTab==="mood"?"on":""}
                aria-pressed={cardTab==="mood"} onClick={()=>setCardTab("mood")}>Mood</button>
              <button type="button" className={cardTab==="brand"?"on":""}
                aria-pressed={cardTab==="brand"} onClick={()=>setCardTab("brand")}>Brand</button>
            </div>
            <div className="ex-cardrow" key={cardTab}>
              {cardTab==="mood"&&MOODS.filter(m=>groups.some(g=>g.variants.some(v=>matchesMood(v,m.id)))).map((m,i)=>{
                const Icon=MOOD_ICON[m.id];
                const n=groups.filter(g=>g.variants.some(v=>matchesMood(v,m.id))).length;
                return <button key={m.id} type="button" className="ex-bigcard"
                  style={{background:MOOD_TINT[m.id],animationDelay:`${i*60}ms`}}
                  onClick={()=>{captureSearchFlip();setFilters({...EMPTY_FILTERS,mood:m.id});setMode("results");}}>
                  <span className="ex-countbadge" aria-label={`${n} flavors`}>{n}</span>
                  <span className="ex-bigicon"><Icon size={30} strokeWidth={1.7}/></span>
                  <span className="ex-biglabel">{m.label}</span>
                  <span className="ex-bigsub">{m.sub}</span>
                  <span className="ex-bigexamples">{m.examples}</span>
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
                  <span className="ex-countbadge" aria-label={`${bg.length} flavors`}>{bg.length}</span>
                  <span className="ex-bigicon ex-brandinitial">{b.charAt(0)}</span>
                  <span className="ex-biglabel">{b}</span>
                  <span className="ex-bigsub">{bg.length} flavors · {seriesN} {seriesN===1?"series":"series"}</span>
                  <span className="ex-bigsub">{range}{hasNix&&pcts.length>0?" · Nixodine":""}</span>
                </button>;})}
            </div>
            <div className="ex-idlefoot">
              <button type="button" className="have-code"
                onClick={()=>{setCodeOpen(true);setCodeEntry("");setCodeError(null);}}>
                Have a pickup code?</button>
            </div>
          </section>
        </>}

        {mode==="results"&&<section
          className={`ex-results ex-rows-${exploreSettings.rows}${filters.brand?" ex-results-brand":""}`}
          aria-label="Flavor results" onPointerDown={blurOnEmptyTap}>
          {filters.brand&&familyChips()}
          <div className="ex-chipbar">
          {filters.brand&&brandSeries.length>1&&
            <div className="ex-serieschips" role="group" aria-label={`${filters.brand} series`}>
              <span className="ex-chiplabel" aria-hidden="true">Series</span>
              <button type="button" className={!filters.series?"ex-serieschip on":"ex-serieschip"}
                aria-pressed={!filters.series}
                onClick={()=>setFilters(f=>({...f,series:null}))}>
                All {filters.brand}</button>
              {brandSeries.map(sn=>
                <button key={sn.name} type="button"
                  className={filters.series===sn.name?"ex-serieschip on":"ex-serieschip"}
                  aria-pressed={filters.series===sn.name}
                  onClick={()=>setFilters(f=>({...f,series:f.series===sn.name?null:sn.name}))}>
                  {sn.name} <span>{sn.count}</span></button>)}
            </div>}
          {(activeCount>0||query.trim())&&<div className="ex-activechips" aria-label="Active filters">
            <span className="ex-chiplabel ex-chiplabel-active" aria-hidden="true">Filters</span>
            {filters.mood&&<button type="button" className="ex-activechip"
              onClick={()=>removeContextChip({...filters,mood:null})}>
              {MOODS.find(m=>m.id===filters.mood)?.label} <X size={14}/></button>}
            {filters.brand&&<button type="button" className="ex-activechip"
              onClick={()=>removeContextChip({...filters,brand:null,series:null})}>
              {filters.brand} <X size={14}/></button>}
            {filters.series&&<button type="button" className="ex-activechip"
              onClick={()=>setFilters(f=>({...f,series:null}))}>
              {filters.series} <X size={14}/></button>}
            {filters.strength&&<button type="button" className="ex-activechip"
              onClick={()=>removeFilterChip({...filters,strength:null})}>
              {filters.strength} {STRENGTH_SUBLABELS[filters.strength]} <X size={14}/></button>}
            {query.trim()&&<button type="button" className="ex-activechip"
              onClick={clearQuery}>“{query.trim()}” <X size={14}/></button>}
            <button type="button" className="ex-clearall"
              onClick={goHomeDiscovery}>Clear all</button>
            <span className="ex-resultcount" role="status">
              {hits.length} {hits.length===1?"flavor":"flavors"}</span>
          </div>}
          </div>
          {correction&&<p className="ex-correction" role="status">
            Showing matches for “{correction.to}” — you typed “{correction.from}”.</p>}
          {visibleHits.length>0
            ? <div className="ex-grid" onPointerDown={blurOnEmptyTap}
                style={{gridTemplateColumns:`repeat(${columnsForRows(exploreSettings.rows)},1fr)`,
                        gridTemplateRows:`repeat(${exploreSettings.rows},1fr)`}}>
                {visibleHits.map(renderTile)}
                {Array.from({length:Math.max(0,capacity-visibleHits.length-
                  (typeof expandedKey!=="undefined"&&expandedKey?1:0))},
                  (_,k)=><div key={`filler-${k}`} className="ex-tile ex-tile-filler"
                    aria-hidden="true"/>)}
              </div>
            : dbState==="loading"
              ? <div className="m1-empty ex-empty"><h2>Loading flavors…</h2></div>
              : <div className="m1-empty ex-empty"><h2>No flavors match</h2>
                <p>Check the spelling, or clear the search and filters to browse everything.</p>
                <div className="detail-actions">
                  {query.trim()&&<Pill variant="outline" size="md" onClick={clearQuery}>Clear search</Pill>}
                  {activeCount>0&&<Pill variant="outline" size="md"
                    onClick={goHomeDiscovery}>Clear filters</Pill>}
                  <Pill variant="outline" size="md" onClick={goHomeDiscovery}>Browse by mood or brand</Pill>
                </div>
              </div>}
          {hits.length>0&&<div className="ex-pager">
            <Pill variant="outline" size="sm" disabled={safePage===0} className="ex-pagerbtn" aria-label="Previous page" title="Previous page"
              onClick={()=>setPage(safePage-1)}><ArrowLeft size={18}/></Pill>
            <span role="status">Showing {safePage*capacity+1}–{safePage*capacity+visibleHits.length} of {hits.length}</span>
            <Pill variant="outline" size="sm" disabled={safePage>=pageCount-1} className="ex-pagerbtn" aria-label="Next page" title="Next page"
              onClick={()=>setPage(safePage+1)}><ArrowRight size={18}/></Pill>
          </div>}
        </section>}

        <footer className={dockVisible?"m1-dock show ex-tray":"m1-dock ex-tray"}
          aria-hidden={!dockVisible}>
          {counterCount>0&&<span className="ex-traycount" role="status">
            <ShoppingBag size={18}/> {counterCount} selected
            {pickupCode?` · code ${pickupCode}`:""}</span>}
          {(compare.length>0||selectedGroupKeys.length>=2)&&<Pill variant="outline" size="md" disabled={compareCount<2}
            onClick={openCompare}>
            <Scale size={17}/> {compare.length>=2?`Compare (${compare.length})`
              :selectedGroupKeys.length>=2?`Compare selected (${compareCount}${selectedGroupKeys.length>compareCap?` of ${selectedGroupKeys.length}`:""})`
              :"Compare — add 1 more"}</Pill>}
          <Pill variant="ghost" size="md"
            onClick={()=>{setCounter({});setCompare([]);setPickupCode(null);
              setNotice("Selection cleared.");}}>Clear</Pill>
          {counterCount>0&&<Pill variant="dark" size="md" active
            className="ex-review-primary"
            onClick={()=>{setCounterPhase(pickupCode?"confirmed":"review");setShowCounter(true);}}>
            Review selection ({counterCount}) <ArrowRight size={17}/></Pill>}
        </footer>
      </div>}

      {detail&&<div className="m1-overlay" onClick={()=>setDetail(null)}><div className="m1-detail" onClick={e=>e.stopPropagation()}>
        <button type="button" className="detail-close detail-close-corner" aria-label="Close product" title="Close"
          onClick={()=>setDetail(null)}><X size={18}/></button>
        <div className="m1-detailart"><DeviceArt p={detail} large/></div>
        <div className="m1-detailbody">
          <p className="m1-brandline">{detail.brand} · {detail.series}</p>
          <h2>{detail.flavor_name}</h2>
          <p className="ex-strengthpill detail">{strengthPill(detail)}</p>
          {detail.secondary_note&&<p className="m1-note">{detail.secondary_note}</p>}
          {detailGroup&&detailGroup.variants.length>1&&
            <div className="ex-chips ex-detailchips" role="group" aria-label="Strength">
              {detailGroup.variants.map(v=><button key={v.id} type="button"
                className={v.id===detail.id?"ex-chip on":"ex-chip"}
                aria-pressed={v.id===detail.id}
                onClick={()=>{setDetail(v);
                  setSelectedVariant(prev=>({...prev,[detailGroup.key]:v.id}));}}>
                {(counter[v.id]??0)>0&&<span className="ex-variant-dot"
                  aria-label="selected">✓</span>}{variantLabel(v)}</button>)}
            </div>}
          <div className="detail-specs">
            <span><b>{strengthPill(detail)}</b><small>Strength</small></span>
            <span><b>{detail.max_puffs?detail.max_puffs.toLocaleString():"Ask staff"}</b><small>Puffs</small></span>
            <span><b>{formatLabel(detail)}</b><small>Format</small></span>
            <span><b>{detail.series}</b><small>Series</small></span>
            {exploreSettings.showPrice&&<span><b>{priceOf(detail)!==null?`$${priceOf(detail)!.toFixed(2)}`:"Ask staff"}</b><small>Price</small></span>}
            {exploreSettings.showStock&&<span><b>{stockOf(detail)}</b><small>Stock</small></span>}
            <span><b>{familyLabel(detail.flavor_family)}</b><small>Profile</small></span>
            {detail.battery_mah&&<span><b>{detail.battery_mah.toLocaleString()} mAh</b><small>Battery</small></span>}
            {detail.liquid_ml&&<span><b>{detail.liquid_ml} ml</b><small>Liquid</small></span>}
          </div>
          {detail.sweetness_level>=0&&<Meter label="Sweetness" value={detail.sweetness_level}/>}
          {detail.cooling_level>=0&&<Meter label="Coolness" value={detail.cooling_level}/>}
          {(detail.sweetness_level>=0||detail.cooling_level>=0)&&
            <p className="m1-note ex-draftnote">Scores published by {detail.brand}.</p>}
          {(displayConfig.showShelfSlot&&detail.shelf_slot)&&<p className="m1-note">Shelf {detail.shelf_slot}</p>}
          <div className="detail-addrow">
            {renderAddControl(detail,detailGroup,true)}
            {(counter[detail.id]??0)>0&&<span className="m1-note">Selected for counter</span>}
          </div>
          <p className="detail-nextstep">Next: tap <b>Review selection</b> in the tray, confirm,
            then show your pickup code at the counter.</p>
          <div className="detail-actions">
            {detailGroup&&<Pill variant="outline" size="md" active={compare.includes(detailGroup.key)}
              onClick={()=>toggleCompare(detailGroup.key,detail.flavor_name)}>
              <Scale size={16}/> {compare.includes(detailGroup.key)?"In compare ✓":"Add to compare"}</Pill>}
            {counterCount>0&&<Pill variant="outline" size="md"
              onClick={()=>{setDetail(null);
                setCounterPhase(pickupCode?"confirmed":"review");setShowCounter(true);}}>
              Review selection ({counterCount})</Pill>}
            <Pill variant="ghost" size="sm" onClick={()=>setDetail(null)}>
              <ArrowLeft size={15}/> Back to browsing</Pill>
          </div>
        </div>
      </div></div>}

      {showCompare&&<div className="m1-overlay" onClick={()=>setShowCompare(false)}>
        <div className="sheet" onClick={e=>e.stopPropagation()}>
          <div className="sheet-head"><h2>Compare</h2>
            <button type="button" className="detail-close" aria-label="Close compare" title="Close"
              onClick={()=>setShowCompare(false)}><X size={18}/></button></div>
          <p className="m1-note">Highlighted rows are where these differ.</p>
          {(()=>{const compareGroups=compare.map(k=>groups.find(g=>g.key===k))
              .filter((g):g is FlavorGroup<Sku>=>Boolean(g));
            const items=compareGroups.map(g=>pickVariant(g,g.variants));
            const rows:{label:string;value:(p:Sku)=>string}[]=[
              ...(exploreSettings.showPrice?[{label:"Price",value:(p:Sku)=>priceOf(p)!==null?`$${priceOf(p)!.toFixed(2)}`:"Ask staff"}]:[]),
              ...(exploreSettings.showStock?[{label:"Stock",value:(p:Sku)=>stockOf(p)}]:[]),
              {label:"Puffs",value:p=>p.max_puffs?p.max_puffs.toLocaleString():"Ask staff"},
              {label:"Strength",value:p=>strengthPill(p)},
              {label:"Format",value:p=>formatLabel(p)},
              {label:"Profile",value:p=>familyLabel(p.flavor_family)},
              ...(items.some(p=>p.battery_mah)?[{label:"Battery",value:(p:Sku)=>p.battery_mah?`${p.battery_mah.toLocaleString()} mAh`:"—"}]:[]),
              ...(items.some(p=>p.liquid_ml)?[{label:"Liquid",value:(p:Sku)=>p.liquid_ml?`${p.liquid_ml} ml`:"—"}]:[]),
              ...(items.some(p=>p.sweetness_level>=0)?[{label:"Sweet",value:(p:Sku)=>p.sweetness_level>=0?`${p.sweetness_level}/3`:"—"}]:[]),
              ...(items.some(p=>p.cooling_level>=0)?[{label:"Ice",value:(p:Sku)=>p.cooling_level>=0?`${p.cooling_level}/3 · ${iceLabel(p.cooling_level)}`:"—"}]:[]),
            ];
            return <div className="compare-grid" style={{gridTemplateColumns:`repeat(${Math.max(items.length,1)},1fr)`}}>
            {items.map((p,ci)=><article key={compareGroups[ci].key} className="compare-col">
                <DeviceArt p={p}/>
                <p className="m1-brandline">{p.brand} · {p.series}</p>
                <h3>{p.flavor_name}</h3>
                <dl>{rows.map(r=>{
                  /* Highlight only cells that differ from the common
                     (majority) value: three $20s stay plain, the $15
                     stands out. All-different rows highlight all. */
                  const vals=items.map(r.value);
                  const mode=vals.slice().sort((a,b)=>
                    vals.filter(v=>v===b).length-vals.filter(v=>v===a).length)[0];
                  const differs=new Set(vals).size>1&&r.value(p)!==mode;
                  return <div key={r.label} className={differs?"compare-diff":""}>
                    <dt>{r.label}</dt><dd>{r.value(p)}</dd></div>;})}
                </dl>
                {p.secondary_note&&<p className="compare-note">{p.secondary_note}</p>}
                {compareGroups[ci].variants.length>1&&
                  <div className="ex-chips compare-variantchips" role="group"
                    aria-label={`${p.flavor_name} variant`}>
                    {compareGroups[ci].variants.map(v=><button key={v.id} type="button"
                      className={v.id===p.id?"ex-chip on":"ex-chip"}
                      aria-pressed={v.id===p.id}
                      onClick={()=>setSelectedVariant(prev=>
                        ({...prev,[compareGroups[ci].key]:v.id}))}>
                      {(counter[v.id]??0)>0&&<span className="ex-variant-dot"
                        aria-label="selected">✓</span>}{variantLabel(v)}
                      {priceOf(v)!==null?` · $${priceOf(v)!.toFixed(2)}`:""}</button>)}
                  </div>}
                <div className="compare-actions">
                {renderAddControl(p,compareGroups[ci])}
                <Pill variant="ghost" size="sm"
                  onClick={()=>toggleCompare(compareGroups[ci].key,p.flavor_name)}>
                  Remove from compare</Pill>
                </div>
              </article>)}
          </div>;})()}
        </div></div>}
      {showCounter&&<div className="m1-overlay" onClick={()=>setShowCounter(false)}>
        <div className="sheet counter-sheet" onClick={e=>e.stopPropagation()}>
          <div className="sheet-head">
            <h2>{counterPhase==="confirmed"?"Selected for counter":"Review your selection"}</h2>
            <button type="button" className="detail-close" aria-label="Close selection" title="Close"
              onClick={()=>setShowCounter(false)}><X size={18}/></button></div>
          {counterPhase==="confirmed"&&pickupCode
            ? <div className="pickup-code" role="status">
                <span>Your pickup code</span><b>{pickupCode}</b>
                <p>Show this screen or code at the counter — staff will grab
                  these for you. Code works on this kiosk for 2 hours if the
                  screen resets (“Have a pickup code?”).</p></div>
            : <p className="m1-note">Check your flavors, then confirm to get a
                4-digit pickup code to show at the counter.</p>}
          <ol className="counter-list">
            {counterIds.map(id=>{const p=(dbCatalog??[]).concat(catalog).find(x=>x.id===id); if(!p)return null;
              return <li key={id}><DeviceArt p={p}/>
                <span><b>{p.flavor_name}</b><small>{p.brand} · {p.series} · {strengthPill(p)}
                {exploreSettings.showPrice?` · ${priceOf(p)!==null?`$${priceOf(p)!.toFixed(2)}`:"Ask staff for price"}`:""}
                {exploreSettings.showStock?` · ${stockOf(p)}`:""}</small></span>
                {renderAddControl(p)}
                <button type="button" className="counter-remove" aria-label={`Remove ${p.flavor_name}`} title="Remove"
                  onClick={()=>setQty(p,0)}><X size={17}/></button></li>;})}
          </ol>
          {counterCount===0&&<p className="m1-note">Your selection is empty. Add a flavor to get started.</p>}
          {exploreSettings.showPrice&&counterCount>0&&(()=>{const items=counterIds.map(id=>(dbCatalog??[]).concat(catalog).find(x=>x.id===id)).filter(Boolean) as Sku[];
            const known=items.filter(p=>priceOf(p)!==null)
              .map(p=>(priceOf(p) as number)*(counter[p.id]??1));
            return <p className="m1-note counter-total">{known.length===0
              ? <>Total: <b>ask staff</b></>
              : <>Total{known.length<items.length?` (known prices, ${items.length-known.length} ask staff)`:""}: <b>${known.reduce((a,b)=>a+b,0).toFixed(2)}</b></>}</p>;})()}
          <div className="detail-actions counter-actions">
            {counterPhase==="review"
              ? <>
                  <Pill variant="outline" size="md" onClick={()=>setShowCounter(false)}>Add another</Pill>
                  <Pill variant="outline" size="lg" disabled={counterCount===0}
                    onClick={confirmSelection}>Confirm selection</Pill>
                </>
              : <>
                  <Pill variant="outline" size="md" onClick={()=>setShowCounter(false)}>
                    Back to browse</Pill>
                  <Pill variant="ghost" size="md" onClick={startOver}>Start over</Pill>
                  <Pill variant="outline" size="md" onClick={()=>setShowCounter(false)}>
                    Done — show at counter</Pill>
                </>}
          </div>
        </div></div>}
      {codeOpen&&<div className="m1-overlay" onClick={()=>setCodeOpen(false)}>
        <div className="pin-card" onClick={e=>e.stopPropagation()}>
          <ShoppingBag size={28}/>
          <h2>Have a pickup code?</h2>
          <p>Enter your 4-digit code to restore your selection on this kiosk.</p>
          <div className="pin-dots" aria-label={`${codeEntry.length} digits entered`}>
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
            <ArrowLeft size={15}/> Back to browse</Pill>
        </div></div>}
      {idleWarn!==null&&<div className="m1-overlay idle-overlay" role="alertdialog"
        aria-label="Still browsing?">
        <div className="pin-card idle-card">
          <h2>Still browsing?</h2>
          <p>This screen resets in <b>{idleWarn}</b> {idleWarn===1?"second":"seconds"}.
            {counterCount>0?" Your pickup code can restore your selection.":""}</p>
          <Pill variant="outline" size="lg" onClick={()=>setIdleWarn(null)}>
            Keep browsing</Pill>
          <Pill variant="ghost" size="md" onClick={reset}>Start over</Pill>
        </div></div>}
      {notice&&<div className="m1-toast" role="status"><span>{notice}</span>
        <button aria-label="Dismiss message" title="Close" onClick={()=>setNotice(null)}><X size={17}/></button></div>}
    </main>
  </>;
}
