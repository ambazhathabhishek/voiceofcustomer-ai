import { downloadSampleCsv, SAMPLE_DATASET_SUMMARIES } from "@/lib/sample-datasets";

type Props = {
  onExplore: (id: string) => void;
};

export function SampleDatasets({ onExplore }: Props) {
  return (
    <section className="mx-auto max-w-[1440px] px-5 pb-12 sm:px-8" aria-labelledby="sample-datasets-title">
      <div className="rounded-xl border border-line bg-card p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-terracotta">
              Fictional portfolio examples
            </p>
            <h2 id="sample-datasets-title" className="font-display text-2xl font-semibold sm:text-3xl">
              Explore sample datasets
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Explore prepared customer feedback from five industries. Each sample opens the existing analytics dashboard without using AI credits.
            </p>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            5 datasets · 375 fictional reviews
          </span>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SAMPLE_DATASET_SUMMARIES.map((sample, index) => (
            <article key={sample.id} className="flex flex-col rounded-lg border border-line bg-paper p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-terracotta">
                    {sample.industry}
                  </span>
                  <h3 className="mt-1 font-display text-lg font-semibold leading-snug">
                    {sample.title}
                  </h3>
                </div>
                <span className="font-display text-3xl font-semibold text-line">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                {sample.description}
              </p>
              <p className="mt-3 font-mono text-[10px] text-muted-foreground">
                {sample.reviewCount} pre-classified reviews
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onExplore(sample.id)}
                  className="rounded-md bg-ink px-3 py-2 text-xs font-medium text-paper transition-opacity hover:opacity-90"
                >
                  Explore dashboard
                </button>
                <button
                  type="button"
                  onClick={() => downloadSampleCsv(sample.id)}
                  className="rounded-md border border-line px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-terracotta hover:text-terracotta"
                >
                  Download CSV
                </button>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-4 font-mono text-[10px] leading-relaxed text-muted-foreground">
          Fictional sample content for demonstration. Prepared classifications are illustrative and are not live AI results.
        </p>
      </div>
    </section>
  );
}
