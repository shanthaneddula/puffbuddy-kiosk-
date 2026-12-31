import type { AdLayout, AdText } from "@/config/local-ads";

/* Starting points for the admin Local ads page (D-022). Picking one fills
   the form; nothing shows to customers until it is saved and turned on.
   Pictures are original art, not business logos: ask each business for its
   own logo or photo. Never put a person's name, email or phone here. */
export interface AdTemplate {
  id: string;
  name: string;
  picture: string;
  video?: string;
  business: string;
  offer: AdText;
  detail: AdText;
  link: string;
  layout: AdLayout;
  textSide: "left" | "right";
  color: string;
  /** The offer is made up and must be replaced before saving. */
  example?: boolean;
  /** Shown above the form for this business. */
  note?: string;
}

const art = (n: string) => `/ads/${n}.jpg`;

/** From flyers and cards the owner photographed 2026-12-30. */
export const BUSINESS_ADS: AdTemplate[] = [
  { id: "mile-high-mos", name: "Mile High Mo's", picture: art("template-burger"), business: "Mile High Mo's",
    offer: { en: "$5 off your first online order", es: "$5 menos en tu primer pedido en línea" },
    detail: { en: "Online orders of $25 or more.", es: "En pedidos en línea de $25 o más." },
    link: "https://api.owner.com/ps/snev9vdl", layout: "side", textSide: "right", color: "#14171c",
    note: "From their flyer, which shows no end date. Ask them when the $5 offer ends." },
  { id: "escuela", name: "Escuela", picture: art("template-farm"), business: "Escuela",
    offer: { en: "Dinner on a working farm", es: "Cena en una granja" },
    detail: { en: "Tuesday to Saturday, 5 to 10 pm. 6240 W US 290, Austin.", es: "Martes a sábado, 5 a 10 pm. 6240 W US 290, Austin." },
    link: "https://escuelafarm.com/", layout: "side", textSide: "right", color: "#7d1c38",
    note: "Their card has no offer, so this describes the place. Ask if they want to add a deal." },
  { id: "sterling-acura", name: "Sterling Acura of Austin", picture: art("template-car"), business: "Sterling Acura of Austin",
    offer: { en: "New and used cars, plus service", es: "Autos nuevos, usados y servicio" },
    detail: { en: "4801 S I-35, Austin.", es: "4801 S I-35, Austin." },
    link: "https://www.sterlingacura.com/", layout: "framed", textSide: "right", color: "#0d3b78",
    note: "Their card has no offer. Car dealers often have ad rules, so get their wording approved." },
  { id: "bby-technologies", name: "BBY Technologies", picture: art("template-tech"), business: "BBY Technologies",
    offer: { en: "Simple tech help for small business", es: "Ayuda técnica simple para tu negocio" },
    detail: { en: "Wi-Fi, networks, security and websites.", es: "Wi-Fi, redes, seguridad y sitios web." },
    link: "https://bbytechnologies.com/", layout: "side", textSide: "left", color: "#0d3b78",
    note: "Their card has no offer, so this uses what they do." },
];

const reusable = (t: Omit<AdTemplate, "business" | "link" | "example">): AdTemplate => ({ ...t, business: "", link: "", example: true });

export const AD_TEMPLATES: AdTemplate[] = [
  reusable({ id: "restaurant", name: "Restaurant", picture: art("template-burger"),
    offer: { en: "10% off your first order", es: "10% menos en tu primer pedido" },
    detail: { en: "Show this offer when you order.", es: "Muestra esta oferta al ordenar." },
    layout: "side", textSide: "right", color: "#14171c" }),
  reusable({ id: "tacos", name: "Taco shop", picture: art("sample-taco"), video: "/ads/sample-taco.mp4",
    offer: { en: "Free drink with 3 tacos", es: "Bebida gratis con 3 tacos" },
    detail: { en: "Show this offer when you order.", es: "Muestra esta oferta al ordenar." },
    layout: "side", textSide: "right", color: "#7a2a14" }),
  reusable({ id: "dining", name: "Dinner out", picture: art("template-farm"),
    offer: { en: "Free dessert with dinner", es: "Postre gratis con tu cena" },
    detail: { en: "Reserve a table online.", es: "Reserva una mesa en línea." },
    layout: "side", textSide: "right", color: "#7d1c38" }),
  reusable({ id: "barber", name: "Barber or salon", picture: art("sample-barber"),
    offer: { en: "$5 off your first cut", es: "$5 menos en tu primer corte" },
    detail: { en: "New customers. Walk-ins welcome.", es: "Clientes nuevos. Sin cita." },
    layout: "full", textSide: "left", color: "#0b3a43" }),
  reusable({ id: "car-wash", name: "Car wash", picture: art("sample-car-wash"),
    offer: { en: "Half-price wash on Tuesdays", es: "Lavado a mitad de precio los martes" },
    detail: { en: "Any wash package.", es: "Cualquier paquete de lavado." },
    layout: "framed", textSide: "right", color: "#0d3b78" }),
  reusable({ id: "auto", name: "Cars and repair", picture: art("template-car"),
    offer: { en: "Free brake check this month", es: "Revisión de frenos gratis este mes" },
    detail: { en: "Book online or stop by.", es: "Reserva en línea o visítanos." },
    layout: "framed", textSide: "right", color: "#0d3b78" }),
  reusable({ id: "services", name: "Tech or services", picture: art("template-tech"),
    offer: { en: "Free first consultation", es: "Primera consulta gratis" },
    detail: { en: "For homes and small businesses.", es: "Para hogares y negocios pequeños." },
    layout: "side", textSide: "left", color: "#0d3b78" }),
  reusable({ id: "shop", name: "Any local shop", picture: art("template-shop"),
    offer: { en: "10% off for our neighbors", es: "10% de descuento para vecinos" },
    detail: { en: "Show this offer in the store.", es: "Muestra esta oferta en la tienda." },
    layout: "side", textSide: "right", color: "#0b3a43" }),
];
