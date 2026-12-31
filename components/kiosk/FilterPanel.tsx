import type { Msg } from "@/lib/i18n";

export interface FilterGroup {
  id: string;
  label: string;
  options: { key: string; label: string; sub: string; on: boolean; off: boolean; pick: () => void }[];
}

/** Small see-through filter panel that opens from the bottom-right corner.
    One group at a time, always two rows, so every button fits and nothing
    moves (D-023). It only draws; KioskExperience owns the filters. */
export function FilterPanel({ t, groups, tab, onTab, count, canClear, onClear, onShow }: {
  t: (m: Msg, vars?: Record<string, string | number>) => string;
  groups: FilterGroup[];
  tab: string;
  onTab: (id: string) => void;
  count: number;
  canClear: boolean;
  onClear: () => void;
  onShow: () => void;
}) {
  const open = groups.find((g) => g.id === tab) ?? groups[0];
  const columns = Math.max(2, Math.ceil(open.options.length / 2));
  return (
    <section id="kiosk-filters" className="fx" aria-label={t("Filters")}>
      <div className="fx-tabs" role="group" aria-label={t("Filters")}>
        {groups.map((g) => (
          <button key={g.id} type="button" aria-pressed={g === open} onClick={() => onTab(g.id)}>
            {g.label}{g.options.some((o) => o.on) && <i aria-hidden="true" />}
          </button>
        ))}
      </div>
      <div className="fx-options" style={{ gridTemplateColumns: `repeat(${columns},minmax(0,1fr))` }}>
        {open.options.map((o) => (
          <button key={o.key} type="button" aria-pressed={o.on} disabled={o.off && !o.on} onClick={o.pick}>
            {o.label}{o.sub && <small>{o.sub}</small>}
          </button>
        ))}
      </div>
      <div className="fx-foot">
        <button type="button" disabled={!canClear} onClick={onClear}>{t("Clear all")}</button>
        <button type="button" className="fx-show" onClick={onShow}>
          {t(count === 1 ? "Show {n} flavor" : "Show {n} flavors", { n: count })}
        </button>
      </div>
    </section>
  );
}
