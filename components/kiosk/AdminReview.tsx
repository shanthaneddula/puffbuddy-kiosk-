"use client";
import { useEffect, useMemo, useState } from "react";
import { Check, Search, Wrench, X } from "lucide-react";
import { Pill } from "@/components/kiosk/Pill";
import { ProductImage } from "@/components/kiosk/ProductImage";
import { getProductMedia, type ProductMediaCandidate } from "@/lib/product-media";
import reviewCatalog from "@/data/review-catalog.json";
import { SUPABASE_URL, supabaseHeaders } from "@/config/supabase";
import type { AdminSession } from "@/lib/admin-auth";

/* Admin review mode (owner request 2026-12-17): same kiosk, admin sees
   every flavor tile with status badges and can Approve or Send for
   correction (field + note required). Decisions persist on this iPad and
   are written to admin_reviews with the admin's own session. Customer
   mode never sees this screen. */

interface ReviewItem {
  id: number; brand: string; series: string; name: string;
  status: string; flags: string[]; short: string | null;
  desc: string | null; strengths: string[]; formats: string[];
  price_cents: number | null; puffs: number | null;
  photo: string | null; box: string | null; source: string | null;
  media_assets?: ProductMediaCandidate[];
}
interface DbFlavor {
  id: number; name: string; status: string; review_flags: string[] | null;
  short_description: string | null; description: string | null;
  source_url: string | null;
  series: { name: string; brands: { name: string } | null } | null;
  product_images: { role: string; variant_id?: number | null; public_url: string | null; card_url?: string | null; width?: number | null; height?: number | null; source_image_url: string | null }[] | null;
  variants: { format: string; strength_kind: string; nicotine_percent: number | null;
    price_cents: number | null; puff_count: number | null }[] | null;
}
type Decision = { action: "approved" | "needs_correction"; field?: string; note?: string; at: string };
const DECISIONS_KEY = "puffbuddy.reviewDecisions.v1";
const bundledItems = reviewCatalog as ReviewItem[];
const FIELDS = ["photo", "description", "strength", "price", "name/series", "other"];

const reviewSubjectOf = (i: ReviewItem) => ({
  brand: i.brand,
  series: i.series,
  flavor_name: i.name,
  image_url: i.photo ?? undefined,
  media_assets: i.media_assets,
});

