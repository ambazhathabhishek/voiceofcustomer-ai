import assert from "node:assert/strict";
import { test } from "node:test";

import Papa from "papaparse";

import { applyFilters, computeMetrics, emptyFilters } from "../src/lib/analytics";
import { buildReviews, guessMapping } from "../src/lib/csv";
import { SAMPLE_DATASETS, sampleCsv } from "../src/lib/sample-datasets";
import { FEEDBACK_TYPES, SENTIMENTS, THEMES } from "../src/lib/taxonomy";

function counts<T>(values: T[]): Map<T, number> {
  const result = new Map<T, number>();
  for (const value of values) result.set(value, (result.get(value) ?? 0) + 1);
  return result;
}

const columns = ["Review_Text", "Star_Rating", "Review_Date", "Product"];

test("the library has five distinct datasets and 375 original reviews", () => {
  assert.equal(SAMPLE_DATASETS.length, 5);
  assert.equal(new Set(SAMPLE_DATASETS.map(({ id }) => id)).size, 5);
  const reviews = SAMPLE_DATASETS.flatMap((sample) => sample.reviews);
  assert.equal(reviews.length, 375);
  assert.equal(new Set(reviews.map(({ text }) => text.trim().toLowerCase())).size, 375);
  const sentimentProfiles = SAMPLE_DATASETS.map(({ reviews }) =>
    SENTIMENTS.map(
      (sentiment) => reviews.filter((row) => row.classification?.sentiment === sentiment).length,
    ).join(),
  );
  assert.equal(new Set(sentimentProfiles).size, 5);
});

for (const sample of SAMPLE_DATASETS) {
  test(`${sample.title} has valid labels, ratings, dates, and a round-trip CSV`, () => {
    assert.equal(sample.reviews.length, 75);
    assert.equal(new Set(sample.reviews.map(({ id }) => id)).size, 75);
    for (const row of sample.reviews) {
      assert.ok(row.text.trim());
      assert.ok(row.classification);
      assert.ok(SENTIMENTS.includes(row.classification.sentiment));
      assert.ok(FEEDBACK_TYPES.includes(row.classification.feedbackType));
      assert.ok(THEMES.includes(row.classification.theme));
      assert.ok(
        row.rating !== null && Number.isInteger(row.rating) && row.rating >= 1 && row.rating <= 5,
      );
      assert.ok(row.date && /^\d{4}-\d{2}-\d{2}$/.test(row.date));
      assert.equal(new Date(row.date).toISOString().slice(0, 10), row.date);
      assert.ok(row.product?.trim());
    }

    const csv = sampleCsv(sample);
    const parsed = Papa.parse<Record<string, string>>(csv, { header: true });
    assert.deepEqual(parsed.errors, []);
    assert.deepEqual(parsed.meta.fields, columns);
    const mapped = buildReviews(
      { columns, rows: parsed.data, fileName: `${sample.id}.csv`, fileSize: csv.length },
      guessMapping(columns),
    );
    assert.equal(mapped.blankSkipped, 0);
    assert.deepEqual(
      mapped.reviews,
      sample.reviews.map(({ id, text, rating, date, product }) => ({
        id,
        text,
        rating,
        date,
        product,
      })),
    );
  });

  test(`${sample.title} drives metrics, product filters, and three evidence-backed insights`, () => {
    const { reviews } = sample;
    const metrics = computeMetrics(reviews);
    assert.equal(metrics.classified, 75);
    assert.equal(metrics.total, 75);
    assert.equal(metrics.failed, 0);
    assert.equal(metrics.ratedCount, 75);
    assert.equal(
      metrics.averageRating,
      Number(
        (reviews.reduce((sum, { rating }) => sum + (rating ?? 0), 0) / reviews.length).toFixed(2),
      ),
    );
    for (const [groups, values] of [
      [metrics.sentiment, reviews.map(({ classification }) => classification?.sentiment)],
      [metrics.types, reviews.map(({ classification }) => classification?.feedbackType)],
      [metrics.themes, reviews.map(({ classification }) => classification?.theme)],
    ] as const) {
      const expected = counts<string | undefined>(values);
      assert.equal(
        groups.reduce((sum, group) => sum + group.count, 0),
        reviews.length,
      );
      for (const group of groups) {
        assert.equal(group.count, expected.get(group.name));
        assert.equal(group.pct, Number(((group.count * 100) / reviews.length).toFixed(1)));
      }
    }
    const painReviews = reviews.filter(
      ({ classification }) =>
        classification?.feedbackType === "Complaint" ||
        classification?.feedbackType === "Bug Report",
    );
    const painThemes = counts(painReviews.map(({ classification }) => classification?.theme));
    assert.deepEqual(
      new Map(metrics.painPoints.map(({ name, count }) => [name, count])),
      painThemes,
    );
    const requests = reviews.filter(
      ({ classification }) => classification?.feedbackType === "Feature Request",
    );
    assert.equal(metrics.featureRequests, requests.length);
    assert.deepEqual(
      new Map(metrics.featureRequestThemes.map(({ name, count }) => [name, count])),
      counts(requests.map(({ classification }) => classification?.theme)),
    );
    const ratings = counts(reviews.map(({ rating }) => rating));
    assert.deepEqual(
      metrics.ratingDistribution,
      [1, 2, 3, 4, 5].map((rating) => ({
        bucket: `${rating} ${rating === 1 ? "Star" : "Stars"}`,
        count: ratings.get(rating),
      })),
    );
    assert.equal(metrics.sentimentTrend?.length, 6);
    for (const point of metrics.sentimentTrend ?? []) {
      const month = reviews.filter(({ date }) => date?.startsWith(point.period));
      assert.equal(point.total, month.length);
      const sentiments = counts(month.map(({ classification }) => classification?.sentiment));
      for (const sentiment of SENTIMENTS) {
        assert.equal(point.counts[sentiment], sentiments.get(sentiment) ?? 0);
      }
    }
    const products = counts(reviews.map(({ product }) => product));
    assert.equal(products.size, 4);
    for (const [product, n] of products) {
      assert.ok(product);
      assert.equal(computeMetrics(applyFilters(reviews, { ...emptyFilters, product })).total, n);
    }
    assert.equal(sample.insights.length, 3);
    for (const { evidence, title, observation, whyItMatters, suggestedAction } of sample.insights) {
      assert.ok(title && observation && whyItMatters && suggestedAction);
      assert.ok(evidence?.type && evidence.theme);
      const matching = reviews.filter(
        ({ classification }) =>
          classification?.feedbackType === evidence.type &&
          classification?.theme === evidence.theme &&
          (!evidence.sentiment || classification?.sentiment === evidence.sentiment),
      );
      assert.ok(matching.length > 0, title);
    }
  });
}
