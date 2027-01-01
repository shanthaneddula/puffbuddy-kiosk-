import { describe, expect, it } from "vitest";
import review from "@/data/review-catalog.json";
import { EMPTY_FILTERS, groupFlavors, searchGroups, searchCorrection, type ExploreSku } from "@/components/kiosk/explore-search";
import { flavorEs, plain, spanishQuery } from "@/lib/flavor-es";
import { translate, translateValue, type Lang } from "@/lib/i18n";
import { cleanSpoken, resolveSpoken, voiceMessage } from "@/lib/voice-match";

type Row = { id: number; brand: string; series: string; name: string; short: string | null; strengths: string[] };
const sku = (r: Pick<Row, "brand" | "series" | "name"> & { id: string | number; short?: string | null; pct?: number }): ExploreSku => ({
  id: String(r.id), brand: r.brand, series: r.series, flavor_name: r.name, draw_style: "MTL",
  nicotine_pct: r.pct ?? 5, flavor_family: "Fruit", secondary_note: (r.short ?? "").slice(0, 90),
  cooling_level: -1, sweetness_level: -1, sourness_level: -1, profile_source: "official_brand",
  in_stock: true, price: null, is_active: true,
});
const skus = [
  ...(review as unknown as Row[]).map((r) => sku(r)),
  sku({ id: "g", brand: "Geek Bar", series: "Pulse X", name: "Miami Mint" }),
  sku({ id: "g0", brand: "Geek Bar", series: "Pulse", name: "Blue Razz Ice", pct: 0 }),
  sku({ id: "l", brand: "Lost Mary", series: "MT35000 Turbo", name: "Baja Splash" }),
  sku({ id: "o", brand: "Olit Hookalit", series: "Pro 60K", name: "Love 66" }),
  sku({ id: "t", brand: "TYN", series: "Pro", name: "Grape Ice" }),
];
const en = groupFlavors(skus);
const es = en.map((g) => { const f = flavorEs(g.flavorName); return f ? { ...g, searchPhrases: [plain(f)] } : g; });
const groupsFor = (lang: Lang) => lang === "es" ? es : en;
const show = (lang: Lang, ...heard: string[]) => {
  const found = resolveSpoken(heard, groupsFor(lang), EMPTY_FILTERS, lang)!;
  const q = lang === "es" ? spanishQuery(found.query) : found.query;
  return { ...found, hits: searchGroups(groupsFor(lang), q, EMPTY_FILTERS).map((h) => h.group) };
};

describe("spoken brand names", () => {
  it.each([
    ["en", "Geek Bar", "Geek Bar"], ["en", "gig bar", "Geek Bar"], ["en", "Greek bar.", "Geek Bar"],
    ["en", "Los Mary", "Lost Mary"], ["en", "lost marry", "Lost Mary"], ["en", "folder", "Foger"],
    ["en", "50 bar", "Fifty Bar"], ["en", "Fifty Bar", "Fifty Bar"], ["en", "T Y N", "TYN"],
    ["en", "all it hookah lit", "Olit Hookalit"], ["en", "show me Lost Mary vapes", "Lost Mary"],
    ["es", "guik bar", "Geek Bar"], ["es", "los meri", "Lost Mary"], ["es", "quiero foguer", "Foger"],
    ["es", "fifti bar", "Fifty Bar"],
  ] as [Lang, string, string][])("%s: %s -> %s", (lang, heard, brand) => {
    const { hits } = show(lang, heard);
    expect(hits.length).toBeGreaterThan(0);
    expect(new Set(hits.map((g) => g.brand))).toEqual(new Set([brand]));
  });
});

describe("spoken and typed flavors", () => {
  it.each([
    ["en", "blue razz ice", "Blue Razz Ice"], ["en", "Blue raspberry ice", "Blue Razz Ice"],
    ["en", "watermelon", "Watermelon Ice"], ["en", "peach mango", null],
    ["en", "frozen watermelon", "Frozen Watermelon"], ["en", "sweet mint", "Sweet Mint"], ["en", "icy mint", "Icy Mint"],
    ["es", "sandía", "Watermelon Ice"], ["es", "sandía helada", "Frozen Watermelon"],
    ["es", "Quiero sabor de fresa con plátano", "Strawberry Banana"], ["es", "fresa y banana", "Strawberry Banana"],
    ["es", "frambuesa azul", "Blue Razz Ice"], ["es", "melocotón", "Frozen Peach"],
    ["es", "menta", "Miami Mint"], ["es", "tabaco", "Tobacco"], ["es", "watermelon ice", "Watermelon Ice"],
    ["es", "helado de vainilla", "Vanilla Ice Cream"],
  ] as [Lang, string, string | null][])("%s: %s", (lang, heard, flavor) => {
    const names = show(lang, heard).hits.map((g) => g.flavorName);
    if (flavor) expect(names).toContain(flavor); else expect(names).toEqual([]);
  });
  it("every Spanish line finds its own flavor", () => {
    const missed = en.filter((g) => { const f = flavorEs(g.flavorName);
      return f && !searchGroups(es, spanishQuery(f), EMPTY_FILTERS).some((h) => h.group.key === g.key); });
    expect(missed.map((g) => g.flavorName)).toEqual([]);
  });
  it("finds zero nicotine by voice in both languages", () => {
    for (const [lang, said] of [["en", "zero nicotine"], ["es", "sin nicotina"], ["en", "0% nicotine"]] as [Lang, string][])
      expect(show(lang, said).hits.map((g) => g.key)).toEqual(["geek bar|pulse|blue razz ice"]);
  });
});

