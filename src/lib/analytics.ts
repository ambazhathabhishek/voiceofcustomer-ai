import {
  FEEDBACK_TYPES,
  SENTIMENTS,
  THEMES,
  type ClassifiedReview,
  type FeedbackType,
  type Sentiment,
  type Theme,
} from "./taxonomy";

export type TrendPoint = {
  period: string;
  label: string;
  total: number;
  Positive: number;
  Neutral: number;
  Negative: number;
  counts: { Positive: number; Neutral: number; Negative: number };
};

export type Metrics = {
  total: number;
  classified: number;
  failed: number;
  averageRating: number | null;
  ratedCount: number;
  positivePct: number;
  featureRequests: number;
  sentiment: { name: Sentiment; count: number; pct: number }[];
  types: { name: FeedbackType; count: number; pct: number }[];
  themes: { name: Theme; count: number; pct: number }[];
  painPoints: { name: Theme; count: number; pct: number }[];
  featureRequestThemes: { name: Theme; count: number }[];
  ratingDistribution: { bucket: string; count: number }[] | null;
  sentimentTrend: TrendPoint[] | null;
};

function pct(part: number, whole: number) {
  return whole === 0 ? 0 : Math.round((part / whole) * 1000) / 10;
}

export function computeMetrics(reviews: ClassifiedReview[]): Metrics {
  const classified = reviews.filter((r) => r.classification);
  const base = classified.length;

  const ratings = reviews
    .map((r) => r.rating)
    .filter((r): r is number => r !== null);
  const averageRating =
    ratings.length > 0
      ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 100) /
        100
      : null;

  const countBy = <T extends string>(
    keys: readonly T[],
    get: (r: ClassifiedReview) => T | undefined,
  ) =>
    keys
      .map((name) => {
        const count = classified.filter((r) => get(r) === name).length;
        return { name, count, pct: pct(count, base) };
      })
      .filter((x) => x.count > 0);

  const sentiment = SENTIMENTS.map((name) => {
    const count = classified.filter(
      (r) => r.classification!.sentiment === name,
    ).length;
    return { name, count, pct: pct(count, base) };
  });

  const types = countBy(
    FEEDBACK_TYPES,
    (r) => r.classification?.feedbackType,
  ).sort((a, b) => b.count - a.count);

  const themes = countBy(THEMES, (r) => r.classification?.theme).sort(
    (a, b) => b.count - a.count,
  );

  const painReviews = classified.filter(
    (r) =>
      r.classification!.feedbackType === "Complaint" ||
      r.classification!.feedbackType === "Bug Report",
  );
  const painPoints = THEMES.map((name) => {
    const count = painReviews.filter(
      (r) => r.classification!.theme === name,
    ).length;
    return { name, count, pct: pct(count, painReviews.length) };
  })
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count);

  let ratingDistribution: Metrics["ratingDistribution"] = null;
  if (ratings.length > 0) {
    const buckets = new Map<string, number>();
    ratings.forEach((r) => {
      const key = String(Math.round(r));
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    });
    ratingDistribution = [...buckets.entries()]
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .map(([bucket, count]) => ({
        bucket: `${bucket} Star${bucket === "1" ? "" : "s"}`,
        count,
      }));
  }

  // Monthly sentiment as a share of that month's classified reviews, so
  // months with more reviews don't look more emotional. Unparseable dates and
  // months with zero classified reviews produce no point.
  let sentimentTrend: Metrics["sentimentTrend"] = null;
  const byPeriod = new Map<string, { Positive: number; Neutral: number; Negative: number }>();
  classified.forEach((r) => {
    if (!r.date) return;
    const d = new Date(r.date);
    if (Number.isNaN(d.getTime())) return;
    const period = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const entry = byPeriod.get(period) ?? { Positive: 0, Neutral: 0, Negative: 0 };
    entry[r.classification!.sentiment] += 1;
    byPeriod.set(period, entry);
  });
  if (byPeriod.size > 0) {
    sentimentTrend = [...byPeriod.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([period, c]) => {
        const total = c.Positive + c.Neutral + c.Negative;
        const [y, mo] = period.split("-").map(Number);
        return {
          period,
          label: new Date(y!, mo! - 1, 1).toLocaleString("en-US", {
            month: "short",
            year: "numeric",
          }),
          total,
          Positive: pct(c.Positive, total),
          Neutral: pct(c.Neutral, total),
          Negative: pct(c.Negative, total),
          counts: c,
        };
      });
  }

  return {
    total: reviews.length,
    classified: base,
    failed: reviews.filter((r) => r.failed).length,
    averageRating,
    ratedCount: ratings.length,
    positivePct: pct(
      classified.filter((r) => r.classification!.sentiment === "Positive")
        .length,
      base,
    ),
    featureRequests: classified.filter(
      (r) => r.classification!.feedbackType === "Feature Request",
    ).length,
    sentiment,
    types,
    themes,
    painPoints,
    featureRequestThemes: THEMES.map((name) => ({
      name,
      count: classified.filter(
        (r) =>
          r.classification!.feedbackType === "Feature Request" &&
          r.classification!.theme === name,
      ).length,
    }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count),
    ratingDistribution,
    sentimentTrend,
  };
}

