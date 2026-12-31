import type { Metadata } from "next";
import {
  variantLabel,
  type CatalogFlavor,
} from "@/lib/catalog-snapshot";
import {
  buildKioskPayload,
  catalogSource,
  loadOpsWithFallback,
} from "@/lib/master-catalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "PuffBuddy catalog — published flavors",
  description:
    "Read-only list of published disposable-vape flavors in the PuffBuddy kiosk catalog, grouped by brand and series, with strengths, formats and photo links. For ages 21+.",
};

export default async function CatalogPage() {
  let flavors: CatalogFlavor[] = [];
  let error: string | null = null;
  try {
    if (catalogSource() === "ops") {
      const payload = await loadOpsWithFallback();
      if (!payload) throw new Error("catalog unavailable");
      flavors = payload.flavors;
    } else {
      flavors = (await buildKioskPayload()).flavors;
    }
  } catch {
    error = "Catalog is temporarily unavailable. Please try again shortly.";
  }

  const byBrand = new Map<string, Map<string, CatalogFlavor[]>>();
  for (const f of flavors) {
    if (!byBrand.has(f.brand)) byBrand.set(f.brand, new Map());
    const bySeries = byBrand.get(f.brand)!;
    if (!bySeries.has(f.series)) bySeries.set(f.series, []);
    bySeries.get(f.series)!.push(f);
  }
  const brands = [...byBrand.entries()].sort((a, b) =>
    a[0].localeCompare(b[0]),
  );

  return (
    <main
      style={{
        height: "100dvh",
        overflowY: "auto",
        background: "#fff",
        color: "#1d1d1f",
        fontFamily: "system-ui, sans-serif",
        padding: "32px 24px 64px",
        lineHeight: 1.5,
      }}
    >
      <div style={{ maxWidth: 880, margin: "0 auto" }}>
        <h1>PuffBuddy catalog</h1>
        <p>
          {error ??
            `${flavors.length} published flavors across ${brands.length} brands. ` +
              "Read-only snapshot of the in-store kiosk catalog (21+). " +
              "Machine-readable version: /api/catalog"}
        </p>
        {brands.map(([brand, bySeries]) => {
          const brandCount = [...bySeries.values()].reduce(
            (n, list) => n + list.length,
            0,
          );
          return (
            <section key={brand}>
              <h2>
                {brand} ({brandCount})
              </h2>
              {[...bySeries.entries()]
                .sort((a, b) => a[0].localeCompare(b[0]))
                .map(([series, list]) => (
                  <div key={series}>
                    <h3>
                      {brand} · {series} ({list.length})
                    </h3>
                    <ul>
                      {[...list]
                        .sort((a, b) => a.name.localeCompare(b.name))
                        .map((f) => (
                          <li key={f.id}>
                            <strong>{f.name}</strong>
                            {" — "}
                            {f.variants.map(variantLabel).join(", ") ||
                              "variant not published"}
                            {f.photo_url ? (
                              <>
                                {" · "}
                                <a href={f.photo_url}>photo</a>
                              </>
                            ) : (
                              " · no photo yet"
                            )}
                          </li>
                        ))}
                    </ul>
                  </div>
                ))}
            </section>
          );
        })}
      </div>
    </main>
  );
}
