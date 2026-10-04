import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { Metrics, TrendPoint } from "@/lib/analytics";
import { SENTIMENT_COLOR, type Sentiment } from "@/lib/taxonomy";

type Props = {
  metrics: Metrics;
  products: string[];
  product: string;
  onProductChange: (value: string) => void;
  onViewReviews: (label: string, filter: Record<string, string>) => void;
};

const TYPE_COLOR: Record<string, string> = {
  Praise: "var(--forest)",
  Complaint: "var(--terracotta)",
  "Bug Report": "var(--terracotta)",
  "Feature Request": "var(--ochre)",
  Other: "var(--teal)",
};

function Card({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-line bg-card p-6">
      <p className="font-display text-lg font-semibold">{title}</p>
      {subtitle ? (
        <p className="mb-5 font-mono text-[11px] text-muted-foreground">
          {subtitle}
        </p>
      ) : (
        <div className="mb-5" />
      )}
      {children}
    </div>
  );
}

function Stat({
  label,
  value,
  suffix,
  note,
}: {
  label: string;
  value: string;
  suffix?: string;
  note?: string | undefined;
}) {
  return (
    <div className="rounded-xl border border-line bg-card p-5">
      <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 font-display text-4xl font-semibold">
        {value}
        {suffix ? (
          <span className="text-xl text-muted-foreground">{suffix}</span>
        ) : null}
      </p>
      {note ? (
        <p className="mt-1 font-mono text-xs text-muted-foreground">{note}</p>
      ) : null}
    </div>
  );
}

function ViewButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="rounded px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-terracotta transition-colors hover:bg-terracotta/10"
    >
      View reviews
    </button>
  );
}

function TrendTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: TrendPoint }[];
}) {
  const p = payload?.[0]?.payload;
  if (!active || !p) return null;
  return (
    <div style={tooltipStyle} className="px-3 py-2">
      <p className="mb-1 font-semibold">{p.label}</p>
      {(["Positive", "Neutral", "Negative"] as const).map((k) => (
        <p key={k} style={{ color: SENTIMENT_COLOR[k] }}>
          {k}: {p[k]}% ({p.counts[k].toLocaleString()} reviews)
        </p>
      ))}
      <p className="mt-1 text-muted-foreground">
        Total classified reviews: {p.total.toLocaleString()}
      </p>
    </div>
  );
}

const tooltipStyle = {
  background: "var(--card)",
  border: "1px solid var(--line)",
  borderRadius: 8,
  fontSize: 12,
  fontFamily: "var(--font-body)",
  color: "var(--ink)",
};

