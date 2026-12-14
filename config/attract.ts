// Attract-screen carousel settings + showcase brands (2026-12-14).
// Reddy-approved design board: circular cover-flow carousel, real product
// images hardcoded here. Choosing photos in admin is out of scope.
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
    src: "https://cdn11.bigcommerce.com/s-ajke2g69fa/images/stencil/320w/products/1041/4948/GeekBarPulse_Blue-Razz-Ice-2240x2240__86780.1721255777.jpg?c=2",
    alt: "Geek Bar Pulse disposable vape",
    halo: "#7dd3fc",
    tint: "#4a9cf7",
  },
  {
    brand: "Lost Mary",
    src: "https://cdn11.bigcommerce.com/s-pjylmk6oxz/images/stencil/640w/products/3064/6339/LOAD36_1__80120.1782861233.png?c=1",
    alt: "Lost Mary MT15000 disposable vape",
    halo: "#f9a8d4",
    tint: "#ff7eb0",
  },
  {
    brand: "Foger",
    src: "https://cdn11.bigcommerce.com/s-bmnduxlr5u/images/stencil/500x659/products/717/1352/FogerBit35KBananaTaffyFreeze__99958.1783456150.jpg?c=1",
    alt: "Foger Bit disposable vape",
    halo: "#5eead4",
    tint: "#2ec4a6",
  },
  {
    brand: "Fifty Bar",
    src: "https://orionbar.us.com/wp-content/uploads/2025/09/imgi_22_Fifty-Bar-20k_Butterbean_600x600_ccd65a39-003d-4587-bcfa-2c241e763ac4.webp",
    alt: "Fifty Bar 20K disposable vape",
    halo: "#fdba74",
    tint: "#e09a6c",
  },
  {
    // Olit Hookah (Reddy's hookah brand). The jellypuffs.com URL from the
    // design board returned 404 on 2026-12-14; this is the same Olit
    // Hookalit Pro 60K on white, verified live the same day.
    brand: "Hookah DTL",
    src: "https://morevaping.com/imagecache/350/downloads/Blackcurrant-Ice-olit-hookalit-pro.jpg",
    alt: "Olit Hookalit Pro disposable e-hookah",
    halo: "#c4b5fd",
    tint: "#8b7cf0",
  },
];
