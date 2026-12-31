import { FAMILY_CHIPS, type ExploreSku, type FlavorGroup } from "@/components/kiosk/explore-search";
import { flavorEs, plain, spanishQuery } from "@/lib/flavor-es";
import { translateValue } from "@/lib/i18n";

/** Catalog that also answers to each flavor's Spanish line. */
export const spanishGroups = <T extends ExploreSku>(groups: FlavorGroup<T>[]): FlavorGroup<T>[] =>
  groups.map((g) => { const es = flavorEs(g.flavorName); return es ? { ...g, searchPhrases: [plain(es)] } : g; });

/** Search text for a Spanish query. A quick flavor word searches as its
    English twin, so "Frutos rojos" finds exactly what "Berry" finds. */
export const spanishSearch = (query: string): string =>
  FAMILY_CHIPS.find((c) => plain(translateValue("es", c)) === plain(query)) ?? spanishQuery(query);