export function Dashboard({
  metrics,
  products,
  product,
  onProductChange,
  onViewReviews,
}: Props) {
  const m = metrics;

  return (
    <section className="border-y border-line bg-card/40">
      <div className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8 sm:py-14">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-semibold">
              Analytics dashboard
            </h2>
            <p className="mt-1 font-mono text-sm text-muted-foreground">
              Sentiment · feedback type · themes · pain points · feature requests
            </p>
          </div>
          {products.length > 0 ? (
            <select
              value={product}
              onChange={(e) => onProductChange(e.target.value)}
              className="rounded-md border border-line bg-card px-3 py-1.5 font-mono text-[11px] text-ink outline-none focus:border-terracotta"
            >
              <option value="all">All products</option>
              {products.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          <Stat
            label="Total reviews"
            value={m.total.toLocaleString()}
            note={`${m.classified.toLocaleString()} classified · ${m.failed.toLocaleString()} failed`}
          />
          {m.averageRating !== null ? (
            <Stat
              label="Average rating"
              value={m.averageRating.toFixed(2)}
              note={`${m.ratedCount.toLocaleString()} rated rows`}
            />
          ) : (
            <Stat label="Feedback types" value={String(m.types.length)} note="distinct" />
          )}
          <Stat label="Positive sentiment" value={String(m.positivePct)} suffix="%" />
          <Stat
            label="Feature requests"
            value={m.featureRequests.toLocaleString()}
            note={m.classified > 0 ? `${Math.round((m.featureRequests / m.classified) * 100)}% of reviews` : undefined}
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card title="Sentiment split" subtitle={`${m.classified.toLocaleString()} classified rows`}>
            <div className="mb-4 flex h-3 overflow-hidden rounded-full bg-line">
              {m.sentiment.map((s) => (
                <div
                  key={s.name}
                  style={{
                    width: `${s.pct}%`,
                    backgroundColor: SENTIMENT_COLOR[s.name as Sentiment],
                  }}
                />
              ))}
            </div>
            <div className="space-y-2.5 text-sm">
              {m.sentiment.map((s) => (
                <div key={s.name} className="flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: SENTIMENT_COLOR[s.name as Sentiment] }}
                  />
                  <span className="flex-1">{s.name}</span>
                  <span className="font-mono text-muted-foreground">
                    {s.count.toLocaleString()}
                  </span>
                  <span className="w-12 text-right font-mono">{s.pct}%</span>
                  <ViewButton
                    onClick={() => onViewReviews(`${s.name} reviews`, { sentiment: s.name })}
                  />
                </div>
              ))}
            </div>

            <div className="mt-5 border-t border-line pt-4">
              <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
                Feedback type
              </p>
              <div className="space-y-3">
                {m.types.map((t) => (
                  <div key={t.name}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span>{t.name}</span>
                      <span className="flex items-center gap-2">
                        <span className="font-mono text-muted-foreground">
                          {t.pct}%
                        </span>
                        <ViewButton
                          onClick={() =>
                            onViewReviews(`${t.name} reviews`, { type: t.name })
                          }
                        />
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-line">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${t.pct}%`,
                          backgroundColor: TYPE_COLOR[t.name] ?? "var(--teal)",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card title="Top themes" subtitle={`mentions across ${m.classified.toLocaleString()} rows`}>
            <div className="space-y-3.5">
              {m.themes.slice(0, 6).map((t) => (
                <div key={t.name}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span>{t.name}</span>
                    <span className="flex items-center gap-2">
                      <span className="font-mono text-muted-foreground">
                        {t.count.toLocaleString()}
                      </span>
                      <ViewButton
                        onClick={() =>
                          onViewReviews(`${t.name} reviews`, { theme: t.name })
                        }
                      />
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-line">
                    <div
                      className="h-full rounded-full bg-terracotta"
                      style={{
                        width: `${m.themes[0] ? (t.count / m.themes[0].count) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
              {m.themes.length === 0 ? (
                <p className="font-mono text-[11px] text-muted-foreground">
                  No themes for this selection.
                </p>
              ) : null}
            </div>

            <div className="mt-5 border-t border-line pt-4">
              <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
                Feature requests by theme
              </p>
              {m.featureRequestThemes.length === 0 ? (
                <span className="font-mono text-[11px] text-muted-foreground">
                  No feature requests in this selection.
                </span>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {m.featureRequestThemes.map((t) => (
                    <button
                      key={t.name}
                      onClick={() =>
                        onViewReviews(`${t.name} feature requests`, {
                          theme: t.name,
                          type: "Feature Request",
                        })
                      }
                      className="rounded-md bg-ochre/15 px-2.5 py-1 text-xs text-ochre-ink transition-opacity hover:opacity-80"
                    >
                      {t.name} <span className="font-mono">{t.count}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </Card>

          <Card title="Top customer pain points" subtitle="complaints + bug reports by theme">
            <div className="space-y-3">
              {m.painPoints.length === 0 ? (
                <p className="font-mono text-[11px] text-muted-foreground">
                  No complaints or bug reports in this selection.
                </p>
              ) : (
                m.painPoints.slice(0, 5).map((p) => (
                  <div key={p.name} className="rounded-lg border border-line p-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-medium">{p.name}</p>
                      <span className="shrink-0 font-mono text-[10px] text-terracotta">
                        {p.pct}%
                      </span>
                    </div>
                    <p className="mt-2 font-mono text-[11px] text-muted-foreground">
                      {p.count.toLocaleString()} of {m.painPoints.reduce((a, b) => a + b.count, 0).toLocaleString()} pain-point reviews
                    </p>
                    <div className="mt-1">
                      <ViewButton
                        onClick={() =>
                          onViewReviews(`${p.name} pain points`, {
                            theme: p.name,
                            painPoints: "1",
                          })
                        }
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {m.ratingDistribution ? (
            <Card title="Rating distribution" subtitle={`${m.ratedCount.toLocaleString()} rated rows`}>
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={m.ratingDistribution}>
                    <CartesianGrid stroke="var(--line)" vertical={false} />
                    <XAxis dataKey="bucket" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--line)", opacity: 0.4 }} />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {m.ratingDistribution.map((d) => (
                        <Cell key={d.bucket} fill="var(--ochre)" />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          ) : null}

          {m.sentimentTrend ? (
            <Card title="Sentiment trend" subtitle="share of each month's classified reviews">
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={m.sentimentTrend}>
                    <CartesianGrid stroke="var(--line)" vertical={false} />
                    <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} />
                    <YAxis
                      domain={[0, 100]}
                      ticks={[0, 25, 50, 75, 100]}
                      tickFormatter={(v) => `${v}%`}
                      stroke="var(--muted-foreground)"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip content={<TrendTooltip />} />
                    <Line type="monotone" dataKey="Positive" stroke="var(--forest)" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="Neutral" stroke="var(--ochre)" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="Negative" stroke="var(--terracotta)" strokeWidth={2} dot={{ r: 3, strokeWidth: 2, fill: "var(--card)" }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 flex gap-4 font-mono text-[11px] text-muted-foreground">
                {(["Positive", "Neutral", "Negative"] as const).map((k) => (
                  <span key={k} className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: SENTIMENT_COLOR[k] }} />
                    {k} %
                  </span>
                ))}
              </div>
            </Card>
          ) : null}
        </div>
      </div>
    </section>
  );
}
