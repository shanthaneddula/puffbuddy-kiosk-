"use client";
import { useCallback, useEffect, useMemo, useRef, useState,
  type PointerEvent as ReactPointerEvent } from "react";
import { ArrowLeft, ArrowRight, CakeSlice, Check, ChevronRight, Citrus,
  Feather, LockKeyhole, Plus, RotateCw, Scale, Search, ShoppingBag,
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
import { BRAND_CARDS, EMPTY_FILTERS, MOODS, STRENGTH_FILTERS,
  activeFilterCount, capacityForRows, columnsForRows, diversifyFirstScreen,
  filterCounts, groupFlavors, iceLabel, matchesMood, overflowLabel, searchGroups,
  strengthLabel, type ExploreFilters, type FlavorGroup, type MoodId,
  } from "@/components/kiosk/explore-search";

/* Screen 3 Explore (owner-approved design board, 2026-12-16) replaces the
   old brand-tab deck. Fixed logo+lock base layer; idle mood/brand cards;
   search bar glides into the header; icon-only filter button; one X icon
   button clears and exits. PIN admin stays deferred (owner decision). */
type Screen = "attract" | "age" | "explore" | "admin";
/* TEMPORARY (Reddy, 2026-12-19): admin PIN screen disabled, including
   production/live, for usability testing until he says restore.
   Set to false to restore the PIN gate. */
const ADMIN_PIN_DISABLED = true;
const TINT: Record<string,string> = {
  "Fruit":"#ff7eb0","Candy/Sour":"#7ed957","Mint/Menthol":"#2ec4a6",
  "Slush/Beverage":"#4a9cf7","Dessert/Cereal/Cream":"#e09a6c","Tobacco":"#b08d57",
  "Shisha/Herbal":"#8b7cf0","Clear":"#c7c7cc",
};
const MOOD_ICON: Record<MoodId, typeof Snowflake> = {
  "extra-icy": Snowflake, "fruity": Citrus, "sweet-dessert": CakeSlice,
  "light": Feather, "hookah": Wind,
};
const MOOD_TINT: Record<MoodId,string> = {
  "extra-icy":"#e3f2fd","fruity":"#ffeef5","sweet-dessert":"#fdf0e4",
  "light":"#e8f6f0","hookah":"#efeafd",
};

function Meter({label,value}:{label:string;value:number}){
  return <div className="m1-meter"><span>{label}</span>
    <span className="m1-bar" role="img" aria-label={`${label} ${value} of 3`}>
      {[0,1,2].map(i=><i key={i} className={i<value?"on":""}/>)}</span>
    <span className="m1-meterval">{value}/3</span></div>;
}
function DeviceArt({p,large}:{p:Sku;large?:boolean}){
  const [imgFailed,setImgFailed]=useState(false);
  const src=large?p.image_url:(p.card_image_url??p.image_url);
  if(src&&!imgFailed) return <img className="m1-photo" src={src}
    alt={`${p.brand} ${p.series} ${p.flavor_name}`} loading="lazy"
    onError={()=>setImgFailed(true)}/>;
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
  product_images: { role: string; public_url: string | null; card_url: string | null }[] | null;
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
  const primary = r.product_images?.find((i) => i.role === "primary");
  const img = primary?.public_url ?? undefined;
  const cardImg = primary?.card_url ?? img;
  const vs = r.variants?.length ? r.variants : [{ id: 0, format: "disposable",
    strength_kind: "nicotine", nicotine_percent: 5, puff_count: null, price_cents: null, in_stock: null, stock_qty: null }];
  return vs.map((v): Sku => ({
    id: `db-${r.id}-${v.id}`, brand: r.series?.brands?.name ?? "",
    series: r.series?.name ?? "", flavor_name: r.name,
    format: v.format === "complete_kit" ? "pod_kit"
      : v.format === "replacement_pod" ? "pod_refill" : "one_piece",
    draw_style: "MTL", nicotine_pct: Number(v.nicotine_percent ?? 0),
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
  }));
});

