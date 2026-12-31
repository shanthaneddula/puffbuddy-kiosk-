/* Screen 3 Explore — pure search / grouping / ranking logic (2026-12-16).
   No React imports: unit-testable in plain node. Implements the product
   schema rule "flavor = tile, variant = strength stocked": one tile per
   brand+series+flavor, strengths become chips on the tile.
   Strength options are VERIFIED strengths only (owner correction
   2026-12-16): 5% · 2% · 0% · Nixodine · Hookah (DTL).
   Source wording (Reddy 2026-12-20): Geek Bar + Foger pct-0 are
   labeled 0% nicotine; no published product source says
   "no nicotine", so there is no separate Nicotine-free chip
   (Nixodine stays its own formula). */

export interface ExploreSku {
  id: string;
  brand: string;
  series: string;
  flavor_name: string;
  draw_style: string;
  nicotine_pct: number;
  flavor_family: string;
  secondary_note: string;
  cooling_level: number;
  sweetness_level: number;
  sourness_level: number;
  profile_source: string;
  in_stock: boolean;
  price: number | null;
  is_active: boolean;
  formula?: string;
  format?: string;
  image_url?: string;
  card_image_url?: string;
  max_puffs?: number | null;
}

export type StrengthFilter =
  | "5%" | "2%" | "0.35%" | "0%" | "Nixodine" | "Hookah";
export const STRENGTH_FILTERS: StrengthFilter[] = [
  "5%", "2%", "0.35%", "0%", "Nixodine", "Hookah",
];
/** Plain-language sublabel under each strength filter pill. */
export const STRENGTH_SUBLABELS: Record<StrengthFilter, string> = {
  "5%": "nicotine", "2%": "low nicotine", "0.35%": "hookah strength",
  "0%": "zero nicotine", "Nixodine": "no nicotine · alternative formula",
  "Hookah": "DTL shisha style",
};
/** Customer-facing family name (internal "Fruit" reads "Fruity"). */
export const familyLabel = (family: string): string =>
  family === "Fruit" ? "Fruity" : family;

export type MoodId = "extra-icy" | "fruity" | "sweet-dessert" | "mint-menthol" | "hookah" | "devices";
export const MOODS: { id: MoodId; label: string; sub: string; examples: string }[] = [
  { id: "extra-icy", label: "Extra Icy", sub: "Maximum chill", examples: "Freeze · Ice · Cool hits" },
  { id: "fruity", label: "Fruity", sub: "Bright & juicy", examples: "Berry · Mango · Peach" },
  { id: "sweet-dessert", label: "Sweet & Dessert", sub: "Rich and cozy", examples: "Cake · Cream · Candy" },
  { id: "mint-menthol", label: "Mint / Menthol", sub: "Clean and cool", examples: "Mint · Menthol · Spearmint" },
  { id: "hookah", label: "Hookah DTL", sub: "Shisha style", examples: "Shisha · Herbal" },
  { id: "devices", label: "Devices/Accessories", sub: "Batteries and devices", examples: "Replacement batteries" },
];

/** Quick flavor words in the filter window. */
export const FAMILY_CHIPS = ["Berry", "Mango", "Mint", "Watermelon", "Blue Razz", "Peach", "Strawberry", "Ice"];

export const BRAND_CARDS = ["Geek Bar", "Lost Mary", "Foger", "Fifty Bar", "Olit Hookalit", "TYN"];

export interface ExploreFilters {
  strength: StrengthFilter | null;
  brand: string | null;
  series: string | null;
  mood: MoodId | null;
}
export const EMPTY_FILTERS: ExploreFilters =
  { strength: null, brand: null, series: null, mood: null };
export const activeFilterCount = (f: ExploreFilters): number =>
  (f.strength ? 1 : 0) + (f.brand ? 1 : 0) + (f.series ? 1 : 0) + (f.mood ? 1 : 0);

export interface FlavorGroup<T extends ExploreSku = ExploreSku> {
  key: string;
  brand: string;
  series: string;
  flavorName: string;
  family: string;
  secondaryNote: string;
  cooling: number;
  sweetness: number;
  sourness: number;
  profileSource: string;
  imageUrl?: string;
  /** Extra names customers may use (Spanish helper line), plain text. */
  searchPhrases?: string[];
  variants: T[];
}

const isHookahSku = (p: ExploreSku): boolean => p.draw_style !== "MTL";
const isNixodine = (p: ExploreSku): boolean => p.formula === "nixodine";

/** Display label for one variant's strength. Nixodine never gets a fake %. */
export function strengthLabel(p: ExploreSku): string {
  if (p.format === "battery") return "Battery";
  if (isNixodine(p)) return "Nixodine";
  return `${p.nicotine_pct}%`;
}

