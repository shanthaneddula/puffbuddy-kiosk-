"use client";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, LockKeyhole, RotateCcw, X } from "lucide-react";
import { Pill } from "@/components/kiosk/Pill";
import { AttractCarousel } from "@/components/kiosk/AttractCarousel";
import {
  ATTRACT_DEFAULTS, SHOWCASE, type AttractMode, type AttractSettings,
} from "@/config/attract";

/* Admin settings (attract 2026-12-14, Explore 2026-12-16). Reached via
   the lock icon after the email-code sign-in (AdminSignIn).
   Every control persists via the parent (localStorage). Photo choosing
   is out of scope. */

export interface ExploreSettings {
  /** Choosable tile rows on Explore results: 1, 2 or 3. */
  rows: 1 | 2 | 3;
  /** Show price on tiles/detail. Default Shown (Reddy 2026-12-19). */
  showPrice: boolean;
  /** Show stock label on tiles/detail/compare/counter. Default Shown. */
  showStock: boolean;
  /** Compare tray cap: 3 or 4 flavors. Default 3 (Reddy 2026-12-20). */
  compareCap: 3 | 4;
  /** Idle reset seconds; 0 = off, null = brandConfig default. */
  idleSec: 0 | 45 | 90 | null;
  /** Settings schema version; v2 migrates price/stock defaults to Shown. */
  settingsVersion: number;
}
export const EXPLORE_DEFAULTS: ExploreSettings = {
  rows: 2, showPrice: true, showStock: true, idleSec: null, compareCap: 3,
  settingsVersion: 2,
};
export const EXPLORE_STORAGE_KEY = "puffbuddy.exploreSettings.v1";

/** Merge unknown persisted data over defaults, validating every value. */
export function sanitizeExploreSettings(raw: unknown): ExploreSettings {
  if (!raw || typeof raw !== "object") return { ...EXPLORE_DEFAULTS };
  const r = raw as Partial<Record<keyof ExploreSettings, unknown>>;
  /* One-time v2 migration (2026-12-19): devices that stored the old
     Hidden defaults flip to Shown once. After migration the stored
     version is 2, so an explicit Hidden toggle is respected. */
  const migrated = typeof r.settingsVersion === "number" && r.settingsVersion >= 2;
  return {
    rows: r.rows === 1 || r.rows === 3 ? r.rows : 2,
    showPrice: migrated ? r.showPrice !== false : true,
    showStock: migrated ? r.showStock !== false : true,
    compareCap: r.compareCap === 4 ? 4 : 3,
    idleSec: r.idleSec === 0 || r.idleSec === 45 || r.idleSec === 90
      ? r.idleSec : null,
    settingsVersion: 2,
  };
}

const MODES: { value: AttractMode; label: string }[] = [
  { value: "circle", label: "Circle carousel" },
  { value: "flat", label: "Flat row highlight" },
  { value: "still", label: "Still row" },
];

function Slider({ label, value, display, min, max, step, onChange }: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="m1-admin-ctl">
      <span className="m1-admin-ctl-head">{label}<span>{display}</span></span>
      <input
        type="range" min={min} max={max} step={step} value={value}
        aria-label={label}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </label>
  );
}

const BULK_BRANDS = ["All brands", "Fifty Bar", "Foger", "Geek Bar",
  "Lost Mary", "Olit Hookalit", "TYN"];
export const bulkSeriesKey = (brand: string, series: string) =>
  `series:${brand}|${series}`;

