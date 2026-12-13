"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, LockKeyhole, Plus, RotateCcw, RotateCw, Scale, Search, ShoppingBag, Sparkles, X } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { displayConfig } from "@/config/display";
import { catalog, type Sku } from "@/data/catalog";

type Screen = "attract" | "age" | "deck";
const CHAPTERS = ["All","Geek Bar","Lost Mary","Foger","Fifty Bar","0%","2%","Nixodine","Hookah DTL"] as const;
const STRENGTHS = ["All","5%","2%","0%","Nixodine","Hookah DTL"] as const;
const VIBES = ["All","Fruity","Mint & Ice","Sweet/Candy","Dessert/Bakery","Sour"] as const;
const GRAD: Record<string,string> = {
  "Fruit":"linear-gradient(150deg,#ffd9e8,#ff9ec4 55%,#c86dd7)",
  "Candy/Sour":"linear-gradient(150deg,#e6ffb3,#8fe388 55%,#2fbf9b)",
  "Mint/Menthol":"linear-gradient(150deg,#d6fff2,#7fe7c4 55%,#1d9e8f)",
  "Slush/Beverage":"linear-gradient(150deg,#d3f0ff,#7cc7ff 55%,#4a6cf7)",
  "Dessert/Cereal/Cream":"linear-gradient(150deg,#ffe9d2,#f4b183 55%,#b5654d)",
  "Tobacco":"linear-gradient(150deg,#e8dcc8,#c2a878 55%,#7a5c3e)",
  "Shisha/Herbal":"linear-gradient(150deg,#e3dcff,#a78bfa 55%,#5b4bc4)",
  "Clear":"linear-gradient(150deg,#ffffff,#e8e8ec 55%,#b9bcc4)",
};
const isHookah = (p:Sku)=>p.draw_style!=="MTL";
function matchChapter(p:Sku,c:string){
  if(c==="All")return true; if(c==="0%")return p.nicotine_pct===0;
  if(c==="2%")return p.nicotine_pct===2; if(c==="Nixodine")return p.formula==="nixodine";
  if(c==="Hookah DTL")return isHookah(p); return p.brand===c;
}
function matchVibe(p:Sku,v:string){
  if(v==="All")return true;
  if(v==="Fruity")return p.flavor_family==="Fruit";
  if(v==="Mint & Ice")return p.flavor_family==="Mint/Menthol"||p.cooling_level>=2;
  if(v==="Sweet/Candy")return p.sweetness_level>=2;
  if(v==="Dessert/Bakery")return p.flavor_family==="Dessert/Cereal/Cream";
  if(v==="Sour")return p.sourness_level>=2; return true;
}
function Meter({label,value}:{label:string;value:number}){
  return <div className="m1-meter"><span>{label}</span><span className="m1-dots" aria-label={`${label} ${value} of 3`}>
    {[0,1,2].map(i=><i key={i} className={i<value?"on":""}/>)}</span></div>;
}