describe("voice choices", () => {
  it("uses a later alternative when the first finds nothing, and says so", () => {
    expect(show("en", "zebra lamp", "miami mint")).toMatchObject({ query: "Miami Mint", heard: "miami mint" });
  });
  it("drops filters only when they hide every match", () => {
    const foger = { ...EMPTY_FILTERS, brand: "Foger" };
    expect(resolveSpoken(["geek bar"], en, foger, "en")).toMatchObject({ clearFilters: true });
    expect(resolveSpoken(["cool mint"], en, foger, "en")).toMatchObject({ clearFilters: false });
  });
  it("keeps the words and shows no match for something not sold", () => {
    expect(show("en", "pepperoni pizza")).toMatchObject({ query: "pepperoni pizza", heard: null, hits: [] });
    expect(show("es", "hamburguesa")).toMatchObject({ hits: [] });
  });
  it("does not show the whole catalog when only filler was heard", () => {
    expect(show("en", "nicotine").hits).toEqual([]);
    expect(show("en", "constructor").hits).toEqual([]); expect(show("es", "constructor").query).toBe("constructor");
  });
  it("matches accented catalog names", () => {
    expect(show("en", "chocolate creme").hits.map((g) => g.flavorName)).toContain("Chocolate Crème");
  });
  it("ignores silence", () => expect(resolveSpoken(["  "], en, EMPTY_FILTERS, "en")).toBeNull());
});

describe("Spanish text", () => {
  it("never guesses at invented names", () => {
    for (const n of ["Meta Moon", "Baja Splash", "Blue Rancher", "Polar Ice"]) expect(flavorEs(n)).toBeNull();
    expect(flavorEs("Watermelon Ice")).toBe("Sandía con hielo");
    expect(flavorEs("Strawberry Kiwi")).toBe("Fresa y kiwi");
  });
  it("translates runtime values and leaves names alone", () => {
    expect(translateValue("es", "5% nicotine · Pod kit · 30k")).toBe("5% nicotina · Kit con pod · 30k");
    expect(translateValue("es", "Geek Bar")).toBe("Geek Bar");
    expect(translate("en", "{n} selected", { n: 2 })).toBe("2 selected");
    expect(translate("es", "{n} selected", { n: 2 })).toBe("2 seleccionados");
  });
});

describe("nicotine strength by voice", () => {
  const cases = [
    ["en", "nicotine free"], ["en", "nicotine-free"], ["en", "nic free"], ["en", "no nicotine"],
    ["es", "libre de nicotina"], ["es", "sin nicotina"], ["en", "Nicotine-free."],
  ] as [Lang, string][];

  it.each(cases)("%s: %s shows only 0% products", (lang, said) => {
    expect(cleanSpoken(said, lang)).toBe("0%");
    const { hits } = show(lang, said);
    expect(hits.map((g) => g.key)).toEqual(show("en", "no nicotine").hits.map((g) => g.key));
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.flatMap((g) => g.variants).every((v) => v.nicotine_pct === 0)).toBe(true);
  });

  it("returns no 5% product for nicotine free", () => {
    const freeze = sku({ id: "freeze", brand: "Foger", series: "Bit 35K", name: "Watermelon Freeze", pct: 5 });
    const groups = groupFlavors([...skus, freeze]);
    const found = resolveSpoken(["nicotine free"], groups, EMPTY_FILTERS, "en")!;
    expect(found.query).toBe("0%");
    const variants = searchGroups(groups, found.query, EMPTY_FILTERS).flatMap((h) => h.matchedVariants);
    expect(variants.length).toBeGreaterThan(0);
    expect(variants.some((v) => v.nicotine_pct === 5)).toBe(false);
    expect(variants.every((v) => v.nicotine_pct === 0)).toBe(true);
  });

  it.each(cases)("%s: %s keeps the filter when falling back", (lang, said) => {
    for (const extra of ["bluie", "blue razzz", "zzzzzzz"]) {
      const text = said + " " + extra;
      expect(cleanSpoken(text, lang)).toBe("0% " + extra);
      const { query, hits } = show(lang, text);
      const groups = groupsFor(lang);
      const variants = searchGroups(groups, lang === "es" ? spanishQuery(query) : query, EMPTY_FILTERS)
        .flatMap((h) => h.matchedVariants);
      expect(variants.every((v) => v.nicotine_pct === 0)).toBe(true);
      expect(hits.every((g) => g.variants.some((v) => v.nicotine_pct === 0))).toBe(true);
    }
    expect(resolveSpoken([said + " zzzzzzz"], groupsFor(lang), EMPTY_FILTERS, lang)?.query).toBe("0% zzzzzzz");
  });

  it("finds low nicotine for baja nicotina without matching Baja flavors", () => {
    const groups = groupFlavors([
      ...skus,
      sku({ id: "low", brand: "Geek Bar", series: "Pulse", name: "Blue Razz Ice Low", pct: 2 }),
      sku({ id: "baja", brand: "Foger", series: "Bit 35K", name: "Baja Mango", pct: 5 }),
    ]);
    const found = resolveSpoken(["baja nicotina"], groups, EMPTY_FILTERS, "es")!;
    const hits = searchGroups(groups, spanishQuery(found.query), EMPTY_FILTERS);
    expect(hits.map((h) => h.group.flavorName)).toEqual(["Blue Razz Ice Low"]);
    expect(spanishQuery("baja nicotina")).toBe("2%");
    expect(spanishQuery("baja")).toBe("baja");
  });
});

