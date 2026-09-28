import { createServerFn } from "@tanstack/react-start";
import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";
import { z } from "zod";

import {
  FEEDBACK_TYPES,
  SENTIMENTS,
  THEMES,
  type Classification,
} from "./taxonomy";

const inputSchema = z.object({
  reviews: z
    .array(z.object({ id: z.number(), text: z.string() }))
    .min(1)
    .max(40),
});

const SYSTEM = `You classify customer reviews for a product team.
For each review return exactly one sentiment, one feedback type, and one primary theme.

sentiment: ${SENTIMENTS.join(" | ")}
feedbackType: ${FEEDBACK_TYPES.join(" | ")}
theme: ${THEMES.join(" | ")}

Rules:
- Classify only what the review explicitly states.
- Never invent issues, features, product usage, demographics, or customer characteristics.
- If the review is too vague or empty to place, use "Other" for feedbackType and theme, and "Neutral" for sentiment.
- Respond with JSON only, no prose, no markdown fences, in this exact shape:
{"results":[{"id":<number>,"sentiment":"...","feedbackType":"...","theme":"..."}]}
- Return one entry for every id you were given, in the same order.`;

function coerce<T extends readonly string[]>(
  value: unknown,
  allowed: T,
): T[number] | null {
  if (typeof value !== "string") return null;
  const hit = allowed.find((a) => a.toLowerCase() === value.trim().toLowerCase());
  return hit ?? null;
}

function extractJson(raw: string): unknown {
  const cleaned = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON object in response");
  return JSON.parse(cleaned.slice(start, end + 1));
}

export const classifyReviews = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }) => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) {
      throw new Error("AI is not configured for this project.");
    }

    const provider = createOpenAI({
      baseURL: "https://ai.gateway.lovable.dev/v1",
      apiKey,
      headers: {
        "Lovable-API-Key": apiKey,
        "X-Lovable-AIG-SDK": "vercel-ai-sdk",
      },
    });

    const payload = data.reviews.map((r) => ({
      id: r.id,
      review: r.text.slice(0, 1500),
    }));

    const result = streamText({
      model: provider.responses("openai/gpt-6-astra"),
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: JSON.stringify({ reviews: payload }) },
      ],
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

    const text = await result.text;

    let parsed: unknown;
    try {
      parsed = extractJson(text);
    } catch {
      return {
        results: [] as { id: number; classification: Classification }[],
      };
    }

    const rows = Array.isArray((parsed as { results?: unknown })?.results)
      ? ((parsed as { results: unknown[] }).results as Record<string, unknown>[])
      : [];

    const out: { id: number; classification: Classification }[] = [];
    rows.forEach((row, index) => {
      const sentiment = coerce(row["sentiment"], SENTIMENTS);
      const feedbackType = coerce(row["feedbackType"], FEEDBACK_TYPES);
      const theme = coerce(row["theme"], THEMES);
      const rawId = row["id"];
      const id =
        typeof rawId === "number"
          ? rawId
          : (data.reviews[index]?.id ?? Number.NaN);
      if (!Number.isFinite(id) || !sentiment || !feedbackType || !theme) return;
      out.push({ id, classification: { sentiment, feedbackType, theme } });
    });

    return { results: out };
  });
