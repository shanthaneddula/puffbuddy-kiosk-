/* Shared product-media resolver, v1 image_kind classifier, and surface
   profiles (2026-12-21). Pure TypeScript (no React/DOM imports) so
   kiosk, web, inventory, and POS surfaces can share one resolution path.

   Media pipeline:
     source asset (product_images) -> image_kind -> surface profile -> <ProductImage>

   Gold-standard data rule: read-only classification here; never mutates
   product_images. When an owner-curated product_images.image_kind column
   is added later, classifyImageKind honors it ahead of v1 heuristics. */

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
  | "counter";

export interface ProductMediaCandidate {
  role: string;
  variant_id?: number | null;
  public_url?: string | null;
  card_url?: string | null;
  width?: number | null;
  height?: number | null;
  /** Future owner-curated DB column; takes precedence over v1 heuristics. */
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
  objectPosition: "center" | "center bottom";
  backdrop: "neutral" | "none";
  useCardDerivative: boolean;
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

/** Extract normalized filename stem from a storage/public URL. */
export function stemFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const clean = url.split("?")[0] ?? "";
  const file = clean.slice(clean.lastIndexOf("/") + 1);
  if (!file) return null;
  const dot = file.lastIndexOf(".");
  const raw = dot > 0 ? file.slice(0, dot) : file;
  return raw.endsWith("-card") ? raw.slice(0, -5) : raw;
}

function extFromUrl(url: string | null | undefined): string {
  if (!url) return "";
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

/** Deterministic candidate precedence:
    1) variant role === "primary"
    2) variant role === "box"
    3) flavor primary (variant_id == null first, then any role === "primary")
    4) null -> placeholder */
export function selectProductAsset(
  product: ProductMediaSubject,
  surface: MediaSurface,
): { asset: ProductMediaCandidate | null; src: string | null } {
  const useCard = surface !== "product-page-hero";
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
    const varPrimary = assets.find(
      (a) => a.variant_id === vid && a.role === "primary" && urlForSurface(a, useCard),
    );
    if (varPrimary) return { asset: varPrimary, src: urlForSurface(varPrimary, useCard) };

    const varBox = assets.find(
      (a) => a.variant_id === vid && a.role === "box" && urlForSurface(a, useCard),
    );
    if (varBox) return { asset: varBox, src: urlForSurface(varBox, useCard) };
  }

  const flavorPrimary =
    assets.find(
      (a) => a.variant_id == null && a.role === "primary" && urlForSurface(a, useCard),
    ) ?? assets.find((a) => a.role === "primary" && urlForSurface(a, useCard));
  if (flavorPrimary) return { asset: flavorPrimary, src: urlForSurface(flavorPrimary, useCard) };

  return { asset: null, src: null };
}

/** In-code v1 image_kind classifier from role / stem / series / aspect.
    No DB writes. Honors an owner-curated image_kind if present. */
export function classifyImageKind(input: ClassifyImageKindInput): {
  imageKind: ImageKind;
  source: "curated" | "heuristic_v1" | "placeholder";
} {
  if (input.curatedKind && VALID_KINDS.has(input.curatedKind)) {
    return { imageKind: input.curatedKind, source: "curated" };
  }
  const url = input.url?.trim() ?? "";
  if (!url) {
    return { imageKind: "placeholder", source: "placeholder" };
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

  // 2. Known wide landscape assets -> banner (aspect > 1.3 or MATE 60K kit primary).
  if (aspect !== null && aspect > 1.3) {
    return { imageKind: "banner", source: "heuristic_v1" };
  }
  if (brand === "geek bar" && series === "mate 60k" && stem === "primary") {
    return { imageKind: "banner", source: "heuristic_v1" };
  }

  // 3. Series-level colored / studio vertical cards.
  if (brand === "lost mary" && (series === "mt15000 turbo" || series === "viz")) {
    return { imageKind: "colored_card", source: "heuristic_v1" };
  }
  if (brand === "geek bar" && series === "mate 60k" && stem === "replacement_pod-primary") {
    return { imageKind: "colored_card", source: "heuristic_v1" };
  }
  if (brand === "geek bar" && (series === "pulse 2" || series === "pulse x 2")) {
    // Portrait dark studio cards (0.56 / 0.75); 2.31 banners caught above once aspect is known.
    return { imageKind: "colored_card", source: "heuristic_v1" };
  }

  // 4. Mixed Lost Mary series (MT35000 TURBO & NERA FULLVIEW):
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

  // 5. Transparent cutout series.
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

  // 6. TYN Pro 50K: .webp daytripdistro packshots vs .jpg preview white cards.
  //    (5 vaperdudes Clear/Tobacco .webp cutouts are flagged for owner curation.)
  if (brand === "tyn" && series === "tyn pro 50k") {
    if (ext === "jpg" || ext === "jpeg") {
      return { imageKind: "white_card", source: "heuristic_v1" };
    }
    return { imageKind: "packshot", source: "heuristic_v1" };
  }

  // 7. Default for remaining opaque-white single-device shots
  //    (Fifty Bar disposable-primary, Foger Bit/Switch Pro, Olit 40K/200K, TYN 50K).
  return { imageKind: "white_card", source: "heuristic_v1" };
}

/** Surface-specific rendering profile keyed by (surface, imageKind). */
export function getSurfaceProfile(
  surface: MediaSurface,
  imageKind: ImageKind,
): SurfaceMediaProfile {
  if (surface === "kiosk-tile") {
    const baseAlign = imageKind === "cutout" || imageKind === "packshot";
    return {
      surface,
      // Banner stays contain for now (cover is a separate owner decision).
      objectFit: "contain",
      objectPosition: baseAlign ? "center bottom" : "center",
      // Family tint removed on .ex-visual for now; can return per-kind later.
      backdrop: "neutral",
      useCardDerivative: true,
    };
  }
  if (surface === "product-page-hero") {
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

  const { imageKind, source } = classifyImageKind({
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
    imageKind,
    classificationSource: source,
    profile: getSurfaceProfile(surface, imageKind),
  };
}
