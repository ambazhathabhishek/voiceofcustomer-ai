import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useRef, useState } from "react";

import { Dashboard } from "@/components/voc/Dashboard";
import { ReviewExplorer } from "@/components/voc/ReviewExplorer";
import { SiteHeader, type Step } from "@/components/voc/SiteHeader";
import { UploadStage } from "@/components/voc/UploadStage";
import { computeMetrics, emptyFilters, type Filters } from "@/lib/analytics";
import {
  classifyReviews,
  decodeClassifyError,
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
import type { ClassifiedReview, FeedbackType, Sentiment, Theme } from "@/lib/taxonomy";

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
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [view, setView] = useState<"setup" | "dashboard">("setup");

  const built = useMemo(
    () =>
      parsed && mapping
        ? buildReviews(parsed, mapping)
        : { reviews: [], blankSkipped: 0 },
    [parsed, mapping],
  );

  const products = useMemo(() => {
    const set = new Set<string>();
    (results ?? []).forEach((r) => {
      if (r.product) set.add(r.product);
    });
    return [...set].sort();
  }, [results]);

  const ratings = useMemo(() => {
    const set = new Set<string>();
    (results ?? []).forEach((r) => {
      if (r.rating !== null) set.add(String(Math.round(r.rating)));
    });
    return [...set].sort((a, b) => Number(a) - Number(b));
  }, [results]);

  const dashboardReviews = useMemo(
    () =>
      (results ?? []).filter(
        (r) => filters.product === "all" || r.product === filters.product,
      ),
    [results, filters.product],
  );

  const metrics = useMemo(
    () => computeMetrics(dashboardReviews),
    [dashboardReviews],
  );

  const step: Step = busy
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
      setParsed(next);
      setMapping(guessMapping(next.columns));
    } catch (e) {
      setParsed(null);
      setMapping(null);
      setError(e instanceof Error ? e.message : "Could not read this CSV.");
    }
  }

  function handleMappingChange(next: ColumnMapping) {
    setMapping(next);
    // Mapping changed — previous classifications no longer describe this data.
    if (results) {
      setResults(null);
      setView("setup");
      setFilters(emptyFilters);
      setNotice("Mapping changed. Run Analyze Feedback again to rebuild the dashboard.");
    }
  }

  async function handleAnalyze() {
    if (built.reviews.length === 0) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    setDone(0);
    setTotal(built.reviews.length);

    const byId = new Map(built.reviews.map((r) => [r.id, r]));
    const classified = new Map<number, ClassifiedReview["classification"]>();

    const batches: (typeof built.reviews)[] = [];
    for (let i = 0; i < built.reviews.length; i += BATCH_SIZE) {
      batches.push(built.reviews.slice(i, i + BATCH_SIZE));
    }

    let completed = 0;
    let cursor = 0;
    const failureCodes: ClassifyErrorCode[] = [];

    async function runBatch(batch: (typeof built.reviews)[number][]) {
      let lastCode: ClassifyErrorCode = "unknown";
      for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
        try {
          const res = await classify({
            data: { reviews: batch.map((r) => ({ id: r.id, text: r.text })) },
          });
          res.results.forEach((r) => classified.set(r.id, r.classification));
          return;
        } catch (err) {
          const { code, message } = decodeClassifyError(err);
          lastCode = code;
          console.error(`[analyze] batch failed (${code})`, message);
          if (!isRetryableCode(code) || attempt === MAX_ATTEMPTS) break;
          await sleep(600 * 2 ** (attempt - 1) + Math.random() * 300);
        }
      }
      failureCodes.push(lastCode);
    }

    async function worker() {
      while (cursor < batches.length) {
        const batch = batches[cursor++]!;
        await runBatch(batch);
        completed += batch.length;
        setDone(Math.min(completed, built.reviews.length));
      }
    }

    try {
      await Promise.all(
        Array.from({ length: Math.min(CONCURRENCY, batches.length) }, worker),
      );

      const out: ClassifiedReview[] = built.reviews.map((r) => {
        const c = classified.get(r.id) ?? null;
        return { ...byId.get(r.id)!, classification: c, failed: c === null };
      });

      const failedCount = out.filter((r) => r.failed).length;

      if (failedCount === out.length) {
        const code = failureCodes[0] ?? "unknown";
        setError(ERROR_COPY[code]);
        setView("setup");
      } else {
        setResults(out);
        setView("dashboard");
        if (failedCount > 0) {
          const code = failureCodes[0] ?? "unknown";
          setNotice(
            `${failedCount.toLocaleString()} of ${out.length.toLocaleString()} reviews could not be classified. ${ERROR_COPY[code]}`,
          );
        }
      }
    } finally {
      setBusy(false);
    }
  }

  function handleViewReviews(_label: string, filter: Record<string, string>) {
    setFilters((f) => ({
      ...f,
      sentiment: (filter["sentiment"] as Sentiment) ?? "all",
      type: filter["painPoints"]
        ? "all"
        : ((filter["type"] as FeedbackType) ?? "all"),
      theme: (filter["theme"] as Theme) ?? "all",
      query: "",
    }));
    scrollTo(explorerRef);
  }

  const percent = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className="min-h-screen bg-paper font-body text-ink">
      <SiteHeader
        step={step}
        available={{
          upload: true,
          map: parsed !== null,
          classify: parsed !== null,
          dashboard: results !== null,
        }}
        onStepChange={handleStepChange}
        fileLabel={
          parsed ? `${parsed.fileName} · ${parsed.rows.length} rows` : null
        }
        onReset={
          parsed
            ? () => {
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

      {view === "setup" ? (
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
          mapRef={mapRef}
          classifyRef={classifyRef}
        />
      ) : null}

      {busy ? (
        <section className="mx-auto max-w-[1440px] px-5 pb-16 sm:px-8">
          <div className="rounded-xl border border-line bg-card p-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-muted-foreground">
              Classifying reviews
            </p>
            <div className="mt-3 h-2 rounded-full bg-line">
              <div
                className="h-full rounded-full bg-terracotta transition-[width] duration-300"
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-2 font-mono text-[11px] text-muted-foreground">
              Classified {done.toLocaleString()} of {total.toLocaleString()}{" "}
              reviews · {percent}%
            </p>
          </div>
        </section>
      ) : null}

      {view === "dashboard" && results ? (
        <>
          {notice ? (
            <section className="mx-auto max-w-[1440px] px-5 pb-2 sm:px-8">
              <p className="rounded-lg border border-ochre/40 bg-ochre/10 px-4 py-3 font-mono text-[11px] text-ochre-ink">
                {notice}
              </p>
            </section>
          ) : null}
          <Dashboard
            metrics={metrics}
            products={products}
            product={filters.product}
            onProductChange={(v) => setFilters((f) => ({ ...f, product: v }))}
            onViewReviews={handleViewReviews}
          />
          <div ref={explorerRef}>
            <ReviewExplorer
              reviews={results}
              filters={filters}
              onFiltersChange={setFilters}
              products={products}
              ratings={ratings}
            />
          </div>
        </>
      ) : null}
    </div>
  );
}