export function iceLabel(cooling: number): string {
  if (cooling >= 3) return "Extra icy";
  if (cooling === 2) return "Icy";
  if (cooling === 1) return "Light";
  return "No ice";
}

export function matchesStrength(p: ExploreSku, s: StrengthFilter): boolean {
  if (p.format === "battery") return false;
  switch (s) {
    case "5%": return !isNixodine(p) && p.nicotine_pct === 5;
    case "2%": return !isNixodine(p) && p.nicotine_pct === 2;
    case "0.35%": return !isNixodine(p) && Math.abs(p.nicotine_pct - 0.35) < 0.001;
    case "0%": return !isNixodine(p) && p.nicotine_pct === 0;
    case "Nixodine": return isNixodine(p);
    case "Hookah": return isHookahSku(p);
  }
}

export function matchesMood(p: ExploreSku, mood: MoodId): boolean {
  if (p.format === "battery" || mood === "devices") return p.format === "battery" && mood === "devices";
  switch (mood) {
    case "extra-icy":
      // Mood grouping (not a score): manufacturer cooling when present,
      // else icy/mint words in name/family. Meters stay score-only.
      return p.cooling_level >= 2 ||
        /\b(ice|icy|freeze|frozen|mint|menthol|cool)\b/i.test(
          `${p.flavor_name} ${p.flavor_family}`);
    case "fruity": return p.flavor_family === "Fruit";
    case "sweet-dessert":
      return p.sweetness_level >= 2 || p.flavor_family === "Dessert/Cereal/Cream";
    case "mint-menthol":
      // Flavor mood grouping (not a score): mint family or mint words
      // in the flavor name. Strength (0%/2%/Nixodine) is a Filter, not
      // a mood (Reddy 2026-12-19).
      return p.flavor_family === "Mint/Menthol" ||
        /\b(mint|menthol|spearmint|wintergreen)\b/i.test(p.flavor_name);
    case "hookah": return isHookahSku(p);
  }
}

/* Variant chip order: strongest first, Nixodine last. */
const variantRank = (p: ExploreSku): number =>
  isNixodine(p) ? -1 : p.nicotine_pct;

/** One tile per brand+series+flavor; variants sorted for chips. */
export function groupFlavors<T extends ExploreSku>(skus: T[]): FlavorGroup<T>[] {
  const map = new Map<string, FlavorGroup<T>>();
  for (const p of skus) {
    if (!p.is_active) continue;
    const key = `${p.brand}|${p.series}|${p.flavor_name}`.toLowerCase();
    const existing = map.get(key);
    if (existing) {
      existing.variants.push(p);
      if (!existing.imageUrl && (p.card_image_url||p.image_url)) existing.imageUrl = p.card_image_url||p.image_url;
    } else {
      map.set(key, {
        key, brand: p.brand, series: p.series, flavorName: p.flavor_name,
        family: p.flavor_family, secondaryNote: p.secondary_note,
        cooling: p.cooling_level, sweetness: p.sweetness_level,
        sourness: p.sourness_level, profileSource: p.profile_source,
        imageUrl: p.card_image_url||p.image_url, variants: [p],
      });
    }
  }
  for (const g of map.values())
    g.variants.sort((a, b) => variantRank(b) - variantRank(a)
      || (a.format === "pod_kit" ? 0 : a.format === "pod_refill" ? 1 : 0)
       - (b.format === "pod_kit" ? 0 : b.format === "pod_refill" ? 1 : 0));
  return [...map.values()];
}

/* ---- Query parsing: customer words -> catalog meaning ---- */
export interface ParsedQuery {
  terms: string[];
  strength: StrengthFilter | null;
  hookahOnly: boolean;
  minCooling: number;
  minSweetness: number;
  /** Taste words as said: a flavor named "Frozen …" or "Sweet …"
      matches them even when it has no published score. */
  tasteWords: string[];
}

const TERM_ALIASES: Record<string, string> = {
  razz: "raspberry",
  raz: "raspberry",
};