export function AdminReview({ saveReview, onClose, closeLabel }: {
  saveReview: AdminSession["saveReview"];
  onClose: () => void; closeLabel: string;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "published" | "needs_review" | "needs_correction" | "decided">("needs_correction");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [items, setItems] = useState<ReviewItem[]>(bundledItems);
  const [source, setSource] = useState<"db" | "bundled">("bundled");
  const [correcting, setCorrecting] = useState(false);
  const [field, setField] = useState("photo");
  const [note, setNote] = useState("");
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    // Live DB first (Supabase puffbuddy-kiosk); bundled seed is the fallback.
    const page = (offset: number) =>
      fetch(`${SUPABASE_URL}/rest/v1/flavors?select=id,name,status,review_flags,short_description,description,source_url,series(name,brands(name)),product_images(role,variant_id,public_url,card_url,width,height,source_image_url),variants(format,strength_kind,nicotine_percent,price_cents,puff_count)&order=id&limit=1000&offset=${offset}`,
        { headers: supabaseHeaders })
        .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));
    // PostgREST caps at 1000 rows; catalog is >1000 flavors, page through all.
    (async () => {
      const rows: DbFlavor[] = [];
      for (let offset = 0; ; offset += 1000) {
        const batch = await page(offset) as DbFlavor[];
        rows.push(...batch);
        if (batch.length < 1000) break;
      }
      return rows;
    })()
      .then((rows: DbFlavor[]) => {
        if (!Array.isArray(rows) || rows.length === 0) return;
        setItems(rows.map((r) => {
          const imgs = r.product_images ?? [];
          const mediaAssets: ProductMediaCandidate[] = imgs.map((i) => ({
            role: i.role,
            variant_id: i.variant_id ?? null,
            public_url: i.public_url ?? i.source_image_url ?? null,
            card_url: i.card_url ?? i.public_url ?? i.source_image_url ?? null,
            width: i.width ?? null,
            height: i.height ?? null,
          }));
          const brand = r.series?.brands?.name ?? "";
          const series = r.series?.name ?? "";
          const resolvedPrimary = getProductMedia(
            { brand, series, flavor_name: r.name, media_assets: mediaAssets },
            "review-detail",
          );
          const box = imgs.find((i) => i.role === "box");
          const vs = r.variants ?? [];
          return {
            id: r.id, brand, series,
            name: r.name, status: r.status, flags: r.review_flags ?? [],
            short: r.short_description, desc: r.description,
            strengths: [...new Set(vs.map((v) => v.strength_kind === "nixodine" ? "Not nicotine" : v.nicotine_percent != null ? `${Number(v.nicotine_percent)}%` : null).filter(Boolean))],
            formats: [...new Set(vs.map((v) => v.format))],
            price_cents: vs.find((v) => v.price_cents)?.price_cents ?? null,
            puffs: vs.find((v) => v.puff_count)?.puff_count ?? null,
            photo: resolvedPrimary.src,
            box: box?.public_url ?? box?.source_image_url ?? null,
            source: r.source_url,
            media_assets: mediaAssets,
          } as ReviewItem;
        }));
        setSource("db");
      })
      .catch(() => { /* keep bundled seed */ });
  }, []);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DECISIONS_KEY);
      if (raw) setDecisions(JSON.parse(raw));
    } catch { /* keep empty */ }
  }, []);
  const decide = (item: ReviewItem, d: Decision) => {
    const next = { ...decisions, [item.id]: d };
    setDecisions(next);
    try { window.localStorage.setItem(DECISIONS_KEY, JSON.stringify(next)); } catch { /* private mode */ }
    setCorrecting(false); setNote("");
    setSaveFailed(false);
    void saveReview({
      flavor_id: item.id,
      action: d.action === "approved" ? "approve" : "send_for_correction",
      field_name: d.field ?? null, note: d.note ?? null,
      old_value: { status: item.status },
      new_value: { status: d.action },
    }).then((saved) => { if (!saved) setSaveFailed(true); });
  };
  const statusOf = (i: ReviewItem): string => decisions[i.id]?.action ?? i.status;
  const counts = useMemo(() => ({
    all: items.length,
    published: items.filter(i => statusOf(i) === "published").length,
    needs_review: items.filter(i => statusOf(i) === "needs_review").length,
    needs_correction: items.filter(i => statusOf(i) === "needs_correction").length,
    decided: Object.keys(decisions).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [items, decisions]);
  const matched = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(i => {
      if (filter === "decided" && !decisions[i.id]) return false;
      if (filter !== "all" && filter !== "decided" && statusOf(i) !== filter) return false;
      if (!q) return true;
      return `${i.brand} ${i.series} ${i.name} ${i.flags.join(" ")}`.toLowerCase().includes(q);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, query, filter, decisions]);
  const visible = matched.slice(0, 60);
  const selected = items.find(i => i.id === selectedId) ?? visible[0] ?? null;

  return (
    <section className="rv-screen" aria-label="Admin review queue">
      <div className="rv-head">
        <h2>Admin · Review queue</h2>
        <div className="rv-search">
          <Search size={16} aria-hidden="true" />
          <input value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Search flavor, series, flag…" aria-label="Search review queue" />
          {query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")}><X size={15} /></button>}
        </div>
        <Pill variant="dark" size="sm" active onClick={onClose}>{closeLabel}</Pill>
      </div>
      <div className="rv-filters" role="group" aria-label="Review status filter">
        {(["all", "published", "needs_review", "needs_correction", "decided"] as const).map(f => (
          <Pill key={f} variant="outline" size="sm" active={filter === f} onClick={() => setFilter(f)}>
            {f === "all" ? "All" : f === "published" ? "Published" : f === "needs_review" ? "Needs review" : f === "needs_correction" ? "Needs correction" : "Decided"} ({counts[f]})
          </Pill>
        ))}
        <span className="rv-showing">Showing {visible.length} of {matched.length} · {source === "db" ? "live DB" : "bundled seed"}{matched.length > visible.length ? " · search to narrow" : ""}</span>
      </div>
      {saveFailed && <p className="pin-error" role="alert">
        Saved on this iPad only. The database did not accept it. Sign in again, then redo this decision.</p>}
      <div className="rv-body">
        <div className="rv-list" role="listbox" aria-label="Flavors to review">
          {visible.map(i => (
            <button key={i.id} type="button" role="option" aria-selected={selected?.id === i.id}
              className={selected?.id === i.id ? "rv-row on" : "rv-row"}
              onClick={() => { setSelectedId(i.id); setCorrecting(false); }}>
              {i.photo
                ? <span className="rv-thumb"><ProductImage product={reviewSubjectOf(i)} surface="counter" alt="" /></span>
                : <span className="rv-thumb rv-nophoto">No photo</span>}
              <span className="rv-rowtext">
                <b>{i.name}</b>
                <small>{i.brand} · {i.series} · {i.strengths.join(", ") || "strength?"}</small>
              </span>
              <span className={`rv-badge rv-${statusOf(i)}`}>{statusOf(i).replace("_", " ")}</span>
            </button>
          ))}
          {visible.length === 0 && <p className="rv-empty">Nothing in this filter.</p>}
        </div>
        {selected && (
          <article className="rv-detail" aria-label={`${selected.brand} ${selected.series} ${selected.name}`}>
            <div className="rv-photos">
              {selected.photo
                ? <div className="rv-photo-slot"><ProductImage product={reviewSubjectOf(selected)} surface="review-detail" /></div>
                : <span className="rv-nophoto big">No primary photo</span>}
              {selected.box && (
                <div className="rv-photo-slot">
                  <ProductImage
                    product={{
                      brand: selected.brand,
                      series: selected.series,
                      flavor_name: selected.name,
                      image_url: selected.box,
                    }}
                    surface="review-detail"
                    alt={`${selected.name} box`}
                  />
                </div>
              )}
            </div>
            <p className="rv-eyebrow">{selected.brand} · {selected.series}</p>
            <h3>{selected.name}</h3>
            <p className="rv-meta">
              {selected.strengths.join(", ") || "strength unknown"}
              {selected.puffs ? ` · ${selected.puffs.toLocaleString()} puffs` : " · puffs not listed"}
              {selected.price_cents ? ` · $${(selected.price_cents / 100).toFixed(2)}` : ""}
              {` · ${selected.formats.join(", ")}`}
            </p>
            <p className="rv-short">{selected.short ?? "No description collected."}</p>
            {selected.flags.length > 0 && (
              <p className="rv-flags">{selected.flags.map(f => <span key={f}>{f}</span>)}</p>
            )}
            {decisions[selected.id] && (
              <p className="rv-decision">
                {decisions[selected.id].action === "approved" ? "Approved" : "Sent for correction"}
                {decisions[selected.id].field ? ` · ${decisions[selected.id].field}` : ""}
                {decisions[selected.id].note ? ` — ${decisions[selected.id].note}` : ""}
              </p>
            )}
            {!correcting ? (
              <div className="rv-actions">
                <Pill variant="dark" size="md" active
                  onClick={() => decide(selected, { action: "approved", at: new Date().toISOString() })}>
                  <Check size={16} /> Approve
                </Pill>
                <Pill variant="outline" size="md" onClick={() => setCorrecting(true)}>
                  <Wrench size={16} /> Send for correction
                </Pill>
              </div>
            ) : (
              <div className="rv-correct">
                <div className="rv-filters" role="group" aria-label="Field to correct">
                  {FIELDS.map(f => (
                    <Pill key={f} variant="outline" size="sm" active={field === f} onClick={() => setField(f)}>{f}</Pill>
                  ))}
                </div>
                <input value={note} onChange={e => setNote(e.target.value)}
                  placeholder="What needs fixing? (required)" aria-label="Correction note" />
                <div className="rv-actions">
                  <Pill variant="dark" size="md" active disabled={!note.trim()}
                    onClick={() => decide(selected, { action: "needs_correction", field, note: note.trim(), at: new Date().toISOString() })}>
                    Send for correction
                  </Pill>
                  <Pill variant="ghost" size="md" onClick={() => setCorrecting(false)}>Cancel</Pill>
                </div>
              </div>
            )}
          </article>
        )}
      </div>
    </section>
  );
}
