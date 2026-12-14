// Attract-screen carousel settings + showcase brands (2026-12-14).
// Reddy-approved design board: circular cover-flow carousel, real product
// images embedded in attract-images.ts (hotlinks proved fragile).
// Choosing photos in admin is out of scope.
import {
  FIFTY_BAR_IMAGE, FOGER_IMAGE, GEEK_BAR_IMAGE, LOST_MARY_IMAGE,
  OLIT_HOOKAH_IMAGE,
} from "@/config/attract-images";
export type AttractMode = "circle" | "flat" | "still";

export interface AttractSettings {
  mode: AttractMode;
  /** Seconds the focused brand rests in the center before advancing. */
  restSec: number;
  /** Seconds the glide to the next slot takes. */
  glideSec: number;
  /** Up-down float height in px. */
  floatPx: number;
  /** Seconds for one full float bob. */
  floatSec: number;
  /** 0-100: how much non-focused brands dim. */
  highlightStrength: number;
  /** 1 = focus moves right-to-left through brands (→), -1 = reverse. */
  direction: 1 | -1;
}

export const ATTRACT_DEFAULTS: AttractSettings = {
  mode: "circle",
  restSec: 5.2,
  glideSec: 2.4,
  floatPx: 5,
  floatSec: 6,
  highlightStrength: 70,
  direction: 1,
};

export const ATTRACT_STORAGE_KEY = "puffbuddy.attractSettings.v1";

const clamp = (v: number, lo: number, hi: number) =>
  Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;

/** Merge unknown persisted data over defaults, clamping every value. */
export function sanitizeAttractSettings(raw: unknown): AttractSettings {
  const d = ATTRACT_DEFAULTS;
  if (!raw || typeof raw !== "object") return { ...d };
  const r = raw as Partial<Record<keyof AttractSettings, unknown>>;
  const num = (v: unknown, fallback: number) =>
    typeof v === "number" ? v : fallback;
  return {
    mode: r.mode === "flat" || r.mode === "still" ? r.mode : "circle",
    restSec: clamp(num(r.restSec, d.restSec), 2, 9),
    glideSec: clamp(num(r.glideSec, d.glideSec), 0.6, 3.6),
    floatPx: clamp(num(r.floatPx, d.floatPx), 0, 14),
    floatSec: clamp(num(r.floatSec, d.floatSec), 2, 10),
    highlightStrength: clamp(num(r.highlightStrength, d.highlightStrength), 0, 100),
    direction: r.direction === -1 ? -1 : 1,
  };
}

export interface ShowcaseItem {
  brand: string;
  src: string;
  alt: string;
  /** Soft halo tint behind the focused item. */
  halo: string;
  /** Fallback illustration tint if the photo fails to load. */
  tint: string;
}

export const SHOWCASE: ShowcaseItem[] = [
  {
    brand: "Geek Bar",
    src: GEEK_BAR_IMAGE,
    alt: "Geek Bar Pulse disposable vape",
    halo: "#7dd3fc",
    tint: "#4a9cf7",
  },
  {
    brand: "Lost Mary",
    src: LOST_MARY_IMAGE,
    alt: "Lost Mary MT15000 Turbo disposable vape",
    halo: "#f9a8d4",
    tint: "#ff7eb0",
  },
  {
    brand: "Foger",
    src: FOGER_IMAGE,
    alt: "Foger Bit disposable vape",
    halo: "#5eead4",
    tint: "#2ec4a6",
  },
  {
    brand: "Fifty Bar",
    src: FIFTY_BAR_IMAGE,
    alt: "Fifty Bar 20K disposable vape",
    halo: "#fdba74",
    tint: "#e09a6c",
  },
  {
    // Olit Hookah (Reddy's hookah brand), Hookalit Pro 60K.
    brand: "Hookah DTL",
    src: OLIT_HOOKAH_IMAGE,
    alt: "Olit Hookalit Pro disposable e-hookah",
    halo: "#c4b5fd",
    tint: "#8b7cf0",
  },
];
