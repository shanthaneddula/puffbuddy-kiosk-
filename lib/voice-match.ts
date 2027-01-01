/* Turn what Safari heard into a search that finds something.
   Pure logic, no React: brand names are invented words, so speech
   recognition often returns a sound-alike ("gig bar", "50 bar"). */
import { EMPTY_FILTERS, searchGroups, type ExploreFilters, type ExploreSku,
  type FlavorGroup } from "@/components/kiosk/explore-search";
import { translate, type Lang } from "@/lib/i18n";
import { plain, spanishQuery } from "@/lib/flavor-es";

const SOUNDS: [RegExp, string][] = [
  [/\b(gig|gic|geeks?|kick|keep|guik|gik|quick|greek) ?(bar|bars|var)\b/g, "geek bar"],
  [/\b(los|loss|lost|last|laws) ?(mary|marry|merry|meri|mari|maria)\b/g, "lost mary"],
  [/\b(fogger|foggers|forger|folder|folger|foguer|foger|voger|fogar)\b/g, "foger"],
  [/\b(50|fifty|fifti|fiti) ?(bar|bars|var)\b/g, "fifty bar"],
  [/\b(ollie|oh lit|all it|all lit|olid|o lit)\b/g, "olit"],
  [/\b(hooka lit|hookah lit|hook a lit|hukalit|jucalit)\b/g, "hookalit"],
  [/\b(t y n|tyne|t yn)\b/g, "tyn"],
  [/\b(nicks|nix|nico|nick|nic) ?(o ?)?(dine|dyne|dean|din)\b/g, "nixodine"],
  [/\b(five|cinco) percent\b/g, "5%"], [/\b(two|to) percent\b/g, "2%"],
  [/\bzero percent\b/g, "0%"], [/\b(\d+) percent\b/g, "$1%"],
  [/\b(?:(?:no|zero|without) nicotine|(?:nicotine|nic) ?free|(?:libre de|sin|cero) nicotina)\b/g, "0%"], [/\bnicotine\b/g, " "],
];
const FILLER = new Set(("show me find search for i want a an the do you have please looking some any got can get " +
  "vape vapes flavor flavors flavour something with uh um").split(" "));

export function cleanSpoken(text: string, lang: Lang): string {
  let q = plain(text);
  for (const [re, to] of SOUNDS) q = q.replace(re, to);
  q = q.replace(/\s+/g, " ").trim();
  if (lang === "es") return spanishQuery(q);
  return q.split(" ").filter((w) => !FILLER.has(w)).join(" ") || q;
}

const distance = (a: string, b: string): number => {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++)
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  return prev[b.length];
};
const alike = (a: string, b: string): number => 1 - distance(a, b) / Math.max(a.length, b.length, 1);

export interface SpokenSearch {
  /** Text to put in the search box. */
  query: string;
  /** Set when the shown search differs from what was heard. */
  heard: string | null;
  /** True when the current brand/mood/strength filters hid every match. */
  clearFilters: boolean;
}

/** Search changes share one live region. Either notice may occur independently. */
export function voiceMessage(found: SpokenSearch, lang: Lang): string {
  const messages: string[] = [];
  if (found.heard) messages.push(translate(lang, "Heard “{heard}” — showing {shown}.",
    { heard: found.heard, shown: found.query }));
  if (found.clearFilters) messages.push(translate(lang, "Cleared filters to show results."));
  return messages.join(" ");
}

export function resolveSpoken<T extends ExploreSku>(
  alternatives: string[], groups: FlavorGroup<T>[], filters: ExploreFilters, lang: Lang,
): SpokenSearch | null {
  const said = alternatives.map((a) => a.trim()).filter(Boolean);
  if (!said.length) return null;
  const cleaned = said.map((s) => cleanSpoken(s, lang));
  // Real spelling of anything we may show back: "geek bar" -> "Geek Bar"
  const names = new Map<string, string>();
  for (const g of groups) for (const n of [...(g.searchPhrases ?? []), g.flavorName, g.series, g.brand]) names.set(plain(n), n);
  const proper = (q: string): string => names.get(q) ?? q;
  const find = (q: string) =>
    searchGroups(groups, q, filters).length ? { clearFilters: false }
      : searchGroups(groups, q, EMPTY_FILTERS).length ? { clearFilters: true } : null;
  for (let i = 0; i < cleaned.length; i++) {
    // An empty search would match the whole catalog
    const hit = cleaned[i] ? find(cleaned[i]) : null;
    if (!hit) continue;
    // Keep the customer's own words when they already work as typed text
    const asSaid = said[i].replace(/[.,!?¿¡]+/g, "").trim();
    const same = plain(asSaid) === cleaned[i] || (lang === "es" && spanishQuery(asSaid) === cleaned[i]);
    return { ...hit, query: names.get(same ? plain(asSaid) : cleaned[i]) ?? (same ? asSaid : cleaned[i]),
      heard: i > 0 || !(same || plain(asSaid).includes(cleaned[i])) ? said[i] : null };
  }
  // Nothing matched: swap the closest-sounding stretch for a real name.
  // Keep a nicotine-free request nicotine-free in every fallback.
  const noNicotine = cleaned[0].split(" ").includes("0%");
  let best = { score: 0, query: "", index: 0 };
  for (const [index, text] of cleaned.entries()) {
    const w = text.split(" ");
    for (let n = 1; n <= Math.min(4, w.length); n++) for (let s = 0; s + n <= w.length; s++) {
      const part = w.slice(s, s + n).join("");
      if (part.length < 5) continue;
      for (const name of names.keys()) {
        const target = name.replace(/ /g, "");
        if (Math.abs(target.length - part.length) > 3) continue;
        const score = alike(part, target) * (.7 + .3 * n / w.length);
        if (score > best.score) best = { score, query: name, index };
      }
    }
  }
  if (best.score >= .68) {
    const keepZero = noNicotine || cleaned[best.index].split(" ").includes("0%");
    const similar = keepZero ? "0% " + best.query : best.query;
    const query = lang === "es" ? spanishQuery(similar) : similar;
    const hit = find(query);
    if (hit) return { ...hit, query: keepZero ? "0% " + proper(best.query) : proper(best.query), heard: said[best.index] };
  }
  return { query: noNicotine ? cleaned[0] : said[0], heard: null, clearFilters: false };
}
