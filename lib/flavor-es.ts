/* Spanish helper line for English flavor names. The box says "Watermelon
   Ice", so tiles keep that name and show this underneath. Built only from
   words we know: invented names ("Meta Moon") get no line, never a guess. */

/** Lowercase, no accents, words only: what search and speech compare. */
export const plain = (s: string): string =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/\.(?!\d)/g, " ").replace(/[^a-z0-9%.]+/g, " ").trim();

// Things that lead the phrase: "Strawberry Cupcake" -> "Pastelito de fresa"
const LEAD: Record<string, string> = {
  "ice cream": "Helado", "cotton candy": "Algodón de azúcar", "bubble gum": "Chicle", bubblegum: "Chicle",
  "funnel cake": "Funnel cake", "pound cake": "Panqué", shortcake: "Pastel", cake: "Pastel", cupcake: "Pastelito",
  slush: "Granizado", slushie: "Granizado", lemonade: "Limonada", limeade: "Limonada", punch: "Ponche",
  "freezer jam": "Mermelada", jam: "Mermelada", pie: "Tarta", cobbler: "Cobbler", donut: "Dona", yogurt: "Yogur", custard: "Natilla",
  sherbet: "Sorbete", smoothie: "Licuado", strudel: "Strudel", churro: "Churro", cream: "Crema",
};
const WORDS: Record<string, string> = {
  "blue razz": "frambuesa azul", "blue raspberry": "frambuesa azul", "blue sour raspberry": "frambuesa azul",
  razz: "frambuesa", raspberry: "frambuesa", "green apple": "manzana verde", "white peach": "durazno blanco",
  "white cherry": "cereza blanca", "pink lemonade": "limonada rosa", "mint lemonade": "limonada con menta",
  "dragon fruit": "pitahaya", "sweet tea": "té dulce", "salted caramel": "caramelo salado",
  "cookies and cream": "galletas con crema", "cookie butter": "crema de galleta", "cafe mocha": "café moca",
  "tres leches": "tres leches", "red velvet": "terciopelo rojo", "gummy bear": "ositos de goma",
  "white gummy": "gomitas blancas", "cool mint": "menta fresca", "sweet mint": "menta dulce",
  "triple berry": "frutos rojos", "mixed berry": "frutos rojos", "passion fruit": "maracuyá",
  strawberry: "fresa", watermelon: "sandía", blueberry: "arándano azul", blackberry: "zarzamora",
  cranberry: "arándano rojo", cranapple: "arándano rojo y manzana", grape: "uva", grapple: "uva y manzana",
  peach: "durazno", pear: "pera", apple: "manzana", cherry: "cereza", orange: "naranja", lemon: "limón",
  limoncello: "limoncello", limon: "limón", lime: "lima", pineapple: "piña", pina: "piña", mango: "mango",
  kiwi: "kiwi", banana: "plátano", strawnana: "fresa y plátano", strawmelon: "fresa y sandía",
  coconut: "coco", melon: "melón", lychee: "lichi", passion: "maracuyá", grapefruit: "toronja",
  cucumber: "pepino", pom: "granada", berry: "frutos rojos", berries: "frutos rojos",
  wildberry: "frutos del bosque", honeyberry: "frutos rojos con miel", tropical: "frutas tropicales",
  citrus: "cítricos", mint: "menta", spearmint: "hierbabuena", wintergreen: "menta wintergreen",
  menthol: "mentol", vanilla: "vainilla", chocolate: "chocolate", coffee: "café", caramel: "caramelo",
  cinnamon: "canela", maple: "maple", cola: "cola", cereal: "cereal", milk: "leche", cookie: "galleta",
  tobacco: "tabaco", rainbow: "arcoíris", gum: "chicle",
};
const ICE = new Set(["ice", "iced", "icy", "frozen", "freeze", "freezer"]);
const PHRASES = [...Object.keys(LEAD), ...Object.keys(WORDS)]
  .sort((a, b) => b.split(" ").length - a.split(" ").length);

export function flavorEs(name: string): string | null {
  const w = plain(name.replace(/\(.*?\)/g, " ")).split(" ");
  let lead = "", ice = false, sour = false;
  const parts: string[] = [];
  for (let i = 0; i < w.length;) {
    const hit = PHRASES.find((p) => p === w.slice(i, i + p.split(" ").length).join(" "));
    if (hit) {
      if (hit.includes("sour")) sour = true;
      if (LEAD[hit]) { if (lead) parts.push(lead.toLowerCase()); lead = LEAD[hit]; }
      else if (!parts.includes(WORDS[hit])) parts.push(WORDS[hit]);
      i += hit.split(" ").length;
      continue;
    }
    if (ICE.has(w[i])) ice = true;
    if (w[i] === "sour") sour = true;
    i++;
  }
  if (!parts.length && !lead) return null;
  const last = parts[parts.length - 1] ?? "";
  // A part that already holds "y" keeps commas readable; "y" -> "e" before an i sound
  const list = parts.length < 2 ? last
    : `${parts.slice(0, -1).join(", ")} ${/^h?i(?!e)/.test(last) ? "e" : "y"} ${last}`;
  const text = `${lead ? (list ? `${lead} de ${list}` : lead) : list}${ice ? " con hielo" : ""}${sour ? " · ácido" : ""}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Other everyday words for the same flavor, mapped to the word used above
const SAME: Record<string, string> = {
  melocoton: "durazno", banana: "platano", banano: "platano", guineo: "platano", frutilla: "fresa",
  fresas: "fresa", ananas: "pina", mora: "zarzamora", moras: "frutos rojos", pomelo: "toronja",
  yerbabuena: "hierbabuena", helada: "hielo", helado: "hielo", congelada: "hielo", congelado: "hielo", heladas: "hielo",
  mentolado: "mentol", cafeteria: "cafe", acida: "acido", agrio: "acido", agria: "acido", patilla: "sandia",
  parchita: "maracuya", uvas: "uva", cerezas: "cereza", manzanas: "manzana", tabaco: "tabaco",
  marca: "", sabor: "", sabores: "", quiero: "", busca: "", buscar: "", busco: "", tienes: "", tienen: "",
  hay: "", dame: "", muestrame: "", ver: "", de: "", del: "", con: "", y: "", e: "", el: "", la: "", los: "", las: "",
  un: "", una: "", algo: "", por: "", favor: "", vape: "", vapes: "", vapeador: "", nicotina: "",
};
/** Spanish search text -> plain words that match flavorEs() and brands. */
export function spanishQuery(raw: string): string {
  let q = ` ${plain(raw)} `
    .replace(/ (sin|cero|zero) nicotina /g, " 0% ").replace(/ baja nicotina /g, " 2% ").replace(/ por ciento /g, "% ")
    .replace(/ (\w*) helado de /g, " $1 heladocrema ").replace(/^ helado de /, " heladocrema ")
    .replace(/ (\d+) ?% /g, " $1% ");
  const spoken: Record<string, string> = { cinco: "5", dos: "2", cero: "0" };
  q = q.replace(/ (cinco|dos|cero)% /g, (_, n: string) => ` ${spoken[n]}% `);
  const kept = q.trim().split(" ").map((t) => t === "heladocrema" ? "helado" : Object.hasOwn(SAME, t) ? SAME[t] : t)
    .filter(Boolean).join(" ");
  // "los" and friends are only filler when something else was said
  return kept || plain(raw);
}
