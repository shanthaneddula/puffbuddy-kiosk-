import type { CSSProperties } from "react";

export interface GlowSubject {
  flavor_name?: string;
  flavor_family?: string | null;
}

/** Curated, restrained RGB triplets tuned for dark charcoal (#101114 / #181a1f)
 *  surfaces so every product gets a subtle, flavor-true ambient halo without
 *  washing out text or requiring expensive runtime image sampling on iPad 7. */
const KEYWORD_GLOWS: [RegExp, string][] = [
  // Mint / Menthol / Cool
  [/\b(mint|menthol|spearmint|peppermint|wintergreen|mojito|eucalyptus)\b/i, "46, 213, 178"],
  // Blue Razz / Blueberry / Ice / Glacier / Arctic / Slush
  [/\b(blue\s*razz|blueberry|blue\b|glacier|arctic|frost|slush|freeze|frozen|ice|icy|baja|ocean|sky)\b/i, "66, 158, 245"],
  // Watermelon / Strawberry / Cherry / Raspberry / Berry / Red / Pink / Rose / Pomegranate / Cranberry / Dragon
  [/\b(watermelon|strawberry|cherry|raspberry|cranberry|pomegranate|dragon|hibiscus|rose|pink|red|ruby|punch|strawberry|berry)\b/i, "242, 92, 132"],
  // Mango / Orange / Peach / Tangerine / Apricot / Papaya / Passion / Tropical / Guava / Sunset
  [/\b(mango|orange|peach|tangerine|apricot|papaya|passion|guava|tropical|citrus|nectarine|blood\s*orange|sunset)\b/i, "245, 152, 66"],
  // Banana / Lemon / Lemonade / Pineapple / Yuzu / Honey / Gold
  [/\b(banana|lemon|lemonade|pineapple|yuzu|honey|pina\s*colada|gold|starfruit)\b/i, "240, 198, 68"],
  // Lime / Green Apple / Sour Apple / Kiwi / Melon / Honeydew / Cactus / Pear
  [/\b(lime|apple|kiwi|melon|honeydew|cactus|pear|green|sour|gummy|rainbow|skittles)\b/i, "114, 214, 92"],
  // Grape / Blackberry / Plum / Acai / Blackcurrant / Purple / Violet / Lavender
  [/\b(grape|blackberry|plum|acai|currant|purple|violet|lavender|ube|taro)\b/i, "164, 118, 245"],
  // Coffee / Tobacco / Caramel / Vanilla / Cream / Custard / Cake / Donut / Cookie / Cinnamon / Chocolate / Cola
  [/\b(tobacco|coffee|espresso|mocha|caramel|vanilla|cream|custard|cake|donut|cookie|cinnamon|chocolate|churro|waffle|cereal|milk|butter|cola|root\s*beer)\b/i, "204, 148, 92"],
  // Clear / Unflavored / Battery / Device
  [/\b(clear|unflavored|pure|battery|power\s*bank|device)\b/i, "168, 178, 198"],
];

const FAMILY_GLOWS: Record<string, string> = {
  "Fruit": "242, 108, 142",
  "Candy/Sour": "126, 214, 96",
  "Mint/Menthol": "46, 213, 178",
  "Slush/Beverage": "66, 158, 245",
  "Dessert/Cereal/Cream": "224, 154, 108",
  "Tobacco": "196, 146, 88",
  "Shisha/Herbal": "158, 124, 240",
  "Clear": "168, 178, 198",
};

const DEFAULT_GLOW = "138, 164, 214";

export function productGlowRgb(product: GlowSubject): string {
  const name = product.flavor_name ?? "";
  for (const [re, rgb] of KEYWORD_GLOWS) {
    if (re.test(name)) return rgb;
  }
  const fam = product.flavor_family ?? "";
  if (fam && FAMILY_GLOWS[fam]) return FAMILY_GLOWS[fam];
  return DEFAULT_GLOW;
}

export function productGlowStyle(product: GlowSubject): CSSProperties {
  return { "--glow-rgb": productGlowRgb(product) } as CSSProperties;
}
