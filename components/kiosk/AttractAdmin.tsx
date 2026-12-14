"use client";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { Pill } from "@/components/kiosk/Pill";
import { AttractCarousel } from "@/components/kiosk/AttractCarousel";
import {
  ATTRACT_DEFAULTS, SHOWCASE, type AttractMode, type AttractSettings,
} from "@/config/attract";

/* Admin attract-screen settings (2026-12-14). Reached via the lock icon;
   PIN gating arrives in Milestone 4 and can wrap this screen later.
   Every control applies live to the preview carousel above the panel and
   persists via the parent (localStorage). Photo choosing is out of scope. */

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

export function AttractAdmin({ settings, onChange, onClose }: {
  settings: AttractSettings;
  onChange: (next: AttractSettings) => void;
  onClose: () => void;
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
              <ArrowLeft size={15} /> Back to attract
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
      </div>
    </section>
  );
}
