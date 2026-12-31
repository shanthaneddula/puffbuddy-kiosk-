/* Local business ads (D-019, owner 2026-12-30): neighbors only, never
   vape products. Free for a limited time, so every ad has dates and
   drops out by itself. Real ads move to the admin Ads page later. */
import type { Lang } from "@/lib/i18n";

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
  /** QR picture for the business link. */
  qr: string;
  /** Local calendar days, YYYY-MM-DD, both included. */
  starts: string;
  ends: string;
  /** Made-up business for previews. Never shown on the live kiosk. */
  sample?: boolean;
}

const sample = (id: string, ad: Omit<LocalAd, "id" | "image" | "qr" | "starts" | "ends" | "sample">): LocalAd => ({
  id: `sample-${id}`, image: `/ads/sample-${id}.jpg`, qr: `/ads/sample-${id}-qr.svg`,
  starts: "2026-12-30", ends: "2027-03-31", sample: true, ...ad,
});

export const LOCAL_ADS: LocalAd[] = [
  sample("taco", {
    business: "Sample Taco Shop", video: "/ads/sample-taco.mp4",
    offer: { en: "Free drink with 3 tacos", es: "Bebida gratis con 3 tacos" },
    detail: { en: "Show this offer when you order.", es: "Muestra esta oferta al ordenar." },
    imageAlt: { en: "Plate of tacos with lime", es: "Plato de tacos con limón" },
  }),
  sample("barber", {
    business: "Sample Barber Shop",
    offer: { en: "$5 off your first cut", es: "$5 menos en tu primer corte" },
    detail: { en: "New customers. Walk-ins welcome.", es: "Clientes nuevos. Sin cita." },
    imageAlt: { en: "Barber chair between two barber poles", es: "Silla de barbería entre dos postes" },
  }),
  sample("car-wash", {
    business: "Sample Car Wash",
    offer: { en: "Half-price wash on Tuesdays", es: "Lavado a mitad de precio los martes" },
    detail: { en: "Any wash package.", es: "Cualquier paquete de lavado." },
    imageAlt: { en: "Red car covered in soap bubbles", es: "Auto rojo cubierto de burbujas" },
  }),
];

/** Samples need an explicit preview flag, so a merge can never put them live. */
export const SHOW_SAMPLES = process.env.NEXT_PUBLIC_SAMPLE_ADS === "1";

const localDay = (d: Date): string =>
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
