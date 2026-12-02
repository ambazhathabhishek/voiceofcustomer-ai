import { useRef, useState, type RefObject } from "react";

import type { ColumnMapping, ParsedCsv } from "@/lib/csv";
import type { SampleDataset } from "@/lib/sample-datasets";
import { SampleDatasets } from "@/components/voc/SampleDatasets";

type Props = {
  parsed: ParsedCsv | null;
  mapping: ColumnMapping | null;
  readyCount: number;
  blankSkipped: number;
  error: string | null;
  notice?: string | null | undefined;
  busy: boolean;
  onFile: (file: File) => void;
  onMappingChange: (mapping: ColumnMapping) => void;
  onAnalyze: () => void;
  onSampleSelect: (sample: SampleDataset) => void;
  mapRef?: RefObject<HTMLDivElement | null> | undefined;
  classifyRef?: RefObject<HTMLDivElement | null> | undefined;
};

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function Field({
  label,
  required,
  value,
  columns,
  onChange,
}: {
  label: string;
  required?: boolean;
  value: string | null;
  columns: string[];
  onChange: (value: string | null) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 py-2">
      <span className="text-sm">
        {label}
        {required ? (
          <span className="ml-1.5 font-mono text-[10px] uppercase text-terracotta">
            required
          </span>
        ) : (
          <span className="ml-1.5 font-mono text-[10px] uppercase text-muted-foreground">
            optional
          </span>
        )}
      </span>
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
        className="max-w-[55%] rounded-md border border-line bg-paper px-2.5 py-1.5 font-mono text-xs text-ink outline-none focus:border-terracotta"
      >
        {!required ? <option value="">— none —</option> : null}
        {columns.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
    </label>
  );
}

export function UploadStage({
  parsed,
  mapping,
  readyCount,
  blankSkipped,
  error,
  notice,
  busy,
  onFile,
  onMappingChange,
  onAnalyze,
  onSampleSelect,
  mapRef,
  classifyRef,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <>
      <section className="mx-auto max-w-[1440px] px-5 pb-12 pt-14 sm:px-8">
        <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.25em] text-terracotta">
          From raw reviews to roadmap
        </p>
        <h1 className="max-w-4xl font-display text-4xl font-semibold leading-[1.05] sm:text-5xl md:text-6xl">
          VoiceOfCustomer AI
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          Turn customer feedback into product intelligence. Upload a CSV, tell us
          which column holds the reviews, and every row gets tagged with
          sentiment, feedback type, and theme.
        </p>
      </section>

      <SampleDatasets onExplore={onSampleSelect} analysisInProgress={busy} />

      <section className="mx-auto max-w-[1440px] px-5 pb-16 sm:px-8">
        <div className="grid gap-5 md:grid-cols-3">
          <div className="relative rounded-xl border border-line bg-card p-6">
            <span className="absolute right-5 top-3 font-display text-6xl font-semibold text-line">
              1
            </span>
            <div className="grid size-11 place-items-center rounded-lg bg-terracotta/10 font-mono font-semibold text-terracotta">
              ↑
            </div>
            <h3 className="mt-4 font-display text-xl font-semibold">
              Upload your CSV
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Drop a file of reviews, tickets, or app-store comments. Columns are
              detected automatically.
            </p>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onFile(file);
                e.target.value = "";
              }}
            />
            <button
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) onFile(file);
              }}
              className={`mt-4 w-full rounded-lg border border-dashed p-3 text-left font-mono text-[11px] transition-colors ${
                dragging
                  ? "border-terracotta bg-terracotta/5 text-terracotta"
                  : "border-line text-muted-foreground hover:border-terracotta"
              }`}
            >
              {parsed
                ? `${parsed.fileName} · ${formatSize(parsed.fileSize)} · ${parsed.rows.length} rows`
                : "drop csv here or click to browse"}
            </button>
            {error ? (
              <p className="mt-3 font-mono text-[11px] text-terracotta">{error}</p>
            ) : null}
            {!error && notice ? (
              <p className="mt-3 font-mono text-[11px] text-ochre-ink">{notice}</p>
            ) : null}
          </div>

          <div
            ref={mapRef}
            className="relative scroll-mt-20 rounded-xl border border-line bg-card p-6"
          >
            <span className="absolute right-5 top-3 font-display text-6xl font-semibold text-line">
              2
            </span>
            <div className="grid size-11 place-items-center rounded-lg bg-teal/10 font-mono font-semibold text-teal">
              ⇄
            </div>
            <h3 className="mt-4 font-display text-xl font-semibold">
              Map your columns
            </h3>
            {parsed && mapping ? (
              <div className="mt-3 divide-y divide-line">
                <Field
                  label="Feedback / review text"
                  required
                  value={mapping.text}
                  columns={parsed.columns}
                  onChange={(v) =>
                    onMappingChange({ ...mapping, text: v ?? mapping.text })
                  }
                />
                <Field
                  label="Rating"
                  value={mapping.rating}
                  columns={parsed.columns}
                  onChange={(v) => onMappingChange({ ...mapping, rating: v })}
                />
                <Field
                  label="Date"
                  value={mapping.date}
                  columns={parsed.columns}
                  onChange={(v) => onMappingChange({ ...mapping, date: v })}
                />
                <Field
                  label="Product / app"
                  value={mapping.product}
                  columns={parsed.columns}
                  onChange={(v) => onMappingChange({ ...mapping, product: v })}
                />
              </div>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Point us at the review text, and optionally the rating, date, and
                product columns.
              </p>
            )}
          </div>

          <div
            ref={classifyRef}
            className="relative scroll-mt-20 rounded-xl border border-line bg-card p-6"
          >
            <span className="absolute right-5 top-3 font-display text-6xl font-semibold text-line">
              3
            </span>
            <div className="grid size-11 place-items-center rounded-lg bg-forest/10 font-mono font-semibold text-forest">
              ✦
            </div>
            <h3 className="mt-4 font-display text-xl font-semibold">
              AI classifies
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Each row is tagged with sentiment, feedback type, and theme — then
              every number on the dashboard is calculated from your own rows.
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              <span className="rounded bg-forest/10 px-2 py-0.5 text-[11px] text-forest">
                Positive
              </span>
              <span className="rounded bg-terracotta/10 px-2 py-0.5 text-[11px] text-terracotta">
                Pain point
              </span>
              <span className="rounded bg-ochre/15 px-2 py-0.5 text-[11px] text-ochre-ink">
                Feature req
              </span>
            </div>
            {parsed ? (
              <div className="mt-5 border-t border-line pt-4">
                <p className="font-mono text-sm text-ink">
                  {readyCount.toLocaleString()} reviews ready to analyze
                </p>
                {blankSkipped > 0 ? (
                  <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                    {blankSkipped} blank rows skipped
                  </p>
                ) : null}
                <button
                  disabled={busy || readyCount === 0}
                  onClick={onAnalyze}
                  className="mt-3 w-full rounded-md bg-terracotta px-4 py-2.5 text-sm font-medium text-card transition-opacity hover:opacity-90 disabled:opacity-40"
                >
                  {busy ? "Analyzing…" : "Analyze Feedback"}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
