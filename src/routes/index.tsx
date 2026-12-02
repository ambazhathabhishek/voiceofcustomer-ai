import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useRef, useState } from "react";
import { clearProgress, loadProgress, saveProgress } from "@/lib/progress-store";

import { Dashboard } from "@/components/voc/Dashboard";
import { ReviewExplorer } from "@/components/voc/ReviewExplorer";
import { SiteHeader, type Step } from "@/components/voc/SiteHeader";
import { UploadStage } from "@/components/voc/UploadStage";
import { buildInsightInput, computeMetrics, emptyFilters, type Filters } from "@/lib/analytics";
import {
  classifyReviews,
  decodeClassifyError,
  isFatalCode,
  isRetryableCode,
  type ClassifyErrorCode,
} from "@/lib/classify.functions";
import {
  buildReviews,
  guessMapping,
  parseCsvFile,
  type ColumnMapping,
  type ParsedCsv,
} from "@/lib/csv";
import { generateInsights, type ProductInsight } from "@/lib/insights.functions";
import { ProductInsights } from "@/components/voc/ProductInsights";
import type { SampleDataset } from "@/lib/sample-datasets";
import type {
  Classification,
  ClassifiedReview,
  FeedbackType,
  ReviewRow,
  Sentiment,
  Theme,
} from "@/lib/taxonomy";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VoiceOfCustomer AI — Turn feedback into product intelligence" },
      {
        name: "description",
        content:
          "Upload a CSV of customer reviews and get an AI-classified product dashboard: sentiment, feedback types, themes, pain points, and feature requests.",
      },
      {
        property: "og:title",
        content: "VoiceOfCustomer AI — Turn feedback into product intelligence",
      },
      {
        property: "og:description",
        content:
          "Upload a CSV of customer reviews and get an AI-classified product dashboard with sentiment, themes, pain points, and feature requests.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const BATCH_SIZE = 10;
const CONCURRENCY = 2;
const MAX_ATTEMPTS = 3;

const ERROR_COPY: Record<ClassifyErrorCode, string> = {
  not_configured:
    "The AI service rejected this project's credentials, so no reviews could be classified.",
  no_credits:
    "The workspace is out of AI credits, so classification could not run. Add credits and try again.",
  rate_limited:
    "The AI service is rate limiting this workspace. We retried, but it kept refusing — wait a minute and try again.",
  service_unavailable:
    "The AI service is temporarily unavailable. We retried without success — please try again shortly.",
  network:
    "We could not reach the AI service. Check your connection and try again.",
  malformed_response:
    "The AI returned a response we could not read, so no reviews were classified.",
  invalid_input:
    "The mapped review column has no usable text. Go back to Map and pick the column that holds the review text.",
  unknown: "Classification could not be completed.",
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Index() {
  const classify = useServerFn(classifyReviews);
  const insightsFn = useServerFn(generateInsights);
  const [insights, setInsights] = useState<ProductInsight[] | null>(null);
  const [insightsBusy, setInsightsBusy] = useState(false);
  const [insightsError, setInsightsError] = useState<string | null>(null);
  const explorerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const classifyRef = useRef<HTMLDivElement>(null);

  const [parsed, setParsed] = useState<ParsedCsv | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);
  const [results, setResults] = useState<ClassifiedReview[] | null>(null);
  const [sample, setSample] = useState<SampleDataset | null>(null);
  const [sampleFilters, setSampleFilters] = useState<Filters>(emptyFilters);
  const [samplePainPoints, setSamplePainPoints] = useState(false);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [view, setView] = useState<"setup" | "dashboard">("setup");

  const built = useMemo(
    () =>
      parsed && mapping
        ? buildReviews(parsed, mapping)
        : { reviews: [], blankSkipped: 0 },
    [parsed, mapping],
  );

  const displayedResults = sample?.reviews ?? results;
  const displayedFilters = sample ? sampleFilters : filters;
  const setDisplayedFilters = sample ? setSampleFilters : setFilters;

  const products = useMemo(() => {
    const set = new Set<string>();
    (displayedResults ?? []).forEach((r) => {
      if (r.product) set.add(r.product);
    });
    return [...set].sort();
  }, [displayedResults]);

  const ratings = useMemo(() => {
    const set = new Set<string>();
    (displayedResults ?? []).forEach((r) => {
      if (r.rating !== null) set.add(String(Math.round(r.rating)));
    });
    return [...set].sort((a, b) => Number(a) - Number(b));
  }, [displayedResults]);

  const dashboardReviews = useMemo(
    () =>
      (displayedResults ?? []).filter(
        (r) => displayedFilters.product === "all" || r.product === displayedFilters.product,
      ),
    [displayedResults, displayedFilters.product],
  );

  const metrics = useMemo(
    () => computeMetrics(dashboardReviews),
    [dashboardReviews],
  );

  // Restore a saved analysis (CSV, mapping, finished classifications) on load.
  useEffect(() => {
    let cancelled = false;
    void loadProgress().then((saved) => {
      if (cancelled || !saved) return;
      setParsed(saved.parsed);
      setMapping(saved.mapping);
      const classified = new Map(saved.classified);
      if (classified.size === 0) return;
      const { reviews } = buildReviews(saved.parsed, saved.mapping);
      const out: ClassifiedReview[] = reviews.map((r) => {
        const c = classified.get(r.id) ?? null;
        return { ...r, classification: c, failed: c === null };
      });
      const remaining = out.filter((r) => r.failed).length;
      setResults(out);
      setView("dashboard");
      setNotice(
        remaining > 0
          ? `Restored saved progress for ${saved.parsed.fileName}: ${(out.length - remaining).toLocaleString()} of ${out.length.toLocaleString()} reviews classified. Use Retry Failed Reviews to continue with the remaining ${remaining.toLocaleString()}.`
          : `Restored saved analysis for ${saved.parsed.fileName}.`,
      );
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const step: Step = sample
    ? "dashboard"
    : busy
      ? "classify"
      : view === "dashboard" && results
        ? "dashboard"
        : parsed
          ? "map"
          : "upload";

  function scrollTo(ref: React.RefObject<HTMLDivElement | null>) {
    requestAnimationFrame(() =>
      ref.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }

  function handleStepChange(next: Step) {
    if (sample) {
      if (next === "upload") leaveSample();
      return;
    }
    if (next === "dashboard") {
      if (!results) return;
      setView("dashboard");
      return;
    }
    setView("setup");
    if (next === "map" && parsed) scrollTo(mapRef);
    if (next === "classify" && parsed) scrollTo(classifyRef);
    if (next === "upload") {
      requestAnimationFrame(() =>
        window.scrollTo({ top: 0, behavior: "smooth" }),
      );
    }
  }

  async function handleFile(file: File) {
    setError(null);
    setNotice(null);
    setResults(null);
    setView("setup");
    setFilters(emptyFilters);
    try {
      const next = await parseCsvFile(file);
      const nextMapping = guessMapping(next.columns);
      setParsed(next);
      setMapping(nextMapping);
      void saveProgress({ parsed: next, mapping: nextMapping, classified: [] });
    } catch (e) {
      setParsed(null);
      setMapping(null);
      setError(e instanceof Error ? e.message : "Could not read this CSV.");
    }
  }

  function handleMappingChange(next: ColumnMapping) {
    setMapping(next);
    if (parsed) void saveProgress({ parsed, mapping: next, classified: [] });
    // Mapping changed — previous classifications no longer describe this data.
    if (results) {
      setResults(null);
      setView("setup");
      setFilters(emptyFilters);
      setNotice("Mapping changed. Run Analyze Feedback again to rebuild the dashboard.");
    }
  }

  async function runClassification(
    toRun: ReviewRow[],
    prior: Map<number, Classification>,
  ) {
    setBusy(true);
    setError(null);
    setNotice(null);
    setInsights(null);
    setInsightsError(null);
    setDone(0);
    setTotal(toRun.length);

    // Completed classifications live here and are never dropped when a later
    // batch fails.
    const classified = new Map(prior);
    const batches: ReviewRow[][] = [];
    for (let i = 0; i < toRun.length; i += BATCH_SIZE) {
      batches.push(toRun.slice(i, i + BATCH_SIZE));
    }

    let completed = 0;
    let cursor = 0;
    let fatal: ClassifyErrorCode | null = null;
    const failureCodes: ClassifyErrorCode[] = [];

    // Save after every successful batch so progress survives reloads.
    let saving = Promise.resolve();
    function persist() {
      if (!parsed || !mapping) return;
      const snapshot = [...classified.entries()];
      const p = parsed;
      const m = mapping;
      saving = saving.then(() => saveProgress({ parsed: p, mapping: m, classified: snapshot }));
    }

    async function runBatch(batch: ReviewRow[]) {
      let lastCode: ClassifyErrorCode = "unknown";
      for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
        if (fatal) return;
        try {
          const res = await classify({
            data: { reviews: batch.map((r) => ({ id: r.id, text: r.text })) },
          });
          res.results.forEach((r) => classified.set(r.id, r.classification));
          persist();
          return;
        } catch (err) {
          const { code, message } = decodeClassifyError(err);
          lastCode = code;
          console.error(`[analyze] batch failed (${code})`, message);
          if (isFatalCode(code)) {
            // Every remaining batch would fail the same way — stop instead of
            // burning through them and marking hundreds of rows as failed.
            fatal = code;
            break;
          }
          if (!isRetryableCode(code) || attempt === MAX_ATTEMPTS) break;
          const base = code === "rate_limited" ? 4000 : 1000;
          await sleep(base * 2 ** (attempt - 1) + Math.random() * 500);
        }
      }
      failureCodes.push(lastCode);
    }

    async function worker() {
      while (cursor < batches.length && !fatal) {
        const batch = batches[cursor++]!;
        await runBatch(batch);
        completed += batch.length;
        setDone(Math.min(completed, toRun.length));
      }
    }

    try {
      await Promise.all(
        Array.from({ length: Math.min(CONCURRENCY, batches.length) }, worker),
      );

      const out: ClassifiedReview[] = built.reviews.map((r) => {
        const c = classified.get(r.id) ?? null;
        return { ...r, classification: c, failed: c === null };
      });
      const failedCount = out.filter((r) => r.failed).length;
      const okCount = out.length - failedCount;
      const code = fatal ?? failureCodes[0] ?? "unknown";

      if (okCount === 0) {
        setError(ERROR_COPY[code]);
        setView("setup");
        return;
      }
      setResults(out);
      setView("dashboard");
      if (failedCount > 0) {
        const unattempted = toRun.length - completed;
        setNotice(
          `Dashboard is based on partial data: ${okCount.toLocaleString()} of ${out.length.toLocaleString()} reviews were classified. ${ERROR_COPY[code]}${
            fatal && unattempted > 0
              ? ` Processing stopped early to avoid failing the remaining ${unattempted.toLocaleString()} reviews.`
              : ""
          } Completed results are kept — use Retry Failed Reviews to continue.`,
        );
      }
    } finally {
      setBusy(false);
    }
  }

  function handleAnalyze() {
    if (built.reviews.length === 0) return;
    void runClassification(built.reviews, new Map());
  }

  function handleSelectSample(dataset: SampleDataset) {
    if (busy) return;
    setSampleFilters(emptyFilters);
    setSamplePainPoints(false);
    setSample(dataset);
    window.scrollTo(0, 0);
  }

  function leaveSample() {
    setSample(null);
    setView("setup");
    window.scrollTo(0, 0);
  }

  function handleRetryFailed() {
    if (!results) return;
    const prior = new Map<number, Classification>();
    results.forEach((r) => {
      if (r.classification) prior.set(r.id, r.classification);
    });
    const failedRows = built.reviews.filter((r) => !prior.has(r.id));
    if (failedRows.length === 0) return;
    void runClassification(failedRows, prior);
  }

  async function handleGenerateInsights() {
    if (sample || !results) return;
    setInsightsBusy(true);
    setInsightsError(null);
    try {
      const input = buildInsightInput(
        metrics,
        dashboardReviews,
        filters.product === "all" ? products : [],
      );
      const res = await insightsFn({ data: input });
      setInsights(res.insights);
    } catch (err) {
      const { code, message } = decodeClassifyError(err);
      console.error("[insights] failed", code, message);
      setInsightsError(
        code === "no_credits" || code === "rate_limited" || code === "malformed_response"
          ? ERROR_COPY[code]
          : "Insights could not be generated. Please try again.",
      );
    } finally {
      setInsightsBusy(false);
    }
  }

  function handleViewReviews(
    _label: string,
    filter: Record<string, string>,
    base: Filters | null = null,
  ) {
    if (sample) setSamplePainPoints(Boolean(filter["painPoints"]));
    setDisplayedFilters((f) => ({
      ...(base ?? f),
      sentiment: (filter["sentiment"] as Sentiment) ?? "all",
      type: filter["painPoints"] ? "all" : ((filter["type"] as FeedbackType) ?? "all"),
      theme: (filter["theme"] as Theme) ?? "all",
      query: "",
    }));
    scrollTo(explorerRef);
  }

  const percent = total > 0 ? Math.round((done / total) * 1000) / 10 : 0;
  const failedNow = results ? results.filter((r) => r.failed).length : 0;

  return (
    <div className="min-h-screen bg-paper font-body text-ink">
      <SiteHeader
        step={step}
        available={{
          upload: true,
          map: parsed !== null && !sample,
          classify: parsed !== null && !sample,
          dashboard: displayedResults !== null,
        }}
        onStepChange={handleStepChange}
        fileLabel={
          sample ? null : parsed ? `${parsed.fileName} · ${parsed.rows.length} rows` : null
        }
        onLeaveSample={sample ? leaveSample : undefined}
        onReset={
          parsed && !sample
            ? () => {
                void clearProgress();
                setParsed(null);
                setMapping(null);
                setResults(null);
                setError(null);
                setNotice(null);
                setView("setup");
                setFilters(emptyFilters);
              }
            : undefined
        }
      />

      {!sample && view === "setup" ? (
        <UploadStage
          parsed={parsed}
          mapping={mapping}
          readyCount={built.reviews.length}
          blankSkipped={built.blankSkipped}
          error={error}
          notice={notice}
          busy={busy}
          onFile={handleFile}
          onMappingChange={handleMappingChange}
          onAnalyze={handleAnalyze}
          onSampleSelect={handleSelectSample}
          mapRef={mapRef}
          classifyRef={classifyRef}
        />
      ) : null}

      {!sample && busy ? (
        <section className="mx-auto max-w-[1440px] px-5 pb-16 sm:px-8">
          <div className="rounded-xl border border-line bg-card p-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-muted-foreground">
              Classifying customer feedback…
            </p>
            <div className="mt-3 h-2 rounded-full bg-line">
              <div
                className="h-full rounded-full bg-terracotta transition-[width] duration-300"
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-2 font-mono text-[11px] text-muted-foreground">
              {done.toLocaleString()} / {total.toLocaleString()} completed · {percent.toFixed(1)}%
            </p>
          </div>
        </section>
      ) : null}

      {(sample || view === "dashboard") && displayedResults ? (
        <>
          {sample ? (
            <section
              aria-labelledby="sample-title"
              className="mx-auto max-w-[1440px] px-5 pt-6 sm:px-8"
            >
              <div className="rounded-lg border border-ochre/40 bg-ochre/10 px-4 py-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-ochre-ink">
                  Fictional, pre-classified portfolio sample
                </p>
                <h1 id="sample-title" className="mt-1 font-display text-xl font-semibold">
                  {sample.title}
                </h1>
              </div>
            </section>
          ) : (
            <section className="mx-auto max-w-[1440px] px-5 pb-2 sm:px-8">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-line bg-card px-4 py-3 font-mono text-[11px]">
                <span>
                  Successfully classified: {(displayedResults.length - failedNow).toLocaleString()}
                </span>
                <span className={failedNow > 0 ? "text-terracotta" : ""}>
                  Failed: {failedNow.toLocaleString()}
                </span>
                <span>Total: {displayedResults.length.toLocaleString()}</span>
                {failedNow > 0 ? (
                  <button
                    onClick={handleRetryFailed}
                    disabled={busy}
                    className="ml-auto rounded-md bg-terracotta px-3 py-1.5 text-[11px] uppercase tracking-wider text-primary-foreground disabled:opacity-50"
                  >
                    Retry Failed Reviews
                  </button>
                ) : null}
              </div>
              {notice ? (
                <p className="mt-2 rounded-lg border border-ochre/40 bg-ochre/10 px-4 py-3 font-mono text-[11px] text-ochre-ink">
                  {notice}
                </p>
              ) : null}
            </section>
          )}
          <Dashboard
            metrics={metrics}
            products={products}
            product={displayedFilters.product}
            onProductChange={(v) => setDisplayedFilters((f) => ({ ...f, product: v }))}
            onViewReviews={handleViewReviews}
          />
          {sample ? (
            <ProductInsights
              insights={sample.insights}
              onViewReviews={(label, filter) => handleViewReviews(label, filter, emptyFilters)}
            />
          ) : (
            <ProductInsights
              insights={insights}
              busy={insightsBusy}
              error={insightsError}
              onGenerate={handleGenerateInsights}
              onViewReviews={handleViewReviews}
            />
          )}
          <div ref={explorerRef}>
            <ReviewExplorer
              reviews={displayedResults}
              filters={displayedFilters}
              onFiltersChange={setDisplayedFilters}
              products={products}
              ratings={ratings}
              painPoints={
                sample ? { selected: samplePainPoints, onSelect: setSamplePainPoints } : undefined
              }
            />
          </div>
        </>
      ) : null}
    </div>
  );
}