export type Filters = {
  product: string | "all";
  sentiment: Sentiment | "all";
  type: FeedbackType | "all";
  theme: Theme | "all";
  rating: string | "all";
  query: string;
};

export const emptyFilters: Filters = {
  product: "all",
  sentiment: "all",
  type: "all",
  theme: "all",
  rating: "all",
  query: "",
};

export function applyFilters(
  reviews: ClassifiedReview[],
  filters: Filters,
): ClassifiedReview[] {
  return reviews.filter((r) => {
    if (filters.product !== "all" && r.product !== filters.product) return false;
    if (
      filters.sentiment !== "all" &&
      r.classification?.sentiment !== filters.sentiment
    )
      return false;
    if (filters.type !== "all" && r.classification?.feedbackType !== filters.type)
      return false;
    if (filters.theme !== "all" && r.classification?.theme !== filters.theme)
      return false;
    if (
      filters.rating !== "all" &&
      (r.rating === null || String(Math.round(r.rating)) !== filters.rating)
    )
      return false;
    if (
      filters.query &&
      !r.text.toLowerCase().includes(filters.query.toLowerCase())
    )
      return false;
    return true;
  });
}

/** Compact, pre-calculated statistics handed to the AI for interpretation. */
export function buildInsightInput(
  m: Metrics,
  reviews: ClassifiedReview[],
  products: string[],
) {
  const classified = reviews.filter((r) => r.classification);
  const productBreakdown = products.slice(0, 8).map((p) => {
    const sub = computeMetrics(reviews.filter((r) => r.product === p));
    return {
      product: p,
      classified: sub.classified,
      positive_pct: sub.positivePct,
      negative_pct: sub.sentiment.find((s) => s.name === "Negative")?.pct ?? 0,
      top_pain_point: sub.painPoints[0]?.name ?? null,
    };
  });
  const stats = {
    total_uploaded: m.total,
    successfully_classified: m.classified,
    failed: m.failed,
    average_rating: m.averageRating,
    sentiment_pct_of_classified: m.sentiment.map((s) => ({ name: s.name, count: s.count, pct: s.pct })),
    feedback_types: m.types,
    themes: m.themes,
    pain_points_pct_of_complaints_and_bugs: m.painPoints,
    feature_requests_by_theme: m.featureRequestThemes,
    products: productBreakdown.length > 1 ? productBreakdown : undefined,
    monthly_sentiment_pct: m.sentimentTrend?.map((t) => ({
      month: t.period,
      sample_size: t.total,
      positive_pct: t.Positive,
      neutral_pct: t.Neutral,
      negative_pct: t.Negative,
    })),
  };
  // A few genuine review excerpts from the largest groups, for grounding only.
  const examples: { sentiment: string; type: string; theme: string; text: string }[] = [];
  const seen = new Map<string, number>();
  for (const r of classified) {
    const c = r.classification!;
    const key = `${c.feedbackType}|${c.theme}`;
    const n = seen.get(key) ?? 0;
    if (n >= 2) continue;
    seen.set(key, n + 1);
    examples.push({ sentiment: c.sentiment, type: c.feedbackType, theme: c.theme, text: r.text.slice(0, 400) });
    if (examples.length >= 30) break;
  }
  return { stats, examples };
}
