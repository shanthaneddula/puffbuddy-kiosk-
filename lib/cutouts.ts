/* Transparent product cut-outs for the detail showcase.
   Generated offline (rembg / u2net, plus photos that were already
   transparent) and stored as static files in public/cutouts, keyed by the
   first 16 hex chars of the SHA-1 of the source photo URL. The manifest
   lists which source URLs have a cut-out, so a missing one falls back to
   the normal photo without a broken-image request. */

let manifestPromise: Promise<Record<string, string>> | null = null;
let manifestCache: Record<string, string> | null = null;

export function loadCutoutManifest(): Promise<Record<string, string>> {
  if (manifestCache) return Promise.resolve(manifestCache);
  if (!manifestPromise) {
    manifestPromise = fetch("/cutouts/manifest.json", { cache: "force-cache" })
      .then((r) => (r.ok ? r.json() : {}))
      .then((m: Record<string, string>) => {
        manifestCache = m && typeof m === "object" ? m : {};
        return manifestCache;
      })
      .catch(() => {
        manifestPromise = null;
        return {};
      });
  }
  return manifestPromise;
}

export function cutoutFromManifest(
  manifest: Record<string, string> | null,
  src: string | null | undefined,
): string | null {
  if (!manifest || !src) return null;
  const k = manifest[src];
  return k ? `/cutouts/${k}.webp` : null;
}
