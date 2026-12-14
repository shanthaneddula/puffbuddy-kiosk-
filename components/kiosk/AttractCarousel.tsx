"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { SHOWCASE, type AttractSettings, type ShowcaseItem } from "@/config/attract";

/* Circular cover-flow attract carousel (design board approved 2026-12-14).
   Focused brand rests in the center, larger and full color with a soft
   brand-color halo; neighbors/edges step down in scale and opacity.
   Every rest interval the focus advances one step and items glide to
   their next slot. The item wrapping from one edge to the other fades
   in at the far edge instead of sliding across the screen, so it reads
   as rotating behind. Flat mode keeps uniform scale with a traveling
   highlight; still mode never advances. */

function slotOf(index: number, focus: number, count: number): number {
  const d = (((index - focus) % count) + count) % count;
  return d <= 2 ? d : d - count;
}

function FallbackArt({ item }: { item: ShowcaseItem }) {
  const label = item.brand.toUpperCase().replace(" DTL", "");
  return (
    <svg className="m1-car-fallback" viewBox="0 0 120 220" role="img" aria-label={item.brand}>
      <rect x="34" y="8" width="52" height="204" rx="24" fill={item.tint} />
      <rect x="47" y="30" width="26" height="52" rx="8" fill="rgba(255,255,255,.55)" />
      <text x="60" y="196" textAnchor="middle" fontSize="10" fontWeight="700"
        fill="rgba(255,255,255,.92)" textLength="44" lengthAdjust="spacingAndGlyphs">
        {label}
      </text>
    </svg>
  );
}

export function AttractCarousel({ settings, compact = false }: {
  settings: AttractSettings;
  compact?: boolean;
}) {
  const count = SHOWCASE.length;
  const [focus, setFocus] = useState(0);
  const [prevFocus, setPrevFocus] = useState(0);
  const [failed, setFailed] = useState<ReadonlySet<string>>(new Set());
  const [loaded, setLoaded] = useState<ReadonlySet<string>>(new Set());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Advance the focus on the rest interval (still mode never advances).
  useEffect(() => {
    if (settings.mode === "still") return;
    timer.current = setTimeout(() => {
      setPrevFocus(focus);
      setFocus(((focus + settings.direction) % count + count) % count);
    }, settings.restSec * 1000);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [focus, settings.mode, settings.restSec, settings.direction, count]);

  // After a wrap item has been placed (invisible, no transition) at its
  // far-edge slot, settle prevFocus so it fades in with the glide timing.
  useEffect(() => {
    if (prevFocus === focus) return;
    const t = setTimeout(() => setPrevFocus(focus), 60);
    return () => clearTimeout(t);
  }, [focus, prevFocus]);

  const strength = settings.highlightStrength / 100;
  const style = {
    "--car-glide": `${settings.glideSec}s`,
    "--car-float-px": `${settings.floatPx}px`,
    "--car-float-sec": `${settings.floatSec}s`,
    "--car-dim-near": (1 - 0.55 * strength).toFixed(2),
    "--car-dim-edge": (1 - 0.95 * strength).toFixed(2),
  } as CSSProperties;

  return (
    <div
      className={`m1-carousel${settings.mode === "flat" ? " flat" : ""}${compact ? " compact" : ""}`}
      style={style}
      aria-hidden="true"
    >
      {SHOWCASE.map((item, i) => {
        const slot = slotOf(i, focus, count);
        const prevSlot = slotOf(i, prevFocus, count);
        const wrapping = Math.abs(slot - prevSlot) > 2;
        return (
          <figure
            key={item.brand}
            className={`m1-car-item s${slot}${wrapping ? " noanim" : ""}`}
            style={wrapping ? { opacity: 0 } : undefined}
          >
            <div className="m1-car-stage">
              <div
                className="m1-car-halo"
                style={{ background: `radial-gradient(circle, ${item.halo}, transparent 65%)` }}
              />
              <div className="m1-car-float" style={{ animationDelay: `${i * -1.2}s` }}>
                {failed.has(item.brand)
                  ? <FallbackArt item={item} />
                  : (
                    <img
                      src={item.src}
                      alt={item.alt}
                      draggable={false}
                      className={loaded.has(item.brand) ? "loaded" : undefined}
                      onLoad={() => setLoaded((prev) => new Set(prev).add(item.brand))}
                      onError={() => setFailed((prev) => new Set(prev).add(item.brand))}
                    />
                  )}
              </div>
            </div>
            <div className="m1-car-ground" />
            <figcaption>{item.brand}</figcaption>
          </figure>
        );
      })}
    </div>
  );
}