export function parseQuery(raw: string): ParsedQuery {
  let q = ` ${raw.toLowerCase().trim().replace(/\s+/g, " ")} `;
  const parsed: ParsedQuery = {
    terms: [], strength: null, hookahOnly: false, minCooling: 0, minSweetness: 0,
    tasteWords: [],
  };
  const takePhrase = (phrase: string, apply: () => void): void => {
    if (q.includes(` ${phrase} `)) { apply(); q = q.split(` ${phrase} `).join(" "); }
  };
  takePhrase("no nic", () => { parsed.strength = "0%"; });
  takePhrase("nicotine free", () => { parsed.strength = "0%"; });
  takePhrase("nicotine-free", () => { parsed.strength = "0%"; });
  takePhrase("zero nic", () => { parsed.strength = "0%"; });

  for (const token of q.trim().split(" ").filter(Boolean)) {
    if (token === "50mg" || token === "50") { parsed.strength = "5%"; continue; }
    if (token === "20mg" || token === "20") { parsed.strength = "2%"; continue; }
    if (token === "5%" || token === "5") { parsed.strength = "5%"; continue; }
    if (token === "2%" || token === "2") { parsed.strength = "2%"; continue; }
    if (token === "0%" || token === "0" || token === "zero") {
      parsed.strength = "0%"; continue;
    }
    if (token === "nixodine") { parsed.strength = "Nixodine"; continue; }
    if (token === "shisha" || token === "hookah" || token === "dtl") {
      parsed.hookahOnly = true; continue;
    }
    if (token === "cold" || token === "freeze" || token === "icy" || token === "frozen") {
      parsed.minCooling = Math.max(parsed.minCooling, 2);
      parsed.tasteWords.push(token); continue;
    }
    if (token === "sweet") {
      parsed.minSweetness = Math.max(parsed.minSweetness, 2);
      parsed.tasteWords.push(token); continue;
    }
    parsed.terms.push(TERM_ALIASES[token] ?? token);
  }
  return parsed;
}

/* One-edit tolerance (insert/delete/substitute/transpose-lite via sub). */
export function withinOneEdit(a: string, b: string): boolean {
  if (a === b) return true;
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < la && j < lb) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (la > lb) i++;
    else if (lb > la) j++;
    else { i++; j++; }
  }
  return edits + (la - i) + (lb - j) <= 1;
}

const words = (s: string): string[] =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .split(/[^a-z0-9]+/).filter(Boolean);

/* Score one term against a group; -1 = no match.
   exact flavor > starts-with > whole word > brand/series > tag/note. */
function termScore<T extends ExploreSku>(g: FlavorGroup<T>, term: string): number {
  const flavor = g.flavorName.toLowerCase();
  const flavorWords = words(g.flavorName);
  if (flavor === term) return 100;
  if (flavor.startsWith(term)) return 90;
  if (flavorWords.includes(term)) return 80;
  if (flavorWords.some((w) => w.startsWith(term))) return 70;
  if (flavor.includes(term)) return 60;
  const extra = (g.searchPhrases ?? []).flatMap(words);
  if (extra.includes(term)) return 78;
  if (extra.some((w) => w.startsWith(term))) return 65;
  const brandSeries = [...words(g.brand), ...words(g.series)];
  if (brandSeries.includes(term)) return 50;
  if (brandSeries.some((w) => w.startsWith(term))) return 45;
  const tags = [...words(g.family), ...words(g.secondaryNote)];
  if (tags.includes(term)) return 40;
  if (tags.some((w) => w.startsWith(term) || w.includes(term))) return 35;
  /* Forgiving spelling on flavor/brand words, longer terms only so a
     single letter never floods the screen with fuzzy matches. */
  if (term.length >= 4) {
    if ([...flavorWords, ...extra].some((w) => withinOneEdit(term, w))) return 55;
    if (brandSeries.some((w) => withinOneEdit(term, w))) return 38;
    if (tags.some((w) => withinOneEdit(term, w))) return 30;
  }
  return -1;
}

export interface SearchHit<T extends ExploreSku = ExploreSku> {
  group: FlavorGroup<T>;
  score: number;
  /** Variants passing strength/mood/query predicates (chip selection pool). */
  matchedVariants: T[];
}

function variantPasses<T extends ExploreSku>(
  p: T, filters: ExploreFilters, parsed: ParsedQuery,
): boolean {
  if (filters.brand && p.brand !== filters.brand) return false;
  if (filters.series && p.series !== filters.series) return false;
  if (filters.strength && !matchesStrength(p, filters.strength)) return false;
  if (filters.mood && !matchesMood(p, filters.mood)) return false;
  if (parsed.strength && !matchesStrength(p, parsed.strength)) return false;
  if (parsed.hookahOnly && !isHookahSku(p)) return false;
  if (parsed.minCooling > 0 && p.cooling_level < parsed.minCooling) return false;
  if (parsed.minSweetness > 0 && p.sweetness_level < parsed.minSweetness) return false;
  return true;
}