function BulkPrice() {
  const [price, setPrice] = useState("");
  const [brand, setBrand] = useState("All brands");
  const [series, setSeries] = useState("");
  const [seriesByBrand, setSeriesByBrand] = useState<Record<string, string[]>>({});
  const [overrides, setOverrides] = useState<Record<string, number>>({});
  const [saved, setSaved] = useState<string | null>(null);
  const loadOverrides = () => {
    try { setOverrides(JSON.parse(window.localStorage.getItem("puffbuddy.bulkPrices") || "{}")); }
    catch { setOverrides({}); }
  };
  useEffect(() => {
    loadOverrides();
    fetch("/api/catalog").then(r => r.ok ? r.json() : null).then((d) => {
      if (!d?.flavors) return;
      const map: Record<string, Set<string>> = {};
      for (const f of d.flavors) {
        (map[f.brand] ??= new Set()).add(f.series);
      }
      setSeriesByBrand(Object.fromEntries(
        Object.entries(map).map(([b, s]) => [b, [...s].sort()])));
    }).catch(() => { /* series list optional */ });
  }, []);
  const persist = (map: Record<string, number>) => {
    window.localStorage.setItem("puffbuddy.bulkPrices", JSON.stringify(map));
    window.dispatchEvent(new Event("puffbuddy-bulk-prices"));
    setOverrides(map);
  };
  const key = series ? bulkSeriesKey(brand, series) : brand;
  const save = () => {
    const v = parseFloat(price);
    if (!Number.isFinite(v) || v <= 0) { setSaved("Type a price first."); return; }
    persist({ ...overrides, [key]: v });
    setSaved(`Saved: ${label(key)} is $${v.toFixed(2)}.`); setPrice("");
  };
  const label = (k: string) => k.startsWith("series:")
    ? k.slice(7).replace("|", " · ") : k;
  return (
    <Group title="Prices" wide>
      <p className="st-hint">Set one price for a brand or series. A series price wins over a brand price, and a brand price wins over All brands.</p>
      <div className="st-price">
        <label>Brand<select value={brand} aria-label="Brand for bulk price"
          onChange={(e) => { setBrand(e.target.value); setSeries(""); setSaved(null); }}>
          {BULK_BRANDS.map((b) => <option key={b}>{b}</option>)}
        </select></label>
        <label>Series<select value={series} aria-label="Series for bulk price (optional)"
          disabled={brand === "All brands"}
          onChange={(e) => { setSeries(e.target.value); setSaved(null); }}>
          <option value="">All series</option>
          {(seriesByBrand[brand] ?? []).map((s) => <option key={s}>{s}</option>)}
        </select></label>
        <label>Price<input inputMode="decimal" placeholder="$19.99"
          value={price} aria-label="Bulk price in dollars"
          onChange={(e) => { setPrice(e.target.value.replace(/[^0-9.]/g, "")); setSaved(null); }} /></label>
        <Pill variant="dark" size="sm" active onClick={save}>Set price</Pill>
      </div>
      {saved && <p className="st-hint" role="status">{saved}</p>}
      {Object.keys(overrides).length > 0 && <div className="st-overrides" aria-label="Prices in use">
        {Object.entries(overrides).sort().map(([k, v]) => (
          <span key={k}>{label(k)} <b>${Number(v).toFixed(2)}</b>
            <button type="button" aria-label={`Clear bulk price for ${label(k)}`}
              onClick={() => { const m = { ...overrides }; delete m[k]; persist(m); setSaved(null); }}><X size={16} /></button>
          </span>))}
      </div>}
    </Group>
  );
}

function Group({ title, wide, children }: { title: string; wide?: boolean; children: ReactNode }) {
  return <section className={wide ? "st-group wide" : "st-group"} aria-label={title}><h3>{title}</h3>{children}</section>;
}
function Row<T extends string | number | boolean>({ label, hint, value, options, onPick }: {
  label: string; hint?: string; value: T; options: [T, string][]; onPick: (v: T) => void;
}) {
  return <div className="st-row"><div><b>{label}</b>{hint && <span>{hint}</span>}</div>
    <div className="st-seg" role="group" aria-label={label}>{options.map(([v, text]) =>
      <button key={String(v)} type="button" aria-pressed={value === v} onClick={() => onPick(v)}>{text}</button>)}</div></div>;
}

