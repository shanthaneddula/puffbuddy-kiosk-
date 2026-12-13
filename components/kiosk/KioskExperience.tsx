"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, LockKeyhole, Plus, RotateCcw, RotateCw, Scale, Search, ShoppingBag, SlidersHorizontal, X } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { displayConfig } from "@/config/display";
import { catalog, type Sku } from "@/data/catalog";
import { Pill, PillLabel } from "@/components/kiosk/Pill";

type Screen = "attract" | "age" | "deck";
const BRANDS = ["All","Geek Bar","Lost Mary","Foger","Fifty Bar","Hookah"] as const;
const STRENGTHS = ["5%","2%","0%","Nixodine"] as const;
const FLAVORS = ["Fruity","Mint & Ice","Sweet/Candy","Dessert","Sour"] as const;
/* Verified manufacturer photos (Geek Bar Pulse batch 1 manifest, inventory repo).
   Other SKUs use a clean device illustration until their photos land. */
/* Multi-brand attract showcase. Geek Bar: verified manufacturer photo
   (Pulse batch-1 manifest). Lost Mary/Foger/Fifty Bar/Hookah: no verified
   per-flavour manufacturer photo route yet, so labelled device
   illustrations (never retailer hotlinks) until photos land. */
type ShowcaseItem = { brand: string; src?: string; tint: string; wide?: boolean };
const SHOWCASE: ShowcaseItem[] = [
  { brand: "Geek Bar", tint: "#4a9cf7",
    src: "https://oss.geekbar.com/products/meloso-ultra/3/Blue%20Razz%20Ice.png" },
  { brand: "Lost Mary", tint: "#ff7eb0" },
  { brand: "Foger", tint: "#2ec4a6" },
  { brand: "Fifty Bar", tint: "#e09a6c" },
  { brand: "Hookah DTL", tint: "#8b7cf0", wide: true },
];
function ShowcaseArt({ item }: { item: ShowcaseItem }) {
  if (item.src) return <img src={item.src} alt="" className="m1-float" />;
  const w = item.wide ? 150 : 120;
  return <svg className="m1-float" viewBox={`0 0 ${w} 220`} role="img" aria-label={item.brand}>
    <rect x={w/2-26} y="8" width="52" height="204" rx="24" fill={item.tint}/>
    <rect x={w/2-13} y="30" width="26" height="52" rx="8" fill="rgba(255,255,255,.55)"/>
    <text x={w/2} y="196" textAnchor="middle" fontSize="10" fontWeight="700"
      fill="rgba(255,255,255,.92)" style={{letterSpacing:1.2}}>
      {item.brand.toUpperCase().replace(" DTL","")}</text>
  </svg>;
}
const TINT: Record<string,string> = {
  "Fruit":"#ff7eb0","Candy/Sour":"#7ed957","Mint/Menthol":"#2ec4a6",
  "Slush/Beverage":"#4a9cf7","Dessert/Cereal/Cream":"#e09a6c","Tobacco":"#b08d57",
  "Shisha/Herbal":"#8b7cf0","Clear":"#c7c7cc",
};
const isHookah = (p:Sku)=>p.draw_style!=="MTL";
function matchBrand(p:Sku,b:string){
  if(b==="All")return true; if(b==="Hookah")return isHookah(p); return p.brand===b;
}
function matchStrength(p:Sku,s:string){
  if(s==="Nixodine")return p.formula==="nixodine";
  return p.nicotine_pct===parseFloat(s);
}
function matchFlavor(p:Sku,v:string){
  if(v==="Fruity")return p.flavor_family==="Fruit";
  if(v==="Mint & Ice")return p.flavor_family==="Mint/Menthol"||p.cooling_level>=2;
  if(v==="Sweet/Candy")return p.sweetness_level>=2;
  if(v==="Dessert")return p.flavor_family==="Dessert/Cereal/Cream";
  if(v==="Sour")return p.sourness_level>=2; return true;
}
function Meter({label,value}:{label:string;value:number}){
  return <div className="m1-meter"><span>{label}</span>
    <span className="m1-bar" role="img" aria-label={`${label} ${value} of 3`}>
      {[0,1,2].map(i=><i key={i} className={i<value?"on":""}/>)}</span>
    <span className="m1-meterval">{value}/3</span></div>;
}
function DeviceArt({p,large}:{p:Sku;large?:boolean}){
  if(p.image_url) return <img className="m1-photo" src={p.image_url}
    alt={`${p.brand} ${p.series} ${p.flavor_name}`} loading="lazy"/>;
  const c=TINT[p.flavor_family]??"#c7c7cc";
  return <svg className={large?"m1-device large":"m1-device"} viewBox="0 0 120 220" role="img"
    aria-label={`${p.brand} ${p.series} ${p.flavor_name}`}>
    <rect x="34" y="8" width="52" height="204" rx="24" fill={c}/>
    <rect x="34" y="8" width="52" height="204" rx="24" fill="url(#sheen)"/>
    <defs><linearGradient id="sheen" x1="0" x2="1">
      <stop offset="0" stopColor="#fff" stopOpacity=".45"/>
      <stop offset=".45" stopColor="#fff" stopOpacity="0"/>
      <stop offset="1" stopColor="#000" stopOpacity=".14"/></linearGradient></defs>
    <rect x="47" y="30" width="26" height="52" rx="8" fill="rgba(255,255,255,.55)"/>
    <text x="60" y="196" textAnchor="middle" fontSize="10" fontWeight="700"
      fill="rgba(255,255,255,.92)" style={{letterSpacing:1.2}}>{p.brand.toUpperCase()}</text>
  </svg>;
}