describe("catalog search regressions", () => {
  it("returns the same ordered Fruity tiles for Blue Razz and Spanish voice or text", () => {
    const english = groupFlavors([
      sku({ id: 1, brand: "Example", series: "A", name: "Rocket Pop", short: "Blue raspberry" }),
      sku({ id: 2, brand: "Example", series: "A", name: "Blue Razz Ice" }),
      sku({ id: 3, brand: "Example", series: "A", name: "Red Raspberry" }),
      sku({ id: 4, brand: "Example", series: "A", name: "Blue Razz", pct: 0 }),
    ]);
    const spanish = english.map(g => ({ ...g, searchPhrases: [flavorEs(g.flavorName) ?? ""] }));
    const filters = { ...EMPTY_FILTERS, mood: "fruity" as const };
    const names = (catalog: typeof english, q: string) =>
      searchGroups(catalog, q, filters).map(h => h.group.flavorName);
    const expected = names(english, "Blue Razz");
    expect(expected).toEqual(["Blue Razz", "Blue Razz Ice", "Rocket Pop"]);
    expect(names(spanish, spanishQuery("Frambuesa azul"))).toEqual(expected);
    expect(names(spanish, spanishQuery("frambuesa azul sin nicotina"))).toEqual(["Blue Razz"]);
    const spoken = resolveSpoken(["frambuesa azul"], spanish, filters, "es")!;
    expect(spoken).toMatchObject({ query: "Frambuesa azul", clearFilters: false });
    expect(names(spanish, spanishQuery(spoken.query))).toEqual(expected);
  });
  const groups = groupFlavors(["Blue Razz Ice", "Blue Raspberry Ice", "Mango Ice", "Mango"].map((name,id) =>
    sku({ id, name, brand: "Geek Bar", series: "Pulse" })));
  const names = (q: string) => searchGroups(groups, q, EMPTY_FILTERS).map(h => h.group.flavorName);
  it("finds both spellings without descriptions and ranks the literal match first", () => {
    expect(names("blue razz")).toEqual(["Blue Razz Ice", "Blue Raspberry Ice"]);
    expect(names("blue raspberry")).toEqual(["Blue Raspberry Ice", "Blue Razz Ice"]);
    expect(names("blue raz")).toHaveLength(2);
    expect(searchCorrection(groups, "blue razz")).toBeNull();
  });
  it("includes unscored ice flavors without assigning ratings", () => {
    expect(names("icy").sort()).toEqual(searchGroups(groups, "", { ...EMPTY_FILTERS, mood: "extra-icy" })
      .map(h => h.group.flavorName).sort());
    expect(names("icy mango")).toEqual(["Mango Ice"]);
  });
  it("shows the winning fuzzy alternative", () => {
    expect(resolveSpoken(["qqqq", "gexk bxr"], groups, EMPTY_FILTERS, "en"))
      .toMatchObject({ heard: "gexk bxr", query: "Geek Bar" });
  });
  it("preserves Spanish display spelling and uses it for correction", () => {
    const spanish = [{ ...groups[0], searchPhrases: ["Piña fresca"] }];
    expect(resolveSpoken(["pina fresca"], spanish, EMPTY_FILTERS, "es")?.query).toBe("Piña fresca");
    expect(searchCorrection(spanish, "fresca")).toBeNull();
    expect(searchCorrection(spanish, "fresxa")?.to).toBe("fresca");
  });
  it("explains a filter reset with or without a substitution", () => {
    const result = resolveSpoken(["mango"], groups, { ...EMPTY_FILTERS, brand: "Foger" }, "en")!;
    expect(voiceMessage(result, "en")).toBe("Cleared filters to show results.");
    expect(voiceMessage(result, "es")).toBe("Se quitaron los filtros para mostrar resultados.");
    expect(voiceMessage({ ...result, heard: "mangoo" }, "en")).toMatch(/mangoo.*Cleared filters/);
    expect(voiceMessage({ ...result, clearFilters: false }, "en")).toBe("");
  });
});
