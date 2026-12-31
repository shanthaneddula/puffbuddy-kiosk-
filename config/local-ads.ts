/* Local business ads (D-019, owner 2026-12-30): neighbors only, never
   vape products. Free for a limited time, so every ad has dates and
   drops out by itself. Real ads come from the admin Ads page
   (lib/local-ads-data.ts); this file holds the shape and the samples. */
import type { Lang } from "@/lib/i18n";

export type AdLayout = "side" | "full" | "framed";
export const AD_LAYOUTS: { value: AdLayout; label: string; hint: string }[] = [
  { value: "side", label: "Side panel", hint: "Works with any picture" },
  { value: "full", label: "Full picture", hint: "Best for a strong, wide photo" },
  { value: "framed", label: "Framed", hint: "Light and calm, biggest QR" },
];
/** Every color keeps white words readable (7:1 or better). */
export const AD_COLORS: { value: string; label: string }[] = [
  { value: "#14171c", label: "Black" }, { value: "#7a2a14", label: "Rust" },
  { value: "#0b3a43", label: "Teal" }, { value: "#0d3b78", label: "Blue" },
  { value: "#4a2468", label: "Purple" }, { value: "#1f4d2b", label: "Green" },
  { value: "#7d1c38", label: "Berry" },
];
/** Customers scan with their own phones, so real codes use the public address. */
export const PUBLIC_KIOSK_URL = "https://puffbuddy-kiosk-new.vercel.app";
/** Views and scans count on the live kiosk only, never on previews. */
export const COUNT_ADS = process.env.NEXT_PUBLIC_COUNT_ADS === "1";
/** Live codes pass through a counted link; previews go straight to the business. */
export const adQrLink = (ad: LocalAd): string =>
  COUNT_ADS && !ad.sample ? `${PUBLIC_KIOSK_URL}/kiosk/go/${ad.id}` : ad.link;

export type AdText = Record<Lang, string>;
export interface LocalAd {
  id: string;
  business: string;
  offer: AdText;
  detail: AdText;
  /** Wide picture; also the poster shown while a video loads. */
  image: string;
  imageAlt: AdText;
  /** Optional muted 10-15 s MP4 (H.264). Idle screen and offer only. */
  video?: string;
  /** Business page the QR code leads to. https only. */
  link: string;
  layout: AdLayout;
  /** Which side the words sit on. */
  textSide: "left" | "right";
  /** Dark panel color behind white words, from AD_COLORS. */
  color: string;
  /** Local calendar days, YYYY-MM-DD, both included. */
  starts: string;
  ends: string;
  /** Made-up business for previews. Never shown on the live kiosk. */
  sample?: boolean;
}

const sample = (id: string, ad: Omit<LocalAd, "id" | "image" | "link" | "starts" | "ends" | "sample">): LocalAd => ({
  id: `sample-${id}`, image: `/ads/sample-${id}.jpg`, link: `https://example.com/puffbuddy-sample-${id}`,
  starts: "2026-12-30", ends: "2027-03-31", sample: true, ...ad,
});

export const LOCAL_ADS: LocalAd[] = [
  sample("taco", {
    business: "Sample Taco Shop", video: "/ads/sample-taco.mp4", layout: "side", textSide: "right", color: "#7a2a14",
    offer: { en: "Free drink with 3 tacos", es: "Bebida gratis con 3 tacos" },
    detail: { en: "Show this offer when you order.", es: "Muestra esta oferta al ordenar." },
    imageAlt: { en: "Plate of tacos with lime", es: "Plato de tacos con limón" },
  }),
  sample("barber", {
    business: "Sample Barber Shop", layout: "full", textSide: "left", color: "#0b3a43",
    offer: { en: "$5 off your first cut", es: "$5 menos en tu primer corte" },
    detail: { en: "New customers. Walk-ins welcome.", es: "Clientes nuevos. Sin cita." },
    imageAlt: { en: "Barber chair between two barber poles", es: "Silla de barbería entre dos postes" },
  }),
  sample("car-wash", {
    business: "Sample Car Wash", layout: "framed", textSide: "right", color: "#0d3b78",
    offer: { en: "Half-price wash on Tuesdays", es: "Lavado a mitad de precio los martes" },
    detail: { en: "Any wash package.", es: "Cualquier paquete de lavado." },
    imageAlt: { en: "Red car covered in soap bubbles", es: "Auto rojo cubierto de burbujas" },
  }),
];

/** Samples need an explicit preview flag, so a merge can never put them live. */
export const SHOW_SAMPLES = process.env.NEXT_PUBLIC_SAMPLE_ADS === "1";

export const localDay = (d: Date): string =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");

export function activeAds(ads: LocalAd[], now: Date, showSamples: boolean): LocalAd[] {
  const today = localDay(now);
  return ads.filter((a) => a.starts <= today && today <= a.ends && (showSamples || !a.sample));
}

/** "March 31" / "31 de marzo" without a timezone shift. */
export const adEndDate = (ad: LocalAd, lang: Lang): string => {
  const [y, m, d] = ad.ends.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(lang === "es" ? "es-MX" : "en-US", { month: "long", day: "numeric" });
};