export function KioskExperience(){
  const [screen,setScreen]=useState<Screen>("attract");
  const [chapter,setChapter]=useState<string>("All");
  const [strength,setStrength]=useState<string>("All");
  const [vibe,setVibe]=useState<string>("All");
  const [query,setQuery]=useState(""); const [searchOpen,setSearchOpen]=useState(false);
  const [page,setPage]=useState(0);
  const [compare,setCompare]=useState<string[]>([]);
  const [counter,setCounter]=useState<string[]>([]);
  const [notice,setNotice]=useState<string|null>(null);
  const [requestOpen,setRequestOpen]=useState(false);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const touchX=useRef<number|null>(null);

  const reset=useCallback(()=>{setScreen("attract");setChapter("All");setStrength("All");setVibe("All");
    setQuery("");setSearchOpen(false);setPage(0);setCompare([]);setCounter([]);setNotice(null);setRequestOpen(false);},[]);
  useEffect(()=>{
    if(screen==="attract")return;
    const arm=()=>{if(timer.current)clearTimeout(timer.current);
      timer.current=setTimeout(reset,brandConfig.idleResetMs);};
    const ev:(keyof WindowEventMap)[]=["pointerdown","keydown","touchstart"];
    ev.forEach(e=>window.addEventListener(e,arm,{passive:true})); arm();
    return ()=>{ev.forEach(e=>window.removeEventListener(e,arm)); if(timer.current)clearTimeout(timer.current);};
  },[screen,reset]);

  const items=useMemo(()=>catalog.filter(p=>p.is_active&&matchChapter(p,chapter)
    &&(strength==="All"||matchChapter(p,strength))&&matchVibe(p,vibe)
    &&(!query||`${p.brand} ${p.series} ${p.flavor_name}`.toLowerCase().includes(query.toLowerCase()))),
    [chapter,strength,vibe,query]);
  const pages=Math.max(1,Math.ceil(items.length/3));
  const safePage=Math.min(page,pages-1);
  const visible=items.slice(safePage*3,safePage*3+3);
  const pick=(fn:(v:string)=>void)=>(v:string)=>{fn(v);setPage(0);};
  const toggle=(list:string[],set:(v:string[])=>void,id:string,max=99)=>{
    if(list.includes(id))set(list.filter(x=>x!==id));
    else if(list.length>=max)setNotice(`Compare holds up to ${max}. Remove one first.`);
    else set([...list,id]);
  };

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
          <button className="m1-iconbtn" aria-label="Shopkeeper access (coming soon)"
            onClick={()=>setNotice("Admin arrives in Milestone 4.")}><LockKeyhole size={18}/></button>
        </header>
        {screen==="attract"&&<section className="m1-attract">
          <p className="m1-eyebrow">{brandConfig.eyebrow}</p>
          <h1>{brandConfig.tagline}</h1>
          <p className="m1-sub">Explore the lineup at your own pace.</p>
          <div className="m1-attract-cards" aria-hidden="true">
            {catalog.slice(0,5).map(p=><div key={p.id} className="m1-mini" style={{background:GRAD[p.flavor_family]}}>
              <span>{p.brand}</span><strong>{p.flavor_name}</strong></div>)}
          </div>
          <button className="m1-gate" onClick={()=>setScreen("age")}>21+ · Tap to Explore <ArrowRight size={19}/></button>
          <p className="m1-fine">For adults 21 and older only. Please have valid ID ready.</p>
        </section>}
        {screen==="age"&&<section className="m1-attract"><div className="m1-agecard">
          <p className="m1-eyebrow">Before we begin</p><div className="m1-age">21<span>+</span></div>
          <h2>Are you 21 or older?</h2>
          <p>By continuing you confirm you meet the legal age to view age-restricted products here.</p>
          <button className="m1-gate solid" onClick={()=>setScreen("deck")}>Yes, I’m 21 or older <ArrowRight size={19}/></button>
          <button className="m1-textbtn" onClick={reset}>No, take me back</button>
        </div></section>}
      </>}

      {screen==="deck"&&<>
        <nav className="m1-chapters" aria-label="Chapters">
          {CHAPTERS.map(c=><button key={c} className={chapter===c?"m1-chapter on":"m1-chapter"}
            onClick={()=>pick(setChapter)(c)}>{c}</button>)}
          <span className="m1-chapter-spacer"/>
          <button className="m1-tool" onClick={reset}><RotateCcw size={16}/> Start Over</button>
          <button className="m1-tool" aria-label="Search" onClick={()=>setSearchOpen(!searchOpen)}><Search size={17}/></button>
          <button className="m1-tool" onClick={()=>setRequestOpen(true)}>Request Item</button>
          <button className="m1-iconbtn" aria-label="Shopkeeper access (coming soon)"
            onClick={()=>setNotice("Admin arrives in Milestone 4.")}><LockKeyhole size={17}/></button>
        </nav>
        {searchOpen&&<div className="m1-searchrow">
          <Search size={18}/><input autoFocus value={query} placeholder="Search brand, series or flavor…"
            onChange={e=>{setQuery(e.target.value);setPage(0);}} aria-label="Search products"/>
          {query&&<button className="m1-iconbtn" aria-label="Clear search" onClick={()=>setQuery("")}><X size={17}/></button>}
        </div>}
        <div className="m1-filters">
          <div className="m1-pillrow" aria-label="Strength">{STRENGTHS.map(v=>
            <button key={v} className={strength===v?"m1-pill on":"m1-pill"} onClick={()=>pick(setStrength)(v)}>{v}</button>)}</div>
          <div className="m1-pillrow" aria-label="Flavor vibe">{VIBES.map(v=>
            <button key={v} className={vibe===v?"m1-pill on":"m1-pill"} onClick={()=>pick(setVibe)(v)}>{v}</button>)}</div>
        </div>

        <section className="m1-deck" aria-label="Products"
          onTouchStart={e=>{touchX.current=e.touches[0].clientX;}}
          onTouchEnd={e=>{if(touchX.current===null)return;const d=e.changedTouches[0].clientX-touchX.current;
            if(d<-50&&safePage<pages-1)setPage(safePage+1); if(d>50&&safePage>0)setPage(safePage-1); touchX.current=null;}}>
          <button className="m1-arrow" aria-label="Previous" disabled={safePage===0}
            onClick={()=>setPage(safePage-1)}><ChevronLeft size={26}/></button>
          <div className="m1-cards">
            {visible.map(p=><article key={p.id} className="m1-card">
              <div className="m1-visual" style={{background:GRAD[p.flavor_family]}}>
                <Sparkles size={30} strokeWidth={1.2}/>
                <span className="m1-badge">{p.formula==="nixodine"?"Nixodine":`${p.nicotine_pct}%`}</span>
              </div>
              <p className="m1-brandline">{p.brand} · {p.series}</p>
              <h2>{p.flavor_name}</h2>
              <p className="m1-note">{p.secondary_note}{p.max_puffs?` · up to ${p.max_puffs.toLocaleString()} puffs`:""}</p>
              <Meter label="Sweetness" value={p.sweetness_level}/>
              <Meter label="Coolness" value={p.cooling_level}/>
              {(displayConfig.showPrice&&p.price!==null)&&<p className="m1-note">${p.price.toFixed(2)}</p>}
              {displayConfig.showStock&&<p className="m1-note">{p.in_stock?"In stock":"Out of stock"}</p>}
              {(displayConfig.showShelfSlot&&p.shelf_slot)&&<p className="m1-note">Shelf {p.shelf_slot}</p>}
              <div className="m1-cardbtns">
                <button className={compare.includes(p.id)?"m1-btn on":"m1-btn"}
                  onClick={()=>toggle(compare,setCompare,p.id,4)}>
                  {compare.includes(p.id)?<Check size={16}/>:<Plus size={16}/>} Compare</button>
                <button className="m1-btn ghost"
                  onClick={()=>setNotice(`${p.brand} ${p.series} — ${p.flavor_name}: full details arrive in Milestone 2.`)}>
                  View details</button>
              </div>
              <button className={counter.includes(p.id)?"m1-counterbtn on":"m1-counterbtn"}
                onClick={()=>toggle(counter,setCounter,p.id)}>
                {counter.includes(p.id)?"Selected for counter ✓":"Select for Counter"}</button>
            </article>)}
            {visible.length===0&&<div className="m1-empty"><h2>Nothing matches</h2>
              <p>Try another chapter or clear the search.</p>
              <button className="m1-btn" onClick={()=>{setChapter("All");setStrength("All");setVibe("All");setQuery("");setPage(0);}}>Show everything</button></div>}
          </div>
          <button className="m1-arrow" aria-label="Next" disabled={safePage>=pages-1}
            onClick={()=>setPage(safePage+1)}><ChevronRight size={26}/></button>
        </section>

        <footer className="m1-dock">
          <span className="m1-dotsnav">{Array.from({length:pages}).map((_,i)=>
            <button key={i} aria-label={`Page ${i+1}`} className={i===safePage?"on":""} onClick={()=>setPage(i)}/>)}</span>
          <span className="m1-count">{items.length} flavors</span>
          <button className="m1-dockbtn" disabled={compare.length<2}
            onClick={()=>setNotice("Comparison matrix arrives in Milestone 3.")}>
            <Scale size={17}/> Compare ({compare.length})</button>
          <button className="m1-dockbtn solid" disabled={counter.length===0}
            onClick={()=>setNotice("Counter handoff (QR) arrives in Milestone 3. Show this screen to staff meanwhile.")}>
            <ShoppingBag size={17}/> Selected for Counter ({counter.length})</button>
        </footer>
      </>}

      {notice&&<div className="m1-toast" role="status"><span>{notice}</span>
        <button aria-label="Dismiss" onClick={()=>setNotice(null)}><X size={16}/></button></div>}
      {requestOpen&&<div className="m1-overlay"><div className="m1-modal">
        <h2>Request an item</h2><p>Tell staff what you’re looking for — request logging arrives with admin (Milestone 4).</p>
        <button className="m1-btn" onClick={()=>setRequestOpen(false)}><ArrowLeft size={16}/> Back to browsing</button>
      </div></div>}
    </main>
  </>;
}
