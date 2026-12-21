"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  getProductMedia,
  type MediaSurface,
  type ProductMediaSubject,
} from "@/lib/product-media";

const PLACEHOLDER_TINT: Record<string, string> = {
  "Fruit": "#ff7eb0",
  "Candy/Sour": "#7ed957",
  "Mint/Menthol": "#2ec4a6",
  "Slush/Beverage": "#4a9cf7",
  "Dessert/Cereal/Cream": "#e09a6c",
  "Tobacco": "#b08d57",
  "Shisha/Herbal": "#8b7cf0",
  "Clear": "#c7c7cc",
};

export interface ProductImageProps {
  product: ProductMediaSubject;
  surface: MediaSurface;
  /** Optional alt override (e.g. empty string for decorative review thumbnails). */
  alt?: string;
  draggable?: boolean;
  /** Load eagerly without fade-in skeleton (used for embedded attract images). */
  eager?: boolean;
  /** Optional custom fallback when src is missing or errors (e.g. attract FallbackArt). */
  fallback?: ReactNode;
}

/** Shared product-image renderer for kiosk-tile, product-page-hero,
    compare, counter, attract, and review-detail. Routes every surface
    through getProductMedia(). */
export function ProductImage({
  product,
  surface,
  alt,
  draggable,
  eager = false,
  fallback,
}: ProductImageProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(eager);
  const [naturalDims, setNaturalDims] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const initial = getProductMedia(product, surface);
  const media =
    naturalDims && !imgFailed
      ? getProductMedia(product, surface, naturalDims)
      : initial;

  const src = media.src;
  useEffect(() => {
    setImgFailed(false);
    setNaturalDims(null);
    const el = imgRef.current;
    if (eager || (el && el.complete && el.naturalWidth > 0)) {
      setImgLoaded(true);
      if (el && el.naturalWidth > 0 && el.naturalHeight > 0) {
        setNaturalDims({ width: el.naturalWidth, height: el.naturalHeight });
      }
    } else {
      setImgLoaded(false);
    }
  }, [src, surface, eager]);

  if (src && !imgFailed) {
    const isLandscape =
      naturalDims != null && naturalDims.width > naturalDims.height * 1.15;
    const imgStyle: CSSProperties = {
      objectFit: media.profile.objectFit,
      objectPosition: media.profile.objectPosition,
      ...(media.profile.scale && media.profile.scale !== 1
        ? { transform: `scale(${media.profile.scale})`, transformOrigin: media.profile.objectPosition }
        : {}),
    };
    return (
      <span
        className="device-wrap"
        data-surface={surface}
        data-image-kind={media.imageKind}
        data-fit={media.profile.objectFit}
        aria-busy={!imgLoaded}
      >
        {!eager && !imgLoaded && <span className="device-skeleton" aria-hidden="true" />}
        <img
          ref={imgRef}
          className={`m1-photo${imgLoaded ? " loaded" : ""}${isLandscape ? " landscape" : ""}`}
          src={src}
          alt={alt ?? media.alt}
          loading={eager ? "eager" : "lazy"}
          draggable={draggable}
          style={imgStyle}
          onLoad={(e) => {
            setImgLoaded(true);
            const w = e.currentTarget.naturalWidth;
            const h = e.currentTarget.naturalHeight;
            if (w > 0 && h > 0) setNaturalDims({ width: w, height: h });
          }}
          onError={() => setImgFailed(true)}
        />
      </span>
    );
  }

  if (fallback !== undefined) {
    return <>{fallback}</>;
  }

  const fill = PLACEHOLDER_TINT[product.flavor_family ?? ""] ?? "#c7c7cc";
  const isHero = surface === "product-page-hero";
  return (
    <svg
      className={isHero ? "m1-device large" : "m1-device"}
      viewBox="0 0 120 220"
      role="img"
      data-surface={surface}
      data-image-kind="placeholder"
      aria-label={alt ?? media.alt}
    >
      <rect x="27" y="8" width="66" height="204" rx="26" fill={fill} />
      <rect x="27" y="8" width="66" height="204" rx="26" fill="url(#sheen)" />
      <defs>
        <linearGradient id="sheen" x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".45" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".14" />
        </linearGradient>
      </defs>
      <rect
        x="47"
        y="30"
        width="26"
        height="52"
        rx="8"
        fill="rgba(255,255,255,.55)"
      />
    </svg>
  );
}
