import { useState } from "react";

import { applyFilters, type Filters } from "@/lib/analytics";
import { FEEDBACK_TYPES, SENTIMENTS, THEMES, type ClassifiedReview } from "@/lib/taxonomy";

type Props = {
  reviews: ClassifiedReview[];
  filters: Filters;
  onFiltersChange: (filters: Filters) => void;
  products: string[];
  ratings: string[];
  painPoints?: { selected: boolean; onSelect: (selected: boolean) => void } | undefined;
};

const PAIN_POINT_FILTER = "Complaints + bug reports";

const SENTIMENT_CLASS: Record<string, string> = {
  Positive: "bg-forest/10 text-forest",
  Neutral: "bg-ochre/15 text-ochre-ink",
  Negative: "bg-terracotta/10 text-terracotta",
};

function Select({
  value,
  onChange,
  options,
  allLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
  allLabel: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="rounded-md border border-line bg-card px-3 py-1.5 font-mono text-[11px] text-ink outline-none focus:border-terracotta"
    >
      <option value="all">{allLabel}</option>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

export function ReviewExplorer({
  reviews,
  filters,
  onFiltersChange,
  products,
  ratings,
  painPoints,
}: Props) {
  const [limit, setLimit] = useState(25);
  const matches = applyFilters(reviews, filters);
  const filtered = painPoints?.selected
    ? matches.filter(
        ({ classification }) =>
          classification?.feedbackType === "Complaint" ||
          classification?.feedbackType === "Bug Report",
      )
    : matches;
  const set = (patch: Partial<Filters>) => {
    setLimit(25);
    onFiltersChange({ ...filters, ...patch });
  };

  return (
    <section className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8 sm:py-14">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold">Review explorer</h2>
          <p className="mt-1 font-mono text-[11px] text-muted-foreground">
            {filtered.length.toLocaleString()} of {reviews.length.toLocaleString()} reviews
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={filters.query}
            onChange={(e) => set({ query: e.target.value })}
            placeholder="search text…"
            className="rounded-md border border-line bg-card px-3 py-1.5 font-mono text-[11px] text-ink outline-none placeholder:text-muted-foreground focus:border-terracotta"
          />
          <Select
            value={filters.sentiment}
            onChange={(v) => set({ sentiment: v as Filters["sentiment"] })}
            options={SENTIMENTS}
            allLabel="All sentiment"
          />
          <Select
            value={painPoints?.selected ? PAIN_POINT_FILTER : filters.type}
            onChange={(v) => {
              const isPainPointFilter = v === PAIN_POINT_FILTER;
              painPoints?.onSelect(isPainPointFilter);
              set({ type: isPainPointFilter ? "all" : (v as Filters["type"]) });
            }}
            options={painPoints ? [...FEEDBACK_TYPES, PAIN_POINT_FILTER] : FEEDBACK_TYPES}
            allLabel="All types"
          />
          <Select
            value={filters.theme}
            onChange={(v) => set({ theme: v as Filters["theme"] })}
            options={THEMES}
            allLabel="All themes"
          />
          {products.length > 0 ? (
            <Select
              value={filters.product}
              onChange={(v) => set({ product: v })}
              options={products}
              allLabel="All products"
            />
          ) : null}
          {ratings.length > 0 ? (
            <Select
              value={filters.rating}
              onChange={(v) => set({ rating: v })}
              options={ratings}
              allLabel="All ratings"
            />
          ) : null}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-card">
        <div className="hidden grid-cols-[1fr_110px_120px_130px] gap-4 border-b border-line px-5 py-3 font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground md:grid">
          <span>Review</span>
          <span>Sentiment</span>
          <span>Type</span>
          <span>Theme</span>
        </div>
        <div className="divide-y divide-line">
          {filtered.length === 0 ? (
            <p className="px-5 py-8 text-center font-mono text-[11px] text-muted-foreground">
              No reviews match these filters.
            </p>
          ) : (
            filtered.slice(0, limit).map((r) => (
              <div
                key={r.id}
                className="grid gap-2 px-5 py-4 md:grid-cols-[1fr_110px_120px_130px] md:items-center md:gap-4"
              >
                <div>
                  <p className="text-sm leading-snug text-ink">{r.text}</p>
                  <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                    {[
                      r.product,
                      r.rating !== null ? `${r.rating}★` : null,
                      r.date,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                {r.classification ? (
                  <>
                    <span
                      className={`w-fit rounded px-2 py-0.5 text-[11px] md:w-full md:text-center ${SENTIMENT_CLASS[r.classification.sentiment]}`}
                    >
                      {r.classification.sentiment}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {r.classification.feedbackType}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {r.classification.theme}
                    </span>
                  </>
                ) : (
                  <span className="font-mono text-[11px] text-muted-foreground md:col-span-3">
                    classification failed
                  </span>
                )}
              </div>
            ))
          )}
        </div>
        {filtered.length > limit ? (
          <button
            onClick={() => setLimit((l) => l + 50)}
            className="w-full border-t border-line py-3 font-mono text-[11px] uppercase tracking-wider text-terracotta hover:bg-terracotta/5"
          >
            Show more
          </button>
        ) : null}
      </div>
    </section>
  );
}
