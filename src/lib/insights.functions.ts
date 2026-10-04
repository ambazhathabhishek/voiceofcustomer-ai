import { createServerFn } from "@tanstack/react-start";
import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";
import { z } from "zod";

import { FEEDBACK_TYPES, SENTIMENTS, THEMES } from "./taxonomy";

export type InsightEvidence = {
  sentiment?: string;
  type?: string;
  theme?: string;
};

export type ProductInsight = {
  title: string;
  observation: string;
  whyItMatters: string;
  suggestedAction: string;
  evidence: InsightEvidence | null;
};

// Pre-computed statistics only; the AI never sees raw counts it must compute.
const inputSchema = z.object({
  stats: z.record(z.string(), z.unknown()),
  examples: z
    .array(
      z.object({
        sentiment: z.string(),
        type: z.string(),
        theme: z.string(),
        text: z.string().max(400),
      }),
    )
    .max(40),
});

const SYSTEM = `You are a careful product manager interpreting customer-feedback statistics.
The statistics were calculated by application code. You interpret them; you never calculate new numbers.

Return exactly 3 insights as JSON only (no prose, no fences):
{"insights":[{"title":"...","observation":"...","why_it_matters":"...","suggested_action":"...","evidence":{"sentiment":"...","type":"...","theme":"..."}}]}

Rules:
- Use only numbers that appear in the provided statistics. Never invent statistics, revenue impact, customer segments, engineering effort or product capabilities.
- Never claim causation from association. Only mention an increase or decrease if the provided monthly trend shows it, and mention the sample sizes.
- Observation states what the data shows. Suggested action is a responsible next step, preferring investigation or validation over absolute decisions.
- evidence picks the review filter that supports the insight. Each key is optional; omit keys that do not apply.
  sentiment: ${SENTIMENTS.join(" | ")}
  type: ${FEEDBACK_TYPES.join(" | ")}
  theme: ${THEMES.join(" | ")}
- Each field under 45 words. Whole response under 450 words.`;

function pick(value: unknown, allowed: readonly string[]): string | undefined {
  if (typeof value !== "string") return undefined;
  return allowed.find((a) => a.toLowerCase() === value.trim().toLowerCase());
}

export const generateInsights = createServerFn({ method: "POST" })
  .validator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }): Promise<{ insights: ProductInsight[] }> => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("not_configured|AI is not configured.");

    const provider = createOpenAI({
      baseURL: "https://ai.gateway.lovable.dev/v1",
      apiKey,
      headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    });

    let streamError: unknown = null;
    let text = "";
    try {
      const result = streamText({
        model: provider.responses("openai/gpt-6-astra"),
        system: SYSTEM,
        prompt: JSON.stringify(data),
        maxRetries: 0,
        onError: ({ error }) => {
          streamError = error;
        },
        providerOptions: {
          openai: {
            store: false,
            forceReasoning: true,
            reasoningEffort: "low",
            reasoningSummary: "auto",
            include: ["reasoning.encrypted_content"],
          },
        },
      });
      text = await result.text;
    } catch (err) {
      streamError ??= err;
    }
    if (streamError) {
      const msg = streamError instanceof Error ? streamError.message : String(streamError);
      const status = (streamError as { statusCode?: number })?.statusCode;
      console.error("[insights] AI request failed", streamError);
      if (status === 402 || /credits/i.test(msg)) {
        throw new Error("no_credits|The workspace is out of AI credits.");
      }
      if (status === 429) throw new Error("rate_limited|The AI service is rate limiting.");
      throw new Error("unknown|Insights could not be generated.");
    }

    let parsed: { insights?: Record<string, unknown>[] };
    try {
      const cleaned = text.replace(/```json/gi, "").replace(/```/g, "");
      parsed = JSON.parse(cleaned.slice(cleaned.indexOf("{"), cleaned.lastIndexOf("}") + 1));
    } catch {
      console.error("[insights] malformed response", text.slice(0, 300));
      throw new Error("malformed_response|The AI returned unreadable insights.");
    }

    const insights = (parsed.insights ?? [])
      .map((i): ProductInsight | null => {
        const str = (k: string) => (typeof i[k] === "string" ? (i[k] as string).trim() : "");
        const title = str("title");
        const observation = str("observation");
        const whyItMatters = str("why_it_matters");
        const suggestedAction = str("suggested_action");
        if (!title || !observation || !whyItMatters || !suggestedAction) return null;
        const ev = (i["evidence"] ?? {}) as Record<string, unknown>;
        const evidence: InsightEvidence = {};
        const s = pick(ev["sentiment"], SENTIMENTS);
        const t = pick(ev["type"], FEEDBACK_TYPES);
        const th = pick(ev["theme"], THEMES);
        if (s) evidence.sentiment = s;
        if (t) evidence.type = t;
        if (th) evidence.theme = th;
        return {
          title,
          observation,
          whyItMatters,
          suggestedAction,
          evidence: Object.keys(evidence).length ? evidence : null,
        };
      })
      .filter((x): x is ProductInsight => x !== null)
      .slice(0, 3);

    if (insights.length === 0) {
      throw new Error("malformed_response|The AI returned no usable insights.");
    }
    return { insights };
  });
