/* Shared product-media resolver, v1.1 image_kind classifier, and surface
   profiles (2026-12-21). Pure TypeScript (no React/DOM imports) so
   kiosk, web, inventory, admin, and POS surfaces share one resolution path.

   Media pipeline:
     source asset (product_images) -> image_kind -> surface profile -> <ProductImage>

   Gold-standard data rule: read-only classification here; never mutates
   product_images. When an owner-curated product_images.image_kind column
   is added later, classifyImageKind honors it ahead of v1.1 heuristics. */

export type ImageKind =
  | "cutout"
  | "packshot"
  | "white_card"
  | "colored_card"
  | "banner"
  | "placeholder";

export type MediaSurface =
  | "kiosk-tile"
  | "product-page-hero"
  | "compare"
  | "counter"
  | "attract"
  | "review-detail";

/** Single toggle constant for colored_card tiles on kiosk-tile:
    - "contain-zoom": contain + bounded safe upscale (TILE_CARD_ZOOM) that
      trims redundant top/bottom header strips on VIZ / MT15000 / PULSE 2
      without ever chopping the device or brand label.
    - "contain": strict 1.0x contain (instant revert with zero redesign).
    - "cover": object-fit:cover at center 38% (not recommended for 0.53-0.68
      portrait cards; clips device top/bottom). */
export const TILE_CARD_FIT: "contain" | "contain-zoom" | "cover" = "contain-zoom";
export const TILE_CARD_ZOOM = 1.16;

/** Single toggle constant for landscape photographic/marketing banners
    (aspect > 1.3: Geek Bar MATE 60K water-splash, PULSE 2 / PULSE X 2 2.31)
    on kiosk-tile. Text-heavy spec/infographic banners (e.g. Lost Mary NERA
    70000/800mAh cards) ALWAYS stay contain regardless of this toggle. */
export const TILE_BANNER_FIT: "contain" | "cover" = "cover";

export interface ProductMediaCandidate {
  role: string;
  variant_id?: number | null;
  public_url?: string | null;
  card_url?: string | null;
  width?: number | null;
  height?: number | null;
  /** Future owner-curated DB column; takes precedence over v1.1 heuristics. */
  image_kind?: ImageKind | null;
}

export interface ProductMediaSubject {
  brand: string;
  series: string;
  flavor_name: string;
  flavor_family?: string;
  variant_id?: number | null;
  image_url?: string;
  card_image_url?: string;
  media_assets?: ProductMediaCandidate[];
}

export interface SurfaceMediaProfile {
  surface: MediaSurface;
  objectFit: "contain" | "cover";
  objectPosition: string;
  backdrop: "neutral" | "none";
  useCardDerivative: boolean;
  /** Optional bounded scale factor (>1 only for contain-zoom on colored_card). */
  scale?: number;
}

export interface ResolvedProductMedia {
  surface: MediaSurface;
  src: string | null;
  alt: string;
  role: string | null;
  stem: string | null;
  imageKind: ImageKind;
  classificationSource: "curated" | "heuristic_v1" | "placeholder";
  profile: SurfaceMediaProfile;
}

export interface ClassifyImageKindInput {
  role?: string | null;
  stem?: string | null;
  brand?: string | null;
  series?: string | null;
  url?: string | null;
  width?: number | null;
  height?: number | null;
  curatedKind?: ImageKind | null;
}

const VALID_KINDS: ReadonlySet<string> = new Set<ImageKind>([
  "cutout",
  "packshot",
  "white_card",
  "colored_card",
  "banner",
  "placeholder",
]);

/** Tie-break priority ONLY when multiple assets share the exact same
    (role, variant_id). Role precedence is NEVER overridden. */
const KIND_TIE_PRIORITY: Record<ImageKind, number> = {
  cutout: 0,
  white_card: 1,
  colored_card: 2,
  packshot: 3,
  banner: 4,
  placeholder: 5,
};

/** Known Lost Mary NERA FULLVIEW spec/infographic cards containing an
    unreadable 70000/800mAh black-pill text block. Treated as text-heavy
    banner (always contain on tile) and flagged in media-data-collection.csv. */
const SPEC_INFOGRAPHIC_URL_RE =
  /\/lost-mary\/nera-fullview\/(baja-splash|strawberry-watermelon|pineapple-coconut)\/primary(?:-card)?\./i;

