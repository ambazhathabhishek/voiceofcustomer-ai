import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useRef, useState } from "react";

import { Dashboard } from "@/components/voc/Dashboard";
import { ReviewExplorer } from "@/components/voc/ReviewExplorer";
import { SiteHeader } from "@/components/voc/SiteHeader";
import { UploadStage } from "@/components/voc/UploadStage";
import { applyFilters, computeMetrics, emptyFilters, type Filters } from "@/lib/analytics";
import { classifyReviews } from "@/lib/classify.functions";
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

const BATCH_SIZE = 20;

function Index() {
  const classify = useServerFn(classifyReviews);
  const explorerRef = useRef<HTMLDivElement>(null);

  const [parsed, setParsed] = useState<ParsedCsv | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<ClassifiedReview[] | null>(null);
  const [filters, setFilters] = useState<Filters>(emptyFilters);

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

  async function handleFile(file: File) {
    setError(null);
    setResults(null);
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

  async function handleAnalyze() {
    if (built.reviews.length === 0) return;
    setBusy(true);
    setError(null);
    setProgress(0);

    const byId = new Map(built.reviews.map((r) => [r.id, r]));
    const classified = new Map<number, ClassifiedReview["classification"]>();

    const batches: (typeof built.reviews)[] = [];
    for (let i = 0; i < built.reviews.length; i += BATCH_SIZE) {
      batches.push(built.reviews.slice(i, i + BATCH_SIZE));
    }

    let done = 0;
    const CONCURRENCY = 3;
    let cursor = 0;

    async function worker() {
      while (cursor < batches.length) {
        const batch = batches[cursor++]!;
        try {
          const res = await classify({
            data: {
              reviews: batch.map((r) => ({ id: r.id, text: r.text })),
            },
          });
          res.results.forEach((r) => classified.set(r.id, r.classification));
        } catch {
          // batch failed; its reviews stay unclassified
        }
        done += batch.length;
        setProgress(Math.min(100, Math.round((done / built.reviews.length) * 100)));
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
      if (out.every((r) => r.failed)) {
        setError(
          "Classification failed for every review. Please try again in a moment.",
        );
      } else {
        setResults(out);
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
    requestAnimationFrame(() =>
      explorerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }

  const explorerReviews = useMemo(() => {
    const base = results ?? [];
    return applyFilters(base, { ...emptyFilters, product: filters.product })
      .length === base.length
      ? base
      : base;
  }, [results, filters.product]);

  return (
    <div className="min-h-screen bg-paper font-body text-ink">
      <SiteHeader
        step={results ? "dashboard" : parsed ? "map" : "upload"}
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
                setFilters(emptyFilters);
              }
            : undefined
        }
      />

      {!results ? (
        <UploadStage
          parsed={parsed}
          mapping={mapping}
          readyCount={built.reviews.length}
          blankSkipped={built.blankSkipped}
          error={error}
          busy={busy}
          onFile={handleFile}
          onMappingChange={setMapping}
          onAnalyze={handleAnalyze}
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
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-2 font-mono text-[11px] text-muted-foreground">
              {progress}% complete
            </p>
          </div>
        </section>
      ) : null}

      {results ? (
        <>
          <Dashboard
            metrics={metrics}
            products={products}
            product={filters.product}
            onProductChange={(v) => setFilters((f) => ({ ...f, product: v }))}
            onViewReviews={handleViewReviews}
          />
          <div ref={explorerRef}>
            <ReviewExplorer
              reviews={explorerReviews}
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
