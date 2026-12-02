import { downloadSampleCsv, SAMPLE_DATASETS, type SampleDataset } from "@/lib/sample-datasets";

type Props = {
  onExplore: (sample: SampleDataset) => void;
  analysisInProgress: boolean;
};

export function SampleDatasets({ onExplore, analysisInProgress }: Props) {
  return (
    <section
      className="mx-auto max-w-[1440px] px-5 pb-12 sm:px-8"
      aria-labelledby="sample-datasets-title"
    >
      <h2 id="sample-datasets-title" className="font-display text-2xl font-semibold sm:text-3xl">
        Explore sample datasets
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Fictional portfolio demonstrations with prepared classifications. Exploring uses no AI
        credits.
      </p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SAMPLE_DATASETS.map((sample) => (
          <article
            key={sample.id}
            className="flex flex-col rounded-xl border border-line bg-card p-5"
          >
            <p className="font-mono text-[10px] uppercase tracking-wider text-terracotta">
              {sample.industry}
            </p>
            <h3 className="mt-1 font-display text-lg font-semibold">{sample.title}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
              {sample.description}
            </p>
            <p className="mt-3 font-mono text-[11px] text-muted-foreground">
              {sample.reviews.length} reviews
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onExplore(sample)}
                disabled={analysisInProgress}
                className="rounded-md bg-ink px-3 py-2 text-xs font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                Explore dashboard
              </button>
              <button
                type="button"
                onClick={() => downloadSampleCsv(sample)}
                className="rounded-md border border-line px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-terracotta hover:text-terracotta"
              >
                Download CSV
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