/** Ranked search over flavor groups. Empty query + no filters = all groups. */
export function searchGroups<T extends ExploreSku>(
  groups: FlavorGroup<T>[], rawQuery: string, filters: ExploreFilters,
): SearchHit<T>[] {
  const parsed = parseQuery(rawQuery);
  const named: ParsedQuery = { ...parsed, minCooling: 0, minSweetness: 0 };
  const hits: SearchHit<T>[] = [];
  for (const g of groups) {
    const inName = parsed.tasteWords.length > 0 &&
      parsed.tasteWords.every((w) => words(g.flavorName).includes(w));
    const matchedVariants = g.variants.filter((p) =>
      variantPasses(p, filters, inName ? named : parsed));
    if (matchedVariants.length === 0) continue;
    let score = 0;
    let ok = true;
    for (const term of parsed.terms) {
      const s = termScore(g, term);
      if (s < 0) { ok = false; break; }
      score += s;
    }
    if (!ok) continue;
    /* Whole-query exact/starts-with on the flavor name wins ties. */
    const q = rawQuery.trim().toLowerCase();
    if (q && g.flavorName.toLowerCase() === q) score += 50;
    else if (q && g.flavorName.toLowerCase().startsWith(q)) score += 25;
    hits.push({ group: g, score, matchedVariants });
  }
  hits.sort((a, b) =>
    b.score - a.score ||
    a.group.flavorName.localeCompare(b.group.flavorName) ||
    a.group.brand.localeCompare(b.group.brand));
  return hits;
}

/** Brand-diverse first screen: keep the top hit, then prefer brands not
    yet shown within the visible capacity; the rest keep ranked order. */
export function diversifyFirstScreen<T extends ExploreSku>(
  hits: SearchHit<T>[], capacity: number,
): SearchHit<T>[] {
  if (hits.length <= capacity || capacity <= 0) return hits;
  const picked: SearchHit<T>[] = [];
  const seenBrands = new Set<string>();
  const rest: SearchHit<T>[] = [];
  for (const hit of hits) {
    if (picked.length < capacity &&
        (picked.length === 0 || !seenBrands.has(hit.group.brand))) {
      picked.push(hit);
      seenBrands.add(hit.group.brand);
    } else {
      rest.push(hit);
    }
  }
  while (picked.length < capacity && rest.length > 0) picked.push(rest.shift()!);
  return [...picked, ...rest];
}

/** Tile capacity per choosable row setting (board: 2 rows x 5 = 10). */
export function capacityForRows(rows: number): number {
  /* 5 columns: 1 row = 5 tiles, 2 rows = 10, full grid. */
  if (rows <= 1) return 5;
  if (rows === 2) return 10;
  return 17;
}
export function columnsForRows(rows: number): number {
  return rows >= 3 ? 6 : 5;
}

/** Overflow pill text, only when results exceed visible capacity. */
export function overflowLabel(visible: number, total: number): string | null {
  return total > visible ? `${visible} of ${total}` : null;
}

export interface FilterCounts {
  strength: Record<StrengthFilter, number>;
  brand: Record<string, number>;
  mood: Record<MoodId, number>;
}

/** Live counts: groups that would match if that option were selected,
    holding the query and the other filter groups as they are. */
export function filterCounts<T extends ExploreSku>(
  groups: FlavorGroup<T>[], rawQuery: string, filters: ExploreFilters,
): FilterCounts {
  const count = (f: ExploreFilters): number =>
    searchGroups(groups, rawQuery, f).length;
  const strength = {} as Record<StrengthFilter, number>;
  for (const s of STRENGTH_FILTERS)
    strength[s] = count({ ...filters, strength: s });
  const brand: Record<string, number> = {};
  for (const b of [...new Set(groups.map((g) => g.brand))].sort())
    brand[b] = count({ ...filters, brand: b });
  const mood = {} as Record<MoodId, number>;
  for (const m of MOODS) mood[m.id] = count({ ...filters, mood: m.id });
  return { strength, brand, mood };
}

/** If a query term only matched via one-edit spelling tolerance, report
    the likely intended word so the UI can say so (never rewrites query). */
export function searchCorrection<T extends ExploreSku>(
  groups: FlavorGroup<T>[], rawQuery: string,
): { from: string; to: string } | null {
  const { terms } = parseQuery(rawQuery);
  const vocab = new Set<string>();
  for (const g of groups) {
    for (const w of [...words(g.flavorName), ...words(g.brand), ...words(g.series)])
      if (w.length >= 4) vocab.add(w);
  }
  for (const term of terms) {
    if (term.length < 4) continue;
    let exactOrPrefix = false;
    let corrected: string | null = null;
    for (const w of vocab) {
      if (w === term || w.startsWith(term) || term.startsWith(w)) { exactOrPrefix = true; break; }
      if (!corrected && withinOneEdit(term, w)) corrected = w;
    }
    if (!exactOrPrefix && corrected) return { from: term, to: corrected };
  }
  return null;
}
