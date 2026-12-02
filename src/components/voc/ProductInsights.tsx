import type { ProductInsight } from "@/lib/insights.functions";

type Props = {
  insights: ProductInsight[] | null;
  onViewReviews: (label: string, filter: Record<string, string>) => void;
} & (
  | { busy: boolean; error: string | null; onGenerate: () => void }
  | { busy?: never; error?: never; onGenerate?: never }
);

export function ProductInsights({ insights, busy, error, onGenerate, onViewReviews }: Props) {
  return (
    <section className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold">
            {onGenerate ? "AI Product Insights" : "Prepared Sample Insights"}
          </h2>
          <p className="mt-1 font-mono text-[11px] text-muted-foreground">
            {onGenerate
              ? "Interpretation of the statistics above · numbers are calculated by the app, not the AI"
              : "Editorial observations from the full fictional dataset"}
          </p>
        </div>
        {onGenerate ? (
          <button
            onClick={onGenerate}
            disabled={busy}
            className="rounded-md border border-terracotta px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-terracotta transition-colors hover:bg-terracotta/10 disabled:opacity-50"
          >
            {busy ? "Generating…" : insights ? "Regenerate insights" : "Generate insights"}
          </button>
        ) : null}
      </div>
      {error ? <p className="mb-4 font-mono text-[11px] text-terracotta">{error}</p> : null}
      {insights ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {insights.map((i, idx) => (
            <div key={idx} className="rounded-xl border border-line bg-card p-6">
              <p className="font-display text-lg font-semibold">{i.title}</p>
              {(
                [
                  ["Observation", i.observation],
                  ["Why it matters", i.whyItMatters],
                  ["Suggested action", i.suggestedAction],
                ] as const
              ).map(([label, body]) => (
                <div key={label} className="mt-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
                    {label}
                  </p>
                  <p className="mt-1 text-sm">{body}</p>
                </div>
              ))}
              {i.evidence ? (
                <button
                  onClick={() => onViewReviews(i.title, i.evidence as Record<string, string>)}
                  className="mt-4 rounded px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-terracotta transition-colors hover:bg-terracotta/10"
                >
                  View supporting reviews
                </button>
              ) : null}
            </div>
          ))}
        </div>
      ) : onGenerate && !busy ? (
        <p className="font-mono text-[11px] text-muted-foreground">
          Generate three evidence-based insights from the classified reviews in this selection.
        </p>
      ) : null}
    </section>
  );
}