/** Extract normalized filename stem from a storage/public URL. */
export function stemFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("data:")) return "embedded";
  const clean = url.split("?")[0] ?? "";
  const file = clean.slice(clean.lastIndexOf("/") + 1);
  if (!file) return null;
  const dot = file.lastIndexOf(".");
  const raw = dot > 0 ? file.slice(0, dot) : file;
  return raw.endsWith("-card") ? raw.slice(0, -5) : raw;
}

function extFromUrl(url: string | null | undefined): string {
  if (!url || url.startsWith("data:")) return "";
  const clean = (url.split("?")[0] ?? "").toLowerCase();
  const dot = clean.lastIndexOf(".");
  return dot > 0 ? clean.slice(dot + 1) : "";
}

function urlForSurface(
  asset: ProductMediaCandidate | null | undefined,
  useCardDerivative: boolean,
): string | null {
  if (!asset) return null;
  const picked = useCardDerivative
    ? asset.card_url || asset.public_url
    : asset.public_url || asset.card_url;
  return picked && picked.trim() ? picked.trim() : null;
}

function pickBestCandidate(
  candidates: ProductMediaCandidate[],
  product: ProductMediaSubject,
  useCard: boolean,
): { asset: ProductMediaCandidate; src: string } | null {
  const usable = candidates
    .map((asset) => ({ asset, src: urlForSurface(asset, useCard) }))
    .filter((x): x is { asset: ProductMediaCandidate; src: string } => Boolean(x.src));
  if (usable.length === 0) return null;
  if (usable.length === 1) return usable[0];

  // Deterministic image_kind tie-break when multiple images share the
  // exact same (role, variant_id): cutout > white_card > colored_card > packshot > banner.
  return usable.slice().sort((a, b) => {
    const ka = classifyImageKind({
      role: a.asset.role,
      stem: stemFromUrl(a.asset.public_url || a.src),
      brand: product.brand,
      series: product.series,
      url: a.asset.public_url || a.src,
      width: a.asset.width ?? null,
      height: a.asset.height ?? null,
      curatedKind: a.asset.image_kind ?? null,
    }).imageKind;
    const kb = classifyImageKind({
      role: b.asset.role,
      stem: stemFromUrl(b.asset.public_url || b.src),
      brand: product.brand,
      series: product.series,
      url: b.asset.public_url || b.src,
      width: b.asset.width ?? null,
      height: b.asset.height ?? null,
      curatedKind: b.asset.image_kind ?? null,
    }).imageKind;
    return KIND_TIE_PRIORITY[ka] - KIND_TIE_PRIORITY[kb];
  })[0];
}

/** Deterministic candidate precedence (role order is NEVER overridden):
    1) variant role === "primary"
    2) variant role === "box"
    3) flavor primary (variant_id == null first, then any role === "primary")
    4) null -> placeholder
    If multiple rows share the exact same (role, variant_id), breaks ties by
    image_kind (cutout > white_card > colored_card > packshot > banner). */
export function selectProductAsset(
  product: ProductMediaSubject,
  surface: MediaSurface,
): { asset: ProductMediaCandidate | null; src: string | null } {
  const useCard =
    surface !== "product-page-hero" &&
    surface !== "attract" &&
    surface !== "review-detail";

  const assets: ProductMediaCandidate[] = product.media_assets
    ? product.media_assets
    : product.image_url || product.card_image_url
      ? [
          {
            role: "primary",
            variant_id: null,
            public_url: product.image_url ?? null,
            card_url: product.card_image_url ?? null,
          },
        ]
      : [];

  const vid = product.variant_id ?? null;

  if (vid != null) {
    const varPrimary = pickBestCandidate(
      assets.filter((a) => a.variant_id === vid && a.role === "primary"),
      product,
      useCard,
    );
    if (varPrimary) return varPrimary;

    const varBox = pickBestCandidate(
      assets.filter((a) => a.variant_id === vid && a.role === "box"),
      product,
      useCard,
    );
    if (varBox) return varBox;
  }

  const flavorNullPrimary = pickBestCandidate(
    assets.filter((a) => a.variant_id == null && a.role === "primary"),
    product,
    useCard,
  );
  if (flavorNullPrimary) return flavorNullPrimary;

  const anyPrimary = pickBestCandidate(
    assets.filter((a) => a.role === "primary"),
    product,
    useCard,
  );
  if (anyPrimary) return anyPrimary;

  return { asset: null, src: null };
}

/** In-code v1.1 image_kind classifier from role / stem / series / aspect.
    No DB writes. Honors an owner-curated image_kind if present. */