export function KioskExperience(){
  const [screen,setScreen]=useState<Screen>("attract");
  const [brand,setBrand]=useState<string>("All");
  const [strength,setStrength]=useState<string|null>(null);
  const [flavor,setFlavor]=useState<string|null>(null);
  const [filtersOpen,setFiltersOpen]=useState(false);
  const [query,setQuery]=useState(""); const [searchOpen,setSearchOpen]=useState(false);
  const [page,setPage]=useState(0);
  const [compare,setCompare]=useState<string[]>([]);
  const [counter,setCounter]=useState<string[]>([]);
  const [notice,setNotice]=useState<string|null>(null);
  const [detail,setDetail]=useState<Sku|null>(null);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const touchX=useRef<number|null>(null);

  const reset=useCallback(()=>{setScreen("attract");setBrand("All");setStrength(null);setFlavor(null);
    setFiltersOpen(false);setQuery("");setSearchOpen(false);setPage(0);
    setCompare([]);setCounter([]);setNotice(null);setDetail(null);},[]);
  useEffect(()=>{
    if(screen==="attract")return;
    const arm=()=>{if(timer.current)clearTimeout(timer.current);
      timer.current=setTimeout(reset,brandConfig.idleResetMs);};
    const ev:(keyof WindowEventMap)[]=["pointerdown","keydown","touchstart"];
    ev.forEach(e=>window.addEventListener(e,arm,{passive:true})); arm();
    return ()=>{ev.forEach(e=>window.removeEventListener(e,arm)); if(timer.current)clearTimeout(timer.current);};
  },[screen,reset]);

  const activeFilters=(strength?1:0)+(flavor?1:0);
  const items=useMemo(()=>catalog.filter(p=>p.is_active&&matchBrand(p,brand)
    &&(!strength||matchStrength(p,strength))&&(!flavor||matchFlavor(p,flavor))
    &&(!query||`${p.brand} ${p.series} ${p.flavor_name}`.toLowerCase().includes(query.toLowerCase()))),
    [brand,strength,flavor,query]);
  const pages=Math.max(1,Math.ceil(items.length/3));
  const safePage=Math.min(page,pages-1);
  const visible=items.slice(safePage*3,safePage*3+3);
  const toggle=(list:string[],set:(v:string[])=>void,id:string,max=99)=>{
    if(list.includes(id))set(list.filter(x=>x!==id));
    else if(list.length>=max)setNotice(`Compare holds up to ${max}. Remove one first.`);
    else set([...list,id]);
  };
  const dockVisible=compare.length>0||counter.length>0;

  return <>
    <section className="orientation-guard" role="status"><div className="orientation-card">
      <div className="orientation-icon"><RotateCw size={30} strokeWidth={1.6}/></div>
      <p className="orientation-eyebrow">{brandConfig.name.toUpperCase()} KIOSK</p>
      <h1>Turn your iPad sideways</h1><p>Designed for landscape. Rotate to continue.</p>
    </div></section>

    <main className="m1-shell" aria-label={`${brandConfig.name} in-store kiosk`}>
      {screen!=="deck"&&<>
        <header className="m1-top">
          <span className="m1-wordmark"><span className="m1-mark">p</span>{brandConfig.name}</span>
          <Pill variant="icon" aria-label="Admin"
            onClick={()=>setNotice("Admin arrives in Milestone 4.")}><LockKeyhole size={16}/></Pill>
        </header>
        {screen==="attract"&&<section className="m1-attract">
          <h1>{brandConfig.tagline}</h1>
          <div className="m1-showcase">
            {SHOWCASE.map((item,i)=><figure key={item.brand}
              style={{"--float-delay":`${i*0.7}s`} as CSSProperties}>
              <ShowcaseArt item={item}/><figcaption>{item.brand}</figcaption>
            </figure>)}
          </div>
          <Pill variant="frosted" size="lg" onClick={()=>setScreen("age")}>21+ · Tap to Explore <ArrowRight size={19}/></Pill>
          <p className="m1-fine">For adults 21 and older only. Please have valid ID ready.</p>
        </section>}
        {screen==="age"&&<section className="m1-attract"><div className="m1-agecard">
          <p className="m1-eyebrow">Before we begin</p><div className="m1-age">21<span>+</span></div>
          <h2>Are you 21 or older?</h2>
          <p>By continuing you confirm you meet the legal age to view age-restricted products here.</p>
          <Pill variant="accent" size="lg" onClick={()=>setScreen("deck")}>Yes, I’m 21 or older <ArrowRight size={19}/></Pill>
          <Pill variant="ghost" size="sm" onClick={reset}>No, take me back</Pill>
        </div></section>}
      </>}

      {screen==="deck"&&<>
        <nav className="m1-topbar" aria-label="Catalog">
          <div className="m1-brandtabs">
            {BRANDS.map(b=><Pill key={b} variant="dark" size="sm" active={brand===b}
              onClick={()=>{setBrand(b);setPage(0);}}>{b}</Pill>)}
          </div>
          <div className="m1-tools">
            <Pill variant="outline" size="sm" aria-expanded={filtersOpen} active={filtersOpen}
              onClick={()=>setFiltersOpen(!filtersOpen)}>
              <SlidersHorizontal size={16}/> Filters
              {activeFilters>0&&<span className="m1-filterbadge">{activeFilters}</span>}</Pill>
            <Pill variant="icon" className="pill-outline" aria-label="Search" active={searchOpen}
              onClick={()=>setSearchOpen(!searchOpen)}><Search size={17}/></Pill>
            <Pill variant="outline" size="sm" onClick={reset}><RotateCcw size={15}/> Reset</Pill>
            <Pill variant="icon" aria-label="Admin"
              onClick={()=>setNotice("Admin arrives in Milestone 4.")}><LockKeyhole size={16}/></Pill>
          </div>
          {filtersOpen&&<div className="m1-popover" role="dialog" aria-label="Filters">
            <p className="m1-pophead">Strength</p>
            <div className="m1-pillrow">{STRENGTHS.map(v=>
              <Pill key={v} variant="outline" size="sm" active={strength===v}
                onClick={()=>{setStrength(strength===v?null:v);setPage(0);}}>{v}</Pill>)}</div>
            <p className="m1-pophead">Flavor type</p>
            <div className="m1-pillrow">{FLAVORS.map(v=>
              <Pill key={v} variant="outline" size="sm" active={flavor===v}
                onClick={()=>{setFlavor(flavor===v?null:v);setPage(0);}}>{v}</Pill>)}</div>
            {activeFilters>0&&<Pill variant="ghost" size="sm"
              onClick={()=>{setStrength(null);setFlavor(null);setPage(0);}}>Clear filters</Pill>}
          </div>}
        </nav>
        {searchOpen&&<div className="m1-searchrow">
          <Search size={18}/><input autoFocus value={query} placeholder="Search brand, series or flavor…"
            onChange={e=>{setQuery(e.target.value);setPage(0);}} aria-label="Search products"/>
          {query&&<Pill variant="icon" aria-label="Clear search" onClick={()=>setQuery("")}><X size={16}/></Pill>}
        </div>}

        <section className="m1-deck" aria-label="Products"
          onTouchStart={e=>{touchX.current=e.touches[0].clientX;}}
          onTouchEnd={e=>{if(touchX.current===null)return;const d=e.changedTouches[0].clientX-touchX.current;
            if(d<-50&&safePage<pages-1)setPage(safePage+1); if(d>50&&safePage>0)setPage(safePage-1); touchX.current=null;}}>
          <Pill variant="icon" className="pill-outline m1-arrow" aria-label="Previous" disabled={safePage===0}
            onClick={()=>setPage(safePage-1)}><ChevronLeft size={26}/></Pill>
          <div className="m1-cards">
            {visible.map(p=><article key={p.id} className="m1-card" onClick={()=>setDetail(p)}>
              <Pill variant="dark" size="sm" className="m1-compare" active={compare.includes(p.id)}
                aria-label={compare.includes(p.id)?"Remove from compare":"Add to compare"}
                onClick={e=>{e.stopPropagation();toggle(compare,setCompare,p.id,4);}}>
                {compare.includes(p.id)?<Check size={15}/>:<Plus size={15}/>} Compare</Pill>
              <div className="m1-visual"><DeviceArt p={p}/></div>
              <p className="m1-brandline">{p.brand} · {p.series}</p>
              <h2>{p.flavor_name}</h2>
              <p className="m1-note">{p.max_puffs?`Up to ${p.max_puffs.toLocaleString()} puffs`:""}
                {p.formula==="nixodine"?" · Nixodine":` · ${p.nicotine_pct}%`}</p>
              <Meter label="Sweetness" value={p.sweetness_level}/>
              <Meter label="Coolness" value={p.cooling_level}/>
              {(displayConfig.showPrice&&p.price!==null)&&<p className="m1-note">${p.price.toFixed(2)}</p>}
              {displayConfig.showStock&&<p className="m1-note">{p.in_stock?"In stock":"Out of stock"}</p>}
              {(displayConfig.showShelfSlot&&p.shelf_slot)&&<p className="m1-note">Shelf {p.shelf_slot}</p>}
              <PillLabel variant="ghost" size="sm" className="m1-details">View details <ChevronRight size={15}/></PillLabel>
            </article>)}
            {visible.length===0&&<div className="m1-empty"><h2>Nothing matches</h2>
              <p>Try another brand or clear the filters.</p>
              <Pill variant="outline" size="md" onClick={()=>{setBrand("All");setStrength(null);setFlavor(null);setQuery("");setPage(0);}}>Show everything</Pill></div>}
          </div>
          <Pill variant="icon" className="pill-outline m1-arrow" aria-label="Next" disabled={safePage>=pages-1}
            onClick={()=>setPage(safePage+1)}><ChevronRight size={26}/></Pill>
        </section>

        <div className="m1-pager">
          <span className="m1-dotsnav">{Array.from({length:pages}).map((_,i)=>
            <button key={i} aria-label={`Page ${i+1}`} className={i===safePage?"on":""} onClick={()=>setPage(i)}/>)}</span>
          <span className="m1-count">{items.length} flavors</span>
        </div>
        <footer className={dockVisible?"m1-dock show":"m1-dock"} aria-hidden={!dockVisible}>
          <Pill variant="outline" size="md" disabled={compare.length<2}
            onClick={()=>setNotice("Comparison matrix arrives in Milestone 3.")}>
            <Scale size={17}/> Compare ({compare.length})</Pill>
          <Pill variant="dark" size="md" active disabled={counter.length===0}
            onClick={()=>setNotice("Counter handoff (QR) arrives in Milestone 3. Show this screen to staff meanwhile.")}>
            <ShoppingBag size={17}/> Selected for Counter ({counter.length})</Pill>
        </footer>
      </>}

      {detail&&<div className="m1-overlay"><div className="m1-detail">
        <div className="m1-detailart"><DeviceArt p={detail} large/></div>
        <div className="m1-detailbody">
          <p className="m1-brandline">{detail.brand} · {detail.series}</p>
          <h2>{detail.flavor_name}</h2>
          <p className="m1-note">{detail.secondary_note}
            {detail.max_puffs?` · up to ${detail.max_puffs.toLocaleString()} puffs`:""}</p>
          <Meter label="Sweetness" value={detail.sweetness_level}/>
          <Meter label="Coolness" value={detail.cooling_level}/>
          <p className="m1-note">Full detail view arrives in Milestone 2.</p>
          <Pill variant="accent" size="lg" className="m1-selectbtn" active={counter.includes(detail.id)}
            onClick={()=>toggle(counter,setCounter,detail.id)}>
            {counter.includes(detail.id)?"Selected for counter ✓":"Select for Counter"}</Pill>
          <Pill variant="ghost" size="sm" onClick={()=>setDetail(null)}>
            <ArrowLeft size={15}/> Back to browsing</Pill>
        </div>
      </div></div>}

      {notice&&<div className="m1-toast" role="status"><span>{notice}</span>
        <button aria-label="Dismiss" onClick={()=>setNotice(null)}><X size={16}/></button></div>}
    </main>
  </>;
}