const variantLabel = (v: Sku): string =>
  `${strengthLabel(v)}${v.format === "pod_kit" ? " Kit" : v.format === "pod_refill" ? " Pod" : ""}`;

export function KioskExperience(){
  const [screen,setScreen]=useState<Screen>("attract");
  const [adminReturn,setAdminReturn]=useState<"attract"|"explore">("attract");
  const [adminTab,setAdminTab]=useState<"settings"|"review">("review");
  const [mode,setMode]=useState<"idle"|"results">("idle");
  const [cardTab,setCardTab]=useState<"mood"|"brand">("mood");
  const [seriesBrand,setSeriesBrand]=useState<string|null>(null);
  const [query,setQuery]=useState("");
  const [filters,setFilters]=useState<ExploreFilters>(EMPTY_FILTERS);
  const [filtersOpen,setFiltersOpen]=useState(false);
  const [selectedVariant,setSelectedVariant]=useState<Record<string,string>>({});
  const [compare,setCompare]=useState<string[]>([]);
  const [counter,setCounter]=useState<string[]>([]);
  const [notice,setNotice]=useState<string|null>(null);
  const [detail,setDetail]=useState<Sku|null>(null);
  const [pinOk,setPinOk]=useState(false);
  const [pinEntry,setPinEntry]=useState("");
  const [pinError,setPinError]=useState(false);
  const [page,setPage]=useState(0);
  const [showCompare,setShowCompare]=useState(false);
  const [showCounter,setShowCounter]=useState(false);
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
  const searchRef=useRef<HTMLInputElement|null>(null);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);

  useEffect(()=>{
    try{
      const raw=window.localStorage.getItem(ATTRACT_STORAGE_KEY);
      if(raw)setAttractSettings(sanitizeAttractSettings(JSON.parse(raw)));
      const rawEx=window.localStorage.getItem(EXPLORE_STORAGE_KEY);
      if(rawEx)setExploreSettings(sanitizeExploreSettings(JSON.parse(rawEx)));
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

  const reset=useCallback(()=>{setScreen("attract");setMode("idle");setCardTab("mood");
    setQuery("");setFilters(EMPTY_FILTERS);setFiltersOpen(false);setSeriesBrand(null);
    setSelectedVariant({});setCompare([]);setCounter([]);setNotice(null);setDetail(null);setPinOk(ADMIN_PIN_DISABLED);setPinEntry("");setPinError(false);setPage(0);setShowCompare(false);setShowCounter(false);},[]);
  const idleMs=exploreSettings.idleSec===null
    ? brandConfig.idleResetMs : exploreSettings.idleSec*1000;
  useEffect(()=>{
    if(screen==="attract"||screen==="admin"||idleMs===0)return;
    const arm=()=>{if(timer.current)clearTimeout(timer.current);
      timer.current=setTimeout(reset,idleMs);};
    const ev:(keyof WindowEventMap)[]=["pointerdown","keydown","touchstart"];
    ev.forEach(e=>window.addEventListener(e,arm,{passive:true})); arm();
    return ()=>{ev.forEach(e=>window.removeEventListener(e,arm)); if(timer.current)clearTimeout(timer.current);};
  },[screen,reset,idleMs]);

  const [dbCatalog,setDbCatalog]=useState<Sku[]|null>(null);
  const [dbState,setDbState]=useState<"loading"|"db"|"seed">("loading");
  useEffect(()=>{
    const url=`${SUPABASE_URL}/rest/v1/flavors?status=eq.published&select=id,name,family,tags,short_description,sweetness,cooling,sourness,series(name,brands(name)),product_images(role,public_url,card_url),variants(id,format,strength_kind,nicotine_percent,puff_count,price_cents,in_stock,stock_qty)&order=id&limit=1000`;
    fetch(url,{headers:supabaseHeaders})
      .then(r=>r.ok?r.json():Promise.reject(new Error(String(r.status))))
      .then((rows:DbPublished[])=>{ if(rows.length){setDbCatalog(toSkus(rows));setDbState("db");} else setDbState("seed"); })
      .catch(()=>setDbState("seed")); /* seed fallback only after DB fails */
  },[]);
  // No seed flash: counts/cards wait for DB; seed only on failure.
  const groups=useMemo(()=>groupFlavors(dbCatalog??(dbState==="seed"?catalog:[])),[dbCatalog,dbState]);
  const hits=useMemo(()=>searchGroups(groups,query,filters),[groups,query,filters]);
  const capacity=capacityForRows(exploreSettings.rows);
  const orderedHits=useMemo(()=>diversifyFirstScreen(hits,capacity),[hits,capacity]);
  const pageCount=Math.max(1,Math.ceil(orderedHits.length/capacity));
  const safePage=Math.min(page,pageCount-1);
  const visibleHits=orderedHits.slice(safePage*capacity,(safePage+1)*capacity);
  useEffect(()=>{setPage(0);},[query,filters,mode]);
  const counts=useMemo(
    ()=>filtersOpen?filterCounts(groups,query,filters):null,[filtersOpen,groups,query,filters]);
  const activeCount=activeFilterCount(filters);
  const overflow=hits.length?`${safePage*capacity+visibleHits.length} of ${hits.length}`:null;
  const dockVisible=compare.length>0||counter.length>0;
  const detailGroup=detail
    ? groups.find(g=>g.variants.some(v=>v.id===detail.id)) : undefined;

  const toggle=(list:string[],set:(v:string[])=>void,id:string,max=99)=>{
    if(list.includes(id))set(list.filter(x=>x!==id));
    else if(list.length>=max)setNotice(`Compare holds up to ${max}. Remove one first.`);
    else set([...list,id]);
  };
  const exitSearch=useCallback(()=>{
    setQuery("");setFilters(EMPTY_FILTERS);setFiltersOpen(false);setMode("idle");setSeriesBrand(null);
    searchRef.current?.blur();
  },[]);
  const openAdmin=(from:"attract"|"explore")=>{setAdminReturn(from);setPinEntry("");setPinError(false);if(ADMIN_PIN_DISABLED)setPinOk(true);setScreen("admin");};
  const pickVariant=(g:FlavorGroup<Sku>,matched:Sku[]):Sku=>{
    const chosen=g.variants.find(v=>v.id===selectedVariant[g.key]);
    if(chosen&&matched.some(v=>v.id===chosen.id))return chosen;
    return matched[0]??g.variants[0];
  };
  const blurOnEmptyTap=(e:ReactPointerEvent)=>{
    if(e.target===e.currentTarget)searchRef.current?.blur();
  };

  const renderTile=(hit:(typeof visibleHits)[number],i:number)=>{
    const g=hit.group;
    const p=pickVariant(g,hit.matchedVariants);
    const inCompare=compare.includes(p.id);
    return <article key={g.key} className="ex-tile" style={{animationDelay:`${i*45}ms`}}
      onClick={()=>setDetail(p)}>
      <button type="button" className={inCompare?"ex-compare on":"ex-compare"}
        aria-label={inCompare?`Remove ${g.flavorName} from compare`:`Add ${g.flavorName} to compare`}
        aria-pressed={inCompare}
        onClick={e=>{e.stopPropagation();toggle(compare,setCompare,p.id,4);}}>
        {inCompare?<><Check size={15}/> Added</>:<><Plus size={15}/> Compare</>}
      </button>
      <p className="ex-eyebrow">{g.brand} · {g.series}</p>
      <h2>{g.flavorName}</h2>
      <div className="ex-visual"><DeviceArt p={p}/></div>
      {g.variants.length>1&&<div className="ex-chips" role="group"
        aria-label={`${g.flavorName} strengths`}>
        {g.variants.map(v=><button key={v.id} type="button"
          className={v.id===p.id?"ex-chip on":"ex-chip"} aria-pressed={v.id===p.id}
          onClick={e=>{e.stopPropagation();
            setSelectedVariant(prev=>({...prev,[g.key]:v.id}));}}>
          {variantLabel(v)}</button>)}
      </div>}
      <div className="ex-tilefoot">
        <span className="ex-strength">{strengthLabel(p)}{g.cooling>=0?` · ${iceLabel(g.cooling)}`:""}
          {exploreSettings.showPrice&&priceOf(p)!==null?` · $${priceOf(p)!.toFixed(2)}`:""}
          {exploreSettings.showStock?` · ${stockOf(p)}`:""}</span>
        <span className="ex-chevron">Details <ChevronRight size={15}/></span>
      </div>
      {(g.sweetness>=0||g.cooling>=0)&&<MiniBars sweet={Math.max(g.sweetness,0)} cool={Math.max(g.cooling,0)}/>}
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
          <Pill variant="icon" aria-label="Admin settings"
            onClick={()=>openAdmin("attract")}><LockKeyhole size={16}/></Pill>
        </header>
        {screen==="attract"&&<section className="m1-attract m1-screen-enter">
          <h1>{brandConfig.tagline}</h1>
          <AttractCarousel settings={attractSettings}/>
          <Pill variant="frosted" size="lg" onClick={()=>setScreen("age")}>21+ · Tap to Explore <ArrowRight size={19}/></Pill>
          <p className="m1-fine">For adults 21 and older only. Please have valid ID ready.</p>
        </section>}
        {screen==="age"&&<section className="m1-attract"><div className="m1-agecard">
          <p className="m1-eyebrow">Before we begin</p><div className="m1-age">21<span>+</span></div>
          <h2>Are you 21 <span>or older?</span></h2>
          <p>By continuing you confirm you meet the legal age to view age-restricted products here.</p>
          <Pill variant="frosted" size="lg" className="m1-age-yes" onClick={()=>setScreen("explore")}>Yes, I’m 21 or older <ArrowRight size={19}/></Pill>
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
              onClose={()=>setScreen(adminReturn)} onLockSession={reset} pinDisabled={ADMIN_PIN_DISABLED}/>}
      </div>}

      {screen==="explore"&&<div className="ex-wrap m1-screen-enter">
        <header className="ex-header">
          <span className="m1-wordmark"><span className="m1-mark">p</span>{brandConfig.name}</span>
          <Pill variant="icon" aria-label="Admin settings"
            onClick={()=>openAdmin("explore")}><LockKeyhole size={16}/></Pill>
        </header>

        {/* One search bar DOM node: glides from hero to header so the
            iPad keyboard/focus survives the move. */}
        <div className={mode==="idle"?"ex-searchbar idle":"ex-searchbar results"}
          role="search">
          <Search size={19} className="ex-searchglass" aria-hidden="true"/>
          <input ref={searchRef} value={query} enterKeyHint="search"
            placeholder="Search flavors, brands, strengths…"
            aria-label="Search flavors, brands, strengths"
            onFocus={()=>setMode("results")}
            onChange={e=>{setQuery(e.target.value);setMode("results");}}/>
          {mode==="results"&&overflow&&
            <span className="ex-countpill" aria-label={`Showing ${overflow} flavors`}>{overflow}</span>}
          {mode==="results"&&<>
            <button type="button" className="ex-iconbtn"
              aria-label="Clear search and filters, back to Explore"
              onClick={exitSearch}><X size={18}/></button>
            <button type="button"
              className={filtersOpen?"ex-iconbtn ex-filterbtn open":"ex-iconbtn ex-filterbtn"}
              aria-label={activeCount>0?`Filters, ${activeCount} active`:"Filters"}
              aria-expanded={filtersOpen}
              onClick={()=>setFiltersOpen(!filtersOpen)}>
              <SlidersHorizontal size={18}/>
              {activeCount>0&&<span className="ex-activedot" aria-hidden="true"/>}
            </button>
          </>}
        </div>

        {mode==="results"&&filtersOpen&&counts&&
          <div className="ex-popover" role="dialog" aria-label="Refine results">
            <p className="m1-pophead">Strength</p>
            <div className="m1-pillrow">{STRENGTH_FILTERS.map(s=>
              <Pill key={s} variant="outline" size="sm" disabled={counts.strength[s]===0&&filters.strength!==s} active={filters.strength===s}
                onClick={()=>setFilters(f=>({...f,strength:f.strength===s?null:s}))}>
                {s} <span className="ex-pillcount">{counts.strength[s]}</span></Pill>)}</div>
            <p className="m1-pophead">Brand</p>
            <div className="m1-pillrow">{Object.keys(counts.brand).map(b=>
              <Pill key={b} variant="outline" size="sm" active={filters.brand===b}
                onClick={()=>setFilters(f=>({...f,brand:f.brand===b?null:b}))}>
                {b} <span className="ex-pillcount">{counts.brand[b]}</span></Pill>)}</div>
            <p className="m1-pophead">Mood</p>
            <div className="m1-pillrow">{MOODS.map(m=>
              <Pill key={m.id} variant="outline" size="sm" disabled={counts.mood[m.id]===0&&filters.mood!==m.id} active={filters.mood===m.id}
                onClick={()=>setFilters(f=>({...f,mood:f.mood===m.id?null:m.id}))}>
                {m.label} <span className="ex-pillcount">{counts.mood[m.id]}</span></Pill>)}</div>
            <div className="ex-popfoot">
              {activeCount>0&&<Pill variant="ghost" size="sm"
                onClick={()=>setFilters(f=>({...EMPTY_FILTERS,brand:f.brand,series:f.series}))}>Clear all</Pill>}
              <Pill variant="dark" size="sm" active onClick={()=>setFiltersOpen(false)}>Done</Pill>
            </div>
          </div>}

        {mode==="idle"&&<>
          <section className="ex-hero">
            {seriesBrand?<h1>{seriesBrand} — pick a <span>series</span></h1>:cardTab==="mood"?<h1>What flavor are you <span>in the mood for?</span></h1>:<h1>Pick a <span>brand</span></h1>}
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
                return <button key={m.id} type="button" className="ex-bigcard"
                  style={{background:MOOD_TINT[m.id],animationDelay:`${i*60}ms`}}
                  onClick={()=>{setFilters({...EMPTY_FILTERS,mood:m.id});setMode("results");}}>
                  <span className="ex-bigicon"><Icon size={30} strokeWidth={1.7}/></span>
                  <span className="ex-biglabel">{m.label}</span>
                  <span className="ex-bigsub">{m.sub} · {groups.filter(g=>g.variants.some(v=>matchesMood(v,m.id))).length} flavors</span>
                </button>;})}
              {cardTab==="brand"&&!seriesBrand&&BRAND_CARDS.filter(b=>groups.some(g=>g.brand===b)).map((b,i)=>
                <button key={b} type="button" className="ex-bigcard ex-brandcard"
                  style={{animationDelay:`${i*60}ms`}}
                  onClick={()=>setSeriesBrand(b)}>
                  <span className="ex-bigicon ex-brandinitial">{b.charAt(0)}</span>
                  <span className="ex-biglabel">{b}</span>
                  <span className="ex-bigsub">
                    {groups.filter(g=>g.brand===b).length} flavors</span>
                </button>)}
              {cardTab==="brand"&&seriesBrand&&[...new Set(groups.filter(g=>g.brand===seriesBrand).map(g=>g.series))].sort().map((sn,i)=>{
                const sg=groups.filter(g=>g.brand===seriesBrand&&g.series===sn);
                const img=sg.find(g=>g.imageUrl)?.imageUrl;
                return <button key={sn} type="button" className="ex-bigcard ex-brandcard"
                  style={{animationDelay:`${i*60}ms`}}
                  onClick={()=>{setFilters({...EMPTY_FILTERS,brand:seriesBrand,series:sn});setMode("results");}}>
                  {img?<img className="ex-seriesimg" src={img} alt=""/>:
                    <span className="ex-bigicon ex-brandinitial">{sn.charAt(0)}</span>}
                  <span className="ex-biglabel">{sn}</span>
                  <span className="ex-bigsub">{sg.length} flavors</span>
                </button>;})}
              {cardTab==="brand"&&seriesBrand&&
                <button type="button" className="ex-bigcard ex-brandcard"
                  onClick={()=>{setFilters({...EMPTY_FILTERS,brand:seriesBrand});setMode("results");}}>
                  <span className="ex-bigicon ex-brandinitial">All</span>
                  <span className="ex-biglabel">All {seriesBrand}</span>
                  <span className="ex-bigsub">{groups.filter(g=>g.brand===seriesBrand).length} flavors</span>
                </button>}
            </div>
            {seriesBrand&&<Pill variant="ghost" size="sm" onClick={()=>setSeriesBrand(null)}>← All brands</Pill>}
          </section>
        </>}

        {mode==="results"&&<section
          className={`ex-results ex-rows-${exploreSettings.rows}`}
          aria-label="Flavor results" onPointerDown={blurOnEmptyTap}>
          {filters.series&&filters.brand&&<div className="ex-backrow">
            <Pill variant="ghost" size="sm" onClick={()=>{setSeriesBrand(filters.brand);setCardTab("brand");setFilters(EMPTY_FILTERS);setQuery("");setMode("idle");}}>
              <ArrowLeft size={15}/> {filters.brand} series</Pill></div>}
          {(filters.mood||filters.brand||filters.series||filters.strength)&&<p className="ex-context" role="status">
            {filters.series?`${filters.brand} · ${filters.series} · `:filters.brand?`${filters.brand} · `:filters.mood?`${MOODS.find(m=>m.id===filters.mood)?.label} · `:""}
            {filters.strength?`${filters.strength} · `:""}
            {query?`searching within this selection`:`${hits.length} flavors`}</p>}
          {visibleHits.length>0
            ? <div className="ex-grid" onPointerDown={blurOnEmptyTap}
                style={{gridTemplateColumns:`repeat(${columnsForRows(exploreSettings.rows)},1fr)`,
                        gridTemplateRows:`repeat(${exploreSettings.rows},1fr)`}}>
                {visibleHits.map(renderTile)}
              </div>
            : dbState==="loading"
              ? <div className="m1-empty ex-empty"><h2>Loading flavors…</h2></div>
              : <div className="m1-empty ex-empty"><h2>Nothing matches</h2>
                <p>Try another word, or clear the filters.</p>
                <Pill variant="outline" size="md" onClick={exitSearch}>Show everything</Pill>
              </div>}
          {hits.length>capacity&&<div className="ex-pager">
            <Pill variant="outline" size="sm" disabled={safePage===0}
              onClick={()=>setPage(safePage-1)}><ArrowLeft size={15}/> Prev</Pill>
            <span role="status">Page {safePage+1} of {pageCount} · {hits.length} flavors</span>
            <Pill variant="outline" size="sm" disabled={safePage>=pageCount-1}
              onClick={()=>setPage(safePage+1)}>Next <ArrowRight size={15}/></Pill>
          </div>}
        </section>}

        <footer className={dockVisible?"m1-dock show":"m1-dock"} aria-hidden={!dockVisible}>
          <Pill variant="outline" size="md" disabled={compare.length<2}
            onClick={()=>setShowCompare(true)}>
            <Scale size={17}/> {compare.length===1?"Compare — add 1 more":`Compare (${compare.length})`}</Pill>
          <Pill variant="dark" size="md" active disabled={counter.length===0}
            onClick={()=>setShowCounter(true)}>
            <ShoppingBag size={17}/> Selected for Counter ({counter.length})</Pill>
        </footer>
      </div>}

      {detail&&<div className="m1-overlay" onClick={()=>setDetail(null)}><div className="m1-detail" onClick={e=>e.stopPropagation()}>
        <div className="m1-detailart"><DeviceArt p={detail} large/></div>
        <div className="m1-detailbody">
          <button type="button" className="detail-close" aria-label="Close product"
            onClick={()=>setDetail(null)}><X size={20}/></button>
          <p className="m1-brandline">{detail.brand} · {detail.series}</p>
          <h2>{detail.flavor_name}</h2>
          <p className="m1-note">{detail.secondary_note}
            {detail.max_puffs?` · up to ${detail.max_puffs.toLocaleString()} puffs`:""}
            {` · ${strengthLabel(detail)}`}</p>
          {detailGroup&&detailGroup.variants.length>1&&
            <div className="ex-chips ex-detailchips" role="group" aria-label="Strength">
              {detailGroup.variants.map(v=><button key={v.id} type="button"
                className={v.id===detail.id?"ex-chip on":"ex-chip"}
                aria-pressed={v.id===detail.id}
                onClick={()=>{setDetail(v);
                  setSelectedVariant(prev=>({...prev,[detailGroup.key]:v.id}));}}>
                {variantLabel(v)}</button>)}
            </div>}
          <div className="detail-specs">
            <span><b>{variantLabel(detail)}</b><small>Strength</small></span>
            <span><b>{detail.max_puffs?detail.max_puffs.toLocaleString():"—"}</b><small>Puffs</small></span>
            <span><b>{detail.format==="pod_kit"?"Kit":detail.format==="pod_refill"?"Pod":"Disposable"}</b><small>Format</small></span>
            <span><b>{detail.flavor_family}</b><small>Family</small></span>
          </div>
          {detail.sweetness_level>=0&&<Meter label="Sweetness" value={detail.sweetness_level}/>}
          {detail.cooling_level>=0&&<Meter label="Coolness" value={detail.cooling_level}/>}
          {(detail.sweetness_level>=0||detail.cooling_level>=0)&&
            <p className="m1-note ex-draftnote">Scores published by {detail.brand}.</p>}

          {exploreSettings.showPrice&&<p className="m1-note">{priceOf(detail)!==null?`$${priceOf(detail)!.toFixed(2)}`:"Price: ask staff"}</p>}
          {exploreSettings.showStock&&<p className="m1-note">{stockOf(detail)}</p>}
          {(displayConfig.showShelfSlot&&detail.shelf_slot)&&<p className="m1-note">Shelf {detail.shelf_slot}</p>}
          <Pill variant="accent" size="lg" className="m1-selectbtn" active={counter.includes(detail.id)}
            onClick={()=>toggle(counter,setCounter,detail.id)}>
            {counter.includes(detail.id)?"Selected for counter ✓":"Select for Counter"}</Pill>
          <div className="detail-actions">
            <Pill variant="outline" size="md" active={compare.includes(detail.id)}
              onClick={()=>toggle(compare,setCompare,detail.id,4)}>
              <Scale size={16}/> {compare.includes(detail.id)?"In compare ✓":"Add to compare"}</Pill>
            <Pill variant="ghost" size="sm" onClick={()=>setDetail(null)}>
              <ArrowLeft size={15}/> Back to browsing</Pill>
          </div>
        </div>
      </div></div>}

      {showCompare&&<div className="m1-overlay" onClick={()=>setShowCompare(false)}>
        <div className="sheet" onClick={e=>e.stopPropagation()}>
          <div className="sheet-head"><h2>Compare</h2>
            <button type="button" className="detail-close" aria-label="Close compare"
              onClick={()=>setShowCompare(false)}><X size={20}/></button></div>
          <div className="compare-grid" style={{gridTemplateColumns:`repeat(${Math.max(compare.length,1)},1fr)`}}>
            {compare.map(id=>{const p=dbCatalog?.concat(catalog).find(x=>x.id===id); if(!p)return null;
              return <article key={id} className="compare-col">
                <DeviceArt p={p}/>
                <p className="m1-brandline">{p.brand} · {p.series}</p>
                <h3>{p.flavor_name}</h3>
                <dl>
                  <div><dt>Strength</dt><dd>{variantLabel(p)}</dd></div>
                  <div><dt>Puffs</dt><dd>{p.max_puffs?p.max_puffs.toLocaleString():"—"}</dd></div>
                  <div><dt>Family</dt><dd>{p.flavor_family}</dd></div>
                  {p.sweetness_level>=0&&<div><dt>Sweet</dt><dd>{p.sweetness_level}/3</dd></div>}
                  {p.cooling_level>=0&&<div><dt>Ice</dt><dd>{p.cooling_level}/3 · {iceLabel(p.cooling_level)}</dd></div>}
                  {exploreSettings.showPrice&&<div><dt>Price</dt><dd>{priceOf(p)!==null?`$${priceOf(p)!.toFixed(2)}`:"—"}</dd></div>}
                  {exploreSettings.showStock&&<div><dt>Stock</dt><dd>{stockOf(p)}</dd></div>}
                </dl>
                <p className="compare-note">{p.secondary_note}</p>
                <Pill variant="accent" size="md" active={counter.includes(p.id)}
                  onClick={()=>toggle(counter,setCounter,p.id)}>
                  {counter.includes(p.id)?"Selected ✓":"Select for Counter"}</Pill>
                <Pill variant="ghost" size="sm" onClick={()=>toggle(compare,setCompare,p.id,4)}>Remove</Pill>
              </article>;})}
          </div>
        </div></div>}
      {showCounter&&<div className="m1-overlay" onClick={()=>setShowCounter(false)}>
        <div className="sheet counter-sheet" onClick={e=>e.stopPropagation()}>
          <div className="sheet-head"><h2>Show this at the counter</h2>
            <button type="button" className="detail-close" aria-label="Close counter list"
              onClick={()=>setShowCounter(false)}><X size={20}/></button></div>
          <p className="m1-note">Staff will grab these for you. Keep this screen up.</p>
          <ol className="counter-list">
            {counter.map(id=>{const p=dbCatalog?.concat(catalog).find(x=>x.id===id); if(!p)return null;
              return <li key={id}><DeviceArt p={p}/>
                <span><b>{p.flavor_name}</b><small>{p.brand} · {p.series} · {variantLabel(p)}
                {exploreSettings.showPrice&&priceOf(p)!==null?` · $${priceOf(p)!.toFixed(2)}`:""}
                {exploreSettings.showStock?` · ${stockOf(p)}`:""}</small></span>
                <button type="button" className="counter-remove" aria-label={`Remove ${p.flavor_name}`}
                  onClick={()=>toggle(counter,setCounter,p.id)}><X size={18}/></button></li>;})}
          </ol>
          {exploreSettings.showPrice&&(()=>{const items=counter.map(id=>dbCatalog?.concat(catalog).find(x=>x.id===id)).filter(Boolean) as Sku[];
            const known=items.map(priceOf).filter((v):v is number=>v!==null);
            return <p className="m1-note counter-total">Total{known.length<items.length?` (known prices, ${items.length-known.length} ask staff)`:""}: <b>${known.reduce((a,b)=>a+b,0).toFixed(2)}</b></p>;})()}
          <div className="detail-actions">
            <Pill variant="outline" size="md" onClick={()=>{setCounter([]);setShowCounter(false);}}>Clear list</Pill>
            <Pill variant="dark" size="md" active onClick={()=>setShowCounter(false)}>Keep browsing</Pill>
          </div>
        </div></div>}
      {notice&&<div className="m1-toast" role="status"><span>{notice}</span>
        <button aria-label="Dismiss" onClick={()=>setNotice(null)}><X size={16}/></button></div>}
    </main>
  </>;
}