export function classifyImageKind(input: ClassifyImageKindInput): {
  imageKind: ImageKind;
  source: "curated" | "heuristic_v1" | "placeholder";
  isLandscapeBanner?: boolean;
  isSpecInfographic?: boolean;
} {
  if (input.curatedKind && VALID_KINDS.has(input.curatedKind)) {
    const aspect =
      input.width && input.height && input.height > 0
        ? input.width / input.height
        : null;
    return {
      imageKind: input.curatedKind,
      source: "curated",
      isLandscapeBanner:
        input.curatedKind === "banner" && aspect !== null && aspect > 1.3,
    };
  }
  const url = input.url?.trim() ?? "";
  if (!url) {
    return { imageKind: "placeholder", source: "placeholder" };
  }

  // Embedded transparent cutouts (e.g. attract carousel SHOWCASE assets).
  if (url.startsWith("data:image/")) {
    return { imageKind: "cutout", source: "heuristic_v1" };
  }

  const role = (input.role ?? "").toLowerCase();
  const stem = (input.stem ?? stemFromUrl(url) ?? "").toLowerCase();
  const brand = (input.brand ?? "").toLowerCase();
  const series = (input.series ?? "").toLowerCase();
  const ext = extFromUrl(url);
  const aspect =
    input.width && input.height && input.height > 0
      ? input.width / input.height
      : null;

  // 1. Explicit box role / stem -> packshot (device + retail box).
  if (role === "box" || stem === "disposable-box") {
    return { imageKind: "packshot", source: "heuristic_v1" };
  }

  // 2. Text-heavy spec/infographic cards (Lost Mary NERA 70000/800mAh) ->
  //    classify as banner (no new DB enum), marked non-landscape so tiles
  //    ALWAYS keep contain and never crop text.
  if (SPEC_INFOGRAPHIC_URL_RE.test(url)) {
    return {
      imageKind: "banner",
      source: "heuristic_v1",
      isLandscapeBanner: false,
      isSpecInfographic: true,
    };
  }

  // 3. Landscape photographic/marketing banners (aspect > 1.3 or MATE 60K kit).
  if (aspect !== null && aspect > 1.3) {
    return {
      imageKind: "banner",
      source: "heuristic_v1",
      isLandscapeBanner: true,
    };
  }
  if (brand === "geek bar" && series === "mate 60k" && stem === "primary") {
    return {
      imageKind: "banner",
      source: "heuristic_v1",
      isLandscapeBanner: true,
    };
  }

  // 4. Series-level colored / vertical marketing cards.
  if (brand === "lost mary" && (series === "mt15000 turbo" || series === "viz")) {
    return { imageKind: "colored_card", source: "heuristic_v1" };
  }
  if (brand === "geek bar" && series === "mate 60k" && stem === "replacement_pod-primary") {
    return { imageKind: "colored_card", source: "heuristic_v1" };
  }
  if (brand === "geek bar" && (series === "pulse 2" || series === "pulse x 2")) {
    // Portrait dark studio cards (0.56 / 0.75); 2.31 banners caught above once aspect loads.
    return { imageKind: "colored_card", source: "heuristic_v1" };
  }

  // 5. Mixed Lost Mary series (MT35000 TURBO & NERA FULLVIEW):
  //    - /products/ path or narrow 0.53/0.68 aspect -> colored_card
  //    - non-/products/ .png (600x600 transparent) -> cutout
  //    - remaining cropped retailer .jpg -> white_card
  if (brand === "lost mary" && (series === "mt35000 turbo" || series === "nera fullview")) {
    const isProductsBucket = url.includes("/product-images/products/");
    if (isProductsBucket || (aspect !== null && aspect < 0.75)) {
      return { imageKind: "colored_card", source: "heuristic_v1" };
    }
    if (ext === "png") {
      return { imageKind: "cutout", source: "heuristic_v1" };
    }
    return { imageKind: "white_card", source: "heuristic_v1" };
  }

  // 6. Transparent cutout series.
  if (brand === "geek bar" && series === "pulse x") {
    return { imageKind: "cutout", source: "heuristic_v1" };
  }
  if (brand === "geek bar" && series === "pulse") {
    if (ext === "jpg" || ext === "jpeg") {
      return { imageKind: "white_card", source: "heuristic_v1" };
    }
    return { imageKind: "cutout", source: "heuristic_v1" };
  }
  if (brand === "olit hookalit" && series === "hookalit pro 60k") {
    return { imageKind: "cutout", source: "heuristic_v1" };
  }

  // 7. TYN Pro 50K: .webp daytripdistro packshots vs .jpg preview white cards.
  //    (5 vaperdudes Clear/Tobacco .webp cutouts are flagged for owner curation.)
  if (brand === "tyn" && series === "tyn pro 50k") {
    if (ext === "jpg" || ext === "jpeg") {
      return { imageKind: "white_card", source: "heuristic_v1" };
    }
    return { imageKind: "packshot", source: "heuristic_v1" };
  }

  // 8. Default for remaining opaque-white single-device shots
  //    (Fifty Bar disposable-primary, Foger Bit/Switch Pro, Olit 40K/200K, TYN 50K).
  return { imageKind: "white_card", source: "heuristic_v1" };
}

