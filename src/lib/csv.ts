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

const HINTS: Record<keyof ColumnMapping, string[]> = {
  text: ["review", "feedback", "comment", "text", "body", "message", "content"],
  rating: ["rating", "stars", "star", "score", "nps"],
  date: ["date", "time", "created", "submitted", "at"],
  product: ["product", "app", "sku", "platform", "service", "item"],
};

export function guessMapping(columns: string[]): ColumnMapping {
  const pick = (key: keyof ColumnMapping) => {
    const hints = HINTS[key];
    const found = columns.find((c) =>
      hints.some((h) => c.toLowerCase().includes(h)),
    );
    return found ?? null;
  };
  return {
    text: pick("text") ?? columns[0]!,
    rating: pick("rating"),
    date: pick("date"),
    product: pick("product"),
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