export function AttractAdmin({ settings, onChange, onClose, closeLabel,
  explore, onExploreChange, onLockSession, look, onLookChange }: {
  look?: { current: "dark" | "hybrid"; status: "idle" | "saving" | "saved" | "failed" };
  onLookChange?: (look: "dark" | "hybrid") => void;
  settings: AttractSettings;
  onChange: (next: AttractSettings) => void;
  onClose: () => void;
  closeLabel: string;
  explore: ExploreSettings;
  onExploreChange: (next: ExploreSettings) => void;
  onLockSession: () => void;
}) {
  const set = (patch: Partial<AttractSettings>) => onChange({ ...settings, ...patch });
  const circleSec = settings.restSec * SHOWCASE.length;
  const modeLabel = MODES.find((m) => m.value === settings.mode)?.label ?? settings.mode;

  const show = (patch: Partial<ExploreSettings>) => onExploreChange({ ...explore, ...patch });
  const shown: [boolean, string][] = [[true, "Show"], [false, "Hide"]];

  return (
    <section className="m1-admin-screen" aria-label="Admin settings">
      <div className="m1-admin-panel st">
        <div className="m1-admin-head">
          <h2>Admin · Settings</h2>
          <Pill variant="dark" size="sm" active onClick={onClose}>
            <ArrowLeft size={15} /> {closeLabel}
          </Pill>
        </div>
        <p className="st-hint">Changes save right away, on this iPad only.</p>
        <div className="st-groups">
          {look && onLookChange && <Group title="Kiosk look">
            <Row label="Browse screen" hint="What customers see when browsing flavors. Saved for every kiosk."
              value={look.current} options={[["dark", "Luxury Dark"], ["hybrid", "Modern Hybrid"]]}
              onPick={(v) => onLookChange(v)} />
            <p className="st-hint" role="status">{look.status === "saving" ? "Saving…"
              : look.status === "saved" ? "Saved. Kiosks pick it up when they load or go back to the welcome screen."
              : look.status === "failed" ? "Could not save. Check the connection and try again."
              : "Luxury Dark is the default."}</p>
          </Group>}
          <Group title="Browsing">
            <Row label="Rows of flavors" hint="More rows, smaller tiles" value={explore.rows}
              options={[[1, "1"], [2, "2"], [3, "3"]]} onPick={(rows) => show({ rows })} />
            <Row label="Prices" value={explore.showPrice} options={shown} onPick={(showPrice) => show({ showPrice })} />
            <Row label="Stock" value={explore.showStock} options={shown} onPick={(showStock) => show({ showStock })} />
            <Row label="Compare" hint="Flavors side by side" value={explore.compareCap}
              options={[[3, "Up to 3"], [4, "Up to 4"]]} onPick={(compareCap) => show({ compareCap })} />
          </Group>
          <Group title="Kiosk">
            <Row label="Go back to welcome" hint="When no one is touching it" value={explore.idleSec ?? 90}
              options={[[45, "45 sec"], [90, "90 sec"], [0, "Never"]]} onPick={(idleSec) => show({ idleSec: idleSec as 0 | 45 | 90 })} />
            <div className="st-row"><div><b>Lock kiosk</b><span>Signs you out and clears the current selection</span></div>
              <Pill variant="outline" size="sm" aria-label="Lock kiosk now" onClick={onLockSession}><LockKeyhole size={15} /> Lock now</Pill></div>
          </Group>
          <BulkPrice />
          <details className="st-group wide st-more">
            <summary><b>Welcome animation</b><span>{modeLabel}</span></summary>
            <div className="m1-admin-preview"><AttractCarousel settings={settings} compact /></div>
            <div className="m1-admin-seg" role="group" aria-label="Attract mode">
              {MODES.map((m) => (
                <Pill key={m.value} variant="outline" size="sm" active={settings.mode === m.value}
                  onClick={() => set({ mode: m.value })}>{m.label}</Pill>
              ))}
              <Pill variant="outline" size="sm" aria-label="Toggle rotation direction"
                onClick={() => set({ direction: settings.direction === 1 ? -1 : 1 })}>
                Direction {settings.direction === 1 ? "→" : "←"}
              </Pill>
              <Pill variant="outline" size="sm" onClick={() => onChange({ ...ATTRACT_DEFAULTS })}>
                <RotateCcw size={15} /> Reset animation
              </Pill>
            </div>
            <div className="m1-admin-grid">
              <Slider label="Pause on each product" value={settings.restSec}
                display={`${settings.restSec.toFixed(1)}s`} min={2} max={9} step={0.2} onChange={(v) => set({ restSec: v })} />
              <Slider label="Move to next" value={settings.glideSec}
                display={`${settings.glideSec.toFixed(1)}s`} min={0.6} max={3.6} step={0.2} onChange={(v) => set({ glideSec: v })} />
              <Slider label="Float height" value={settings.floatPx}
                display={`${Math.round(settings.floatPx)}px`} min={0} max={14} step={1} onChange={(v) => set({ floatPx: v })} />
              <Slider label="Float speed" value={settings.floatSec}
                display={`${settings.floatSec.toFixed(1)}s`} min={2} max={10} step={0.5} onChange={(v) => set({ floatSec: v })} />
              <Slider label="Fade the others" value={settings.highlightStrength}
                display={`${Math.round(settings.highlightStrength)}%`} min={0} max={100} step={5} onChange={(v) => set({ highlightStrength: v })} />
              <Slider label="Full circle time" value={Math.round(circleSec)}
                display={`${Math.round(circleSec)}s`} min={10} max={45} step={1} onChange={(v) => set({ restSec: v / SHOWCASE.length })} />
            </div>
          </details>
        </div>
      </div>
    </section>
  );
}