/** Surface-specific rendering profile keyed by (surface, imageKind). */
export function getSurfaceProfile(
  surface: MediaSurface,
  imageKind: ImageKind,
  opts?: { isLandscapeBanner?: boolean },
): SurfaceMediaProfile {
  if (surface === "kiosk-tile") {
    if (imageKind === "cutout" || imageKind === "packshot") {
      return {
        surface,
        objectFit: "contain",
        objectPosition: "center bottom",
        backdrop: "neutral",
        useCardDerivative: true,
      };
    }
    if (imageKind === "colored_card") {
      if (TILE_CARD_FIT === "cover") {
        return {
          surface,
          objectFit: "cover",
          objectPosition: "center 38%",
          backdrop: "neutral",
          useCardDerivative: true,
        };
      }
      if (TILE_CARD_FIT === "contain-zoom") {
        return {
          surface,
          objectFit: "contain",
          objectPosition: "center 45%",
          backdrop: "neutral",
          useCardDerivative: true,
          scale: TILE_CARD_ZOOM,
        };
      }
      return {
        surface,
        objectFit: "contain",
        objectPosition: "center",
        backdrop: "neutral",
        useCardDerivative: true,
      };
    }
    if (imageKind === "banner") {
      // Only wide landscape banners (aspect > 1.3) opt into TILE_BANNER_FIT;
      // text-heavy spec/infographic cards ALWAYS stay contain.
      const useCover = TILE_BANNER_FIT === "cover" && Boolean(opts?.isLandscapeBanner);
      return {
        surface,
        objectFit: useCover ? "cover" : "contain",
        objectPosition: "center",
        backdrop: "neutral",
        useCardDerivative: true,
      };
    }
    // white_card & placeholder
    return {
      surface,
      objectFit: "contain",
      objectPosition: "center",
      backdrop: "neutral",
      useCardDerivative: true,
    };
  }
  if (surface === "attract") {
    return {
      surface,
      objectFit: "contain",
      objectPosition: "center bottom",
      backdrop: "none",
      useCardDerivative: false,
    };
  }
  if (surface === "product-page-hero" || surface === "review-detail") {
    return {
      surface,
      objectFit: "contain",
      objectPosition: "center",
      backdrop: "none",
      useCardDerivative: false,
    };
  }
  // compare / counter small profiles
  return {
    surface,
    objectFit: "contain",
    objectPosition: "center",
    backdrop: "none",
    useCardDerivative: true,
  };
}

/** Single entry point for resolving a product image on any surface. */
export function getProductMedia(
  product: ProductMediaSubject,
  surface: MediaSurface,
  runtimeDimensions?: { width: number; height: number } | null,
): ResolvedProductMedia {
  const { asset, src } = selectProductAsset(product, surface);
  const canonicalUrl = asset?.public_url || src;
  const stem = stemFromUrl(canonicalUrl);
  const width = runtimeDimensions?.width ?? asset?.width ?? null;
  const height = runtimeDimensions?.height ?? asset?.height ?? null;

  const classified = classifyImageKind({
    role: asset?.role ?? null,
    stem,
    brand: product.brand,
    series: product.series,
    url: canonicalUrl,
    width,
    height,
    curatedKind: asset?.image_kind ?? null,
  });

  return {
    surface,
    src,
    alt: `${product.brand} ${product.series} ${product.flavor_name}`.trim(),
    role: asset?.role ?? null,
    stem,
    imageKind: classified.imageKind,
    classificationSource: classified.source,
    profile: getSurfaceProfile(surface, classified.imageKind, {
      isLandscapeBanner: classified.isLandscapeBanner,
    }),
  };
}
