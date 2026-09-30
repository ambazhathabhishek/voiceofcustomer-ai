import Papa from "papaparse";

import type { ReviewRow } from "./taxonomy";

export type ParsedCsv = {
  columns: string[];
  rows: Record<string, string>[];
  fileName: string;
  fileSize: number;
};

export function parseCsvFile(file: File): Promise<ParsedCsv> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h) => h.trim(),
      complete: (res) => {
        const columns = (res.meta.fields ?? []).filter((c) => c && c.length > 0);
        if (columns.length === 0) {
          reject(new Error("No column headers found in this CSV."));
          return;
        }
        const rows = res.data.filter(
          (r) => r && Object.values(r).some((v) => (v ?? "").toString().trim()),
        );
        if (rows.length === 0) {
          reject(new Error("This CSV has headers but no data rows."));
          return;
        }
        resolve({
          columns,
          rows,
          fileName: file.name,
          fileSize: file.size,
        });
      },
      error: (err) => reject(new Error(err.message || "Could not read this CSV.")),
    });
  });
}

export type ColumnMapping = {
  text: string;
  rating: string | null;
  date: string | null;
  product: string | null;
};

type FieldKey = keyof ColumnMapping;

// Highest-confidence signals first. `exact` beats `contains`, and `avoid`
// disqualifies a column outright so e.g. Review_Date never lands on `text`.
const RULES: Record<
  FieldKey,
  { exact: string[]; contains: string[]; avoid: string[] }
> = {
  text: {
    exact: [
      "reviewtext",
      "review",
      "reviewbody",
      "feedback",
      "feedbacktext",
      "comment",
      "comments",
      "text",
      "body",
      "message",
      "content",
      "description",
      "verbatim",
    ],
    contains: ["reviewtext", "feedback", "comment", "review", "text", "body", "message", "content"],
    avoid: ["date", "time", "rating", "star", "score", "id", "count", "url", "name", "email"],
  },
  rating: {
    exact: ["starrating", "rating", "ratings", "stars", "star", "score", "nps", "rate"],
    contains: ["rating", "stars", "star", "score", "nps"],
    avoid: ["date", "time", "text", "comment", "count", "id"],
  },
  date: {
    exact: [
      "reviewdate",
      "date",
      "createdat",
      "created",
      "timestamp",
      "time",
      "submittedat",
      "datetime",
      "postedat",
    ],
    contains: ["date", "createdat", "timestamp", "submitted", "postedat", "time"],
    avoid: ["update", "text", "rating"],
  },
  product: {
    exact: [
      "app",
      "appname",
      "product",
      "productname",
      "application",
      "platform",
      "service",
      "sku",
      "item",
      "brand",
    ],
    contains: ["product", "appname", "application", "platform", "service", "sku"],
    avoid: ["date", "time", "rating", "text", "comment", "review"],
  },
};

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

function score(column: string, key: FieldKey): number {
  const rule = RULES[key];
  const n = normalize(column);
  if (rule.avoid.some((a) => n.includes(a)) && !rule.exact.includes(n)) return 0;
  const exactIndex = rule.exact.indexOf(n);
  if (exactIndex !== -1) return 1000 - exactIndex;
  const containsIndex = rule.contains.findIndex((c) => n.includes(c));
  if (containsIndex !== -1) return 500 - containsIndex;
  return 0;
}

// Resolve the strongest column/field pairings first, and never let one column
// be auto-assigned to two fields.
export function guessMapping(columns: string[]): ColumnMapping {
  const candidates: { column: string; key: FieldKey; score: number }[] = [];
  const keys: FieldKey[] = ["text", "rating", "date", "product"];
  columns.forEach((column) => {
    keys.forEach((key) => {
      const s = score(column, key);
      if (s > 0) candidates.push({ column, key, score: s });
    });
  });
  candidates.sort((a, b) => b.score - a.score);

  const takenColumns = new Set<string>();
  const assigned: Partial<Record<FieldKey, string>> = {};
  candidates.forEach(({ column, key, score: s }) => {
    if (s <= 0) return;
    if (assigned[key] || takenColumns.has(column)) return;
    assigned[key] = column;
    takenColumns.add(column);
  });

  // Required field fallback: first column not already claimed by another field.
  const textFallback =
    assigned.text ?? columns.find((c) => !takenColumns.has(c)) ?? columns[0]!;

  return {
    text: textFallback,
    rating: assigned.rating ?? null,
    date: assigned.date ?? null,
    product: assigned.product ?? null,
  };
}

function toNumber(value: string | undefined): number | null {
  if (!value) return null;
  const n = Number(String(value).replace(/[^\d.,-]/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function toDate(value: string | undefined): string | null {
  if (!value) return null;
  const d = new Date(value.trim());
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

export function buildReviews(
  parsed: ParsedCsv,
  mapping: ColumnMapping,
): { reviews: ReviewRow[]; blankSkipped: number } {
  const reviews: ReviewRow[] = [];
  let blankSkipped = 0;
  parsed.rows.forEach((row, index) => {
    const text = (row[mapping.text] ?? "").toString().trim();
    if (!text) {
      blankSkipped += 1;
      return;
    }
    reviews.push({
      id: index,
      text,
      rating: mapping.rating ? toNumber(row[mapping.rating]) : null,
      date: mapping.date ? toDate(row[mapping.date]) : null,
      product: mapping.product
        ? (row[mapping.product] ?? "").toString().trim() || null
        : null,
    });
  });
  return { reviews, blankSkipped };
}
