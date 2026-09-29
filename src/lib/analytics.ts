import {
  FEEDBACK_TYPES,
  SENTIMENTS,
  THEMES,
  type ClassifiedReview,
  type FeedbackType,
  type Sentiment,
  type Theme,
} from "./taxonomy";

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
  sentimentOverTime:
    | { period: string; Positive: number; Neutral: number; Negative: number }[]
    | null;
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
      .map(([bucket, count]) => ({ bucket, count }));
  }

  let sentimentOverTime: Metrics["sentimentOverTime"] = null;
  const dated = classified.filter((r) => r.date);
  if (dated.length > 0) {
    const byPeriod = new Map<
      string,
      { Positive: number; Neutral: number; Negative: number }
    >();
    dated.forEach((r) => {
      const period = r.date!.slice(0, 7);
      const entry =
        byPeriod.get(period) ?? { Positive: 0, Neutral: 0, Negative: 0 };
      entry[r.classification!.sentiment] += 1;
      byPeriod.set(period, entry);
    });
    sentimentOverTime = [...byPeriod.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([period, v]) => ({ period, ...v }));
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
    sentimentOverTime,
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
