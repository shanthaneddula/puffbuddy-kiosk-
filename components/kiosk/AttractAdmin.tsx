"use client";
import { useEffect, useState } from "react";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { Pill } from "@/components/kiosk/Pill";
import { AttractCarousel } from "@/components/kiosk/AttractCarousel";
import {
  ATTRACT_DEFAULTS, SHOWCASE, type AttractMode, type AttractSettings,
} from "@/config/attract";

/* Admin settings (attract 2026-12-14, Explore 2026-12-16). Reached via
   the lock icon. PIN gating is deferred by owner decision (Reddy) and can
   wrap this screen later — do not add a PIN without his go.
   Every control persists via the parent (localStorage). Photo choosing
   is out of scope. */

export interface ExploreSettings {
  /** Choosable tile rows on Explore results: 1, 2 or 3. */
  rows: 1 | 2 | 3;
  /** Show price on tiles/detail. Default Shown (Reddy 2026-12-19). */
  showPrice: boolean;
  /** Show stock label on tiles/detail/compare/counter. Default Shown. */
  showStock: boolean;
  /** Admin PIN gate on/off. Default Off = lock opens admin directly. */
  pinGate: boolean;
  /** Compare tray cap: 3 or 4 flavors. Default 3 (Reddy 2026-12-20). */
  compareCap: 3 | 4;
  /** Idle reset seconds; 0 = off, null = brandConfig default. */
  idleSec: 0 | 45 | 90 | null;
  /** Settings schema version; v2 migrates price/stock defaults to Shown. */
  settingsVersion: number;
}
export const EXPLORE_DEFAULTS: ExploreSettings = {
  rows: 2, showPrice: true, showStock: true, pinGate: false, idleSec: null, compareCap: 3,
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
    pinGate: r.pinGate === true,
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

function PinChange() {
  const [pin, setPin] = useState("");
  const [saved, setSaved] = useState(false);
  return (
    <div className="ex-admin-row">
      <span className="ex-admin-label">Admin PIN</span>
      <input className="pin-change-input" inputMode="numeric" maxLength={4}
        placeholder="New 4-digit PIN" value={pin} aria-label="New admin PIN"
        onChange={(e) => { setPin(e.target.value.replace(/\D/g, "")); setSaved(false); }} />
      <Pill variant="outline" size="sm" disabled={pin.length !== 4}
        onClick={() => { window.localStorage.setItem("puffbuddy.adminPin", pin); setSaved(true); setPin(""); }}>
        {saved ? "PIN saved ✓" : "Change PIN"}
      </Pill>
      <span className="ex-admin-label">PIN is stored on this iPad only.</span>
    </div>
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
  const [saved, setSaved] = useState(false);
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
    const map = { ...overrides };
    const v = parseFloat(price);
    if (price && Number.isFinite(v) && v > 0) map[key] = v; else delete map[key];
    persist(map); setSaved(true);
  };
  const label = (k: string) => k.startsWith("series:")
    ? k.slice(7).replace("|", " · ") : k;
  return (
    <div className="ex-admin-row">
      <span className="ex-admin-label">Bulk price</span>
      <select className="pin-change-input" value={brand} aria-label="Brand for bulk price"
        onChange={(e) => { setBrand(e.target.value); setSeries(""); setSaved(false); }}>
        {BULK_BRANDS.map((b) => <option key={b}>{b}</option>)}
      </select>
      <select className="pin-change-input" value={series} aria-label="Series for bulk price (optional)"
        disabled={brand === "All brands"}
        onChange={(e) => { setSeries(e.target.value); setSaved(false); }}>
        <option value="">All series</option>
        {(seriesByBrand[brand] ?? []).map((s) => <option key={s}>{s}</option>)}
      </select>
      <input className="pin-change-input" inputMode="decimal" placeholder="$ e.g. 19.99"
        value={price} aria-label="Bulk price in dollars"
        onChange={(e) => { setPrice(e.target.value.replace(/[^0-9.]/g, "")); setSaved(false); }} />
      <Pill variant="outline" size="sm" onClick={save}>
        {saved ? "Saved ✓" : price ? "Set price" : "Clear this scope"}
      </Pill>
      <span className="ex-admin-label">Series beats brand beats All brands beats catalog price. Use Show price above to show/hide.</span>
      {Object.keys(overrides).length > 0 && (
        <span className="ex-admin-label bulk-overrides">
          Current overrides: {Object.entries(overrides).sort().map(([k, v]) => (
            <span key={k} className="bulk-override">
              {label(k)} ${Number(v).toFixed(2)}
              <button type="button" aria-label={`Clear bulk price for ${label(k)}`}
                onClick={() => { const m = { ...overrides }; delete m[k]; persist(m); }}>×</button>
            </span>))}
        </span>)}
    </div>
  );
}

export function AttractAdmin({ settings, onChange, onClose, closeLabel,
  explore, onExploreChange, onLockSession }: {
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

  return (
    <section className="m1-admin-screen" aria-label="Admin attract screen settings">
      <div className="m1-admin-preview">
        <AttractCarousel settings={settings} compact />
      </div>
      <div className="m1-admin-panel">
        <div className="m1-admin-head">
          <h2>Admin · Attract screen</h2>
          <div className="m1-admin-headbtns">
            <Pill variant="outline" size="sm" onClick={() => onChange({ ...ATTRACT_DEFAULTS })}>
              <RotateCcw size={15} /> Reset to defaults
            </Pill>
            <Pill variant="dark" size="sm" active onClick={onClose}>
              <ArrowLeft size={15} /> {closeLabel}
            </Pill>
          </div>
        </div>

        <div className="m1-admin-seg" role="group" aria-label="Attract mode">
          {MODES.map((m) => (
            <Pill key={m.value} variant="outline" size="sm"
              active={settings.mode === m.value}
              onClick={() => set({ mode: m.value })}>
              {m.label}
            </Pill>
          ))}
          <Pill variant="outline" size="sm"
            aria-label="Toggle rotation direction"
            onClick={() => set({ direction: settings.direction === 1 ? -1 : 1 })}>
            Direction {settings.direction === 1 ? "→" : "←"}
          </Pill>
        </div>

        <div className="m1-admin-grid">
          <Slider label="Center rest time (pace)" value={settings.restSec}
            display={`${settings.restSec.toFixed(1)}s`} min={2} max={9} step={0.2}
            onChange={(v) => set({ restSec: v })} />
          <Slider label="Glide to next" value={settings.glideSec}
            display={`${settings.glideSec.toFixed(1)}s`} min={0.6} max={3.6} step={0.2}
            onChange={(v) => set({ glideSec: v })} />
          <Slider label="Up-down float height" value={settings.floatPx}
            display={`${Math.round(settings.floatPx)}px`} min={0} max={14} step={1}
            onChange={(v) => set({ floatPx: v })} />
          <Slider label="Float speed (one bob)" value={settings.floatSec}
            display={`${settings.floatSec.toFixed(1)}s`} min={2} max={10} step={0.5}
            onChange={(v) => set({ floatSec: v })} />
          <Slider label="Highlight strength (dim others)" value={settings.highlightStrength}
            display={`${Math.round(settings.highlightStrength)}%`} min={0} max={100} step={5}
            onChange={(v) => set({ highlightStrength: v })} />
          <Slider label="Full circle time" value={Math.round(circleSec)}
            display={`${Math.round(circleSec)}s`} min={10} max={45} step={1}
            onChange={(v) => set({ restSec: v / SHOWCASE.length })} />
        </div>

        <p className="m1-admin-readout">
          Now: <b>{modeLabel}</b> · center rests <b>{settings.restSec.toFixed(1)}s</b> ·
          glides <b>{settings.glideSec.toFixed(1)}s</b> · full circle{" "}
          <b>{Math.round(circleSec)}s</b> · float{" "}
          <b>{Math.round(settings.floatPx)}px / {settings.floatSec.toFixed(1)}s</b>
        </p>

        <div className="ex-admin">
          <div className="ex-admin-row">
            <span className="ex-admin-label">Explore rows</span>
            <div className="m1-admin-seg ex-admin-seg" role="group" aria-label="Explore tile rows">
              {([1, 2, 3] as const).map((r) => (
                <Pill key={r} variant="outline" size="sm"
                  active={explore.rows === r}
                  onClick={() => onExploreChange({ ...explore, rows: r })}>
                  {r} {r === 1 ? "row" : "rows"}
                </Pill>
              ))}
            </div>
            <span className="ex-admin-label">Show price</span>
            <div className="m1-admin-seg ex-admin-seg" role="group" aria-label="Show price">
              <Pill variant="outline" size="sm" active={!explore.showPrice}
                onClick={() => onExploreChange({ ...explore, showPrice: false })}>
                Hidden
              </Pill>
              <Pill variant="outline" size="sm" active={explore.showPrice}
                onClick={() => onExploreChange({ ...explore, showPrice: true })}>
                Shown
              </Pill>
            </div>
            <span className="ex-admin-label">Show stock</span>
            <div className="m1-admin-seg ex-admin-seg" role="group" aria-label="Show stock">
              <Pill variant="outline" size="sm" active={!explore.showStock}
                onClick={() => onExploreChange({ ...explore, showStock: false })}>
                Hidden
              </Pill>
              <Pill variant="outline" size="sm" active={explore.showStock}
                onClick={() => onExploreChange({ ...explore, showStock: true })}>
                Shown
              </Pill>
            </div>
          </div>
          <div className="ex-admin-row">
            <span className="ex-admin-label">Idle reset</span>
            <div className="m1-admin-seg ex-admin-seg" role="group" aria-label="Idle reset">
              {([0, 45, 90] as const).map((s) => (
                <Pill key={s} variant="outline" size="sm"
                  active={explore.idleSec === s ||
                    (explore.idleSec === null && s === 45)}
                  onClick={() => onExploreChange({ ...explore, idleSec: s })}>
                  {s === 0 ? "Off" : `${s}s`}
                </Pill>
              ))}
            </div>
            <Pill variant="dark" size="sm" active onClick={onLockSession}>
              Lock kiosk &amp; end session
            </Pill>
          </div>
          <div className="ex-admin-row">
            <span className="ex-admin-label">PIN gate</span>
            <div className="m1-admin-seg ex-admin-seg" role="group" aria-label="Admin PIN gate">
              <Pill variant="outline" size="sm" active={!explore.pinGate}
                onClick={() => onExploreChange({ ...explore, pinGate: false })}>
                Off
              </Pill>
              <Pill variant="outline" size="sm" active={explore.pinGate}
                onClick={() => onExploreChange({ ...explore, pinGate: true })}>
                On
              </Pill>
            </div>
            <span className="ex-admin-label">Off = lock opens admin directly. On = PIN screen first.</span>
          </div>
          <div className="ex-admin-row">
            <span className="ex-admin-label">Compare cap</span>
            <div className="m1-admin-seg ex-admin-seg" role="group" aria-label="Compare cap">
              {([3, 4] as const).map((n) => (
                <Pill key={n} variant="outline" size="sm"
                  active={explore.compareCap === n}
                  onClick={() => onExploreChange({ ...explore, compareCap: n })}>
                  {n} flavors
                </Pill>
              ))}
            </div>
            <span className="ex-admin-label">Max flavors in compare. Default 3.</span>
          </div>
          {explore.pinGate && <PinChange/>}
          <BulkPrice/>
        </div>
      </div>
    </section>
  );
}
