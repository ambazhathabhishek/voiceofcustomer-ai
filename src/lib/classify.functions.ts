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
    .max(20),
});

export const CLASSIFY_ERROR_CODES = [
  "not_configured",
  "no_credits",
  "rate_limited",
  "service_unavailable",
  "network",
  "malformed_response",
  "invalid_input",
  "unknown",
] as const;
export type ClassifyErrorCode = (typeof CLASSIFY_ERROR_CODES)[number];

/** Errors cross the server boundary as `code|message`, so the UI can tell the
 * difference between a credit problem, a rate limit and a bad AI response. */
function encodeError(code: ClassifyErrorCode, message: string): Error {
  return new Error(`${code}|${message}`);
}

export function decodeClassifyError(err: unknown): {
  code: ClassifyErrorCode;
  message: string;
} {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const [head, ...rest] = raw.split("|");
  if (head && (CLASSIFY_ERROR_CODES as readonly string[]).includes(head)) {
    return {
      code: head as ClassifyErrorCode,
      message: rest.join("|") || head,
    };
  }
  if (/fetch failed|network|ECONN|ENOTFOUND|aborted/i.test(raw)) {
    return { code: "network", message: raw };
  }
  return { code: "unknown", message: raw || "Unexpected error." };
}

/** Codes that will fail identically for every remaining batch — stop the run. */
export function isFatalCode(code: ClassifyErrorCode): boolean {
  return code === "no_credits" || code === "not_configured";
}

export function isRetryableCode(code: ClassifyErrorCode): boolean {
  return (
    code === "rate_limited" ||
    code === "service_unavailable" ||
    code === "network" ||
    code === "malformed_response"
  );
}

const SYSTEM = `You classify customer reviews for a product team.
For each review return exactly one sentiment, one feedback_type, and one theme.

sentiment: ${SENTIMENTS.join(" | ")}
feedback_type: ${FEEDBACK_TYPES.join(" | ")}
theme: ${THEMES.join(" | ")}

Rules:
- Classify only what the review text explicitly states.
- Never invent issues, features, product usage, demographics, or customer characteristics.
- Base every label on the written review text only. A star rating is never given to you; do not guess one.
- Do not exaggerate feedback or force a specific theme when the text does not support it.
- Use theme "General Product Experience" when the review expresses broad satisfaction, dissatisfaction, usefulness or overall experience without pointing at a more specific theme (e.g. "This is an amazing app and I use it every day." -> Positive, Praise, General Product Experience).
- Reserve theme "Other" for feedback that genuinely fits none of the themes.
- If a review is too vague to place, use "Other" for feedback_type and theme, and "Neutral" for sentiment.
- Respond with JSON only, no prose, no markdown fences, in this exact shape:
{"results":[{"id":<number>,"sentiment":"...","feedback_type":"...","theme":"..."}]}
- Return exactly one entry for every id you were given, in the same order.
- Keep the response under 200 words.`;

function coerce<T extends readonly string[]>(
  value: unknown,
  allowed: T,
): T[number] | null {
  if (typeof value !== "string") return null;
  const target = value.trim().toLowerCase();
  const hit = allowed.find((a) => a.toLowerCase() === target);
  return hit ?? null;
}

function extractJson(raw: string): unknown {
  const cleaned = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON object in response");
  return JSON.parse(cleaned.slice(start, end + 1));
}

function statusOf(err: unknown): number | null {
  const anyErr = err as { statusCode?: number; status?: number } | null;
  const status = anyErr?.statusCode ?? anyErr?.status;
  if (typeof status === "number") return status;
  const text = err instanceof Error ? err.message : String(err ?? "");
  const match = text.match(/\b(4\d\d|5\d\d)\b/);
  return match ? Number(match[1]) : null;
}

function toClassifyError(err: unknown): Error {
  const status = statusOf(err);
  const detail = err instanceof Error ? err.message : String(err ?? "");
  if (status === 401 || status === 403) {
    return encodeError("not_configured", detail);
  }
  if (status === 402 || /not enough credits|payment required/i.test(detail)) {
    return encodeError("no_credits", detail);
  }
  if (status === 429 || /rate limit/i.test(detail)) {
    return encodeError("rate_limited", detail);
  }
  if (status && status >= 500) {
    return encodeError("service_unavailable", detail);
  }
  if (/fetch failed|network|ECONN|ENOTFOUND|socket/i.test(detail)) {
    return encodeError("network", detail);
  }
  return encodeError("unknown", detail || "AI request failed.");
}

export const classifyReviews = createServerFn({ method: "POST" })
  .validator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }) => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) {
      throw encodeError(
        "not_configured",
        "LOVABLE_API_KEY is missing on the server.",
      );
    }

    // Only the mapped review text is sent — never ratings, dates or products.
    const payload = data.reviews
      .map((r) => ({ id: r.id, review: r.text.trim().slice(0, 1500) }))
      .filter((r) => r.review.length > 0);

    if (payload.length === 0) {
      throw encodeError(
        "invalid_input",
        "No usable review text in this batch.",
      );
    }

    const provider = createOpenAI({
      baseURL: "https://ai.gateway.lovable.dev/v1",
      apiKey,
      headers: {
        "Lovable-API-Key": apiKey,
        "X-Lovable-AIG-SDK": "vercel-ai-sdk",
      },
    });

    let text: string;
    // Gateway errors (402 credits, 429 rate limit, 5xx) arrive inside the
    // stream; without capturing them the SDK only reports "No output generated".
    let streamError: unknown = null;
    try {
      const result = streamText({
        onError: ({ error }) => {
          streamError = error;
        },
        model: provider.responses("openai/gpt-6-astra"),
        system: SYSTEM,
        prompt: JSON.stringify({ reviews: payload }),
        maxRetries: 0,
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
      console.error("[classify] AI request failed", err);
      throw toClassifyError(streamError ?? err);
    }
    if (streamError) {
      console.error("[classify] AI stream error", streamError);
      throw toClassifyError(streamError);
    }

    let parsed: unknown;
    try {
      parsed = extractJson(text);
    } catch (err) {
      console.error("[classify] could not parse AI response", {
        preview: text.slice(0, 300),
        err,
      });
      throw encodeError(
        "malformed_response",
        "The AI returned a response that was not valid JSON.",
      );
    }

    const rows = Array.isArray((parsed as { results?: unknown })?.results)
      ? ((parsed as { results: unknown[] }).results as Record<string, unknown>[])
      : [];

    if (rows.length === 0) {
      throw encodeError(
        "malformed_response",
        "The AI response contained no classification results.",
      );
    }

    // Validate every row before it is kept; invalid rows are reported as
    // failures instead of being silently turned into Neutral / Other / Other.
    const results: { id: number; classification: Classification }[] = [];
    const invalidIds: number[] = [];
    rows.forEach((row, index) => {
      const rawId = row["id"];
      const id =
        typeof rawId === "number"
          ? rawId
          : (payload[index]?.id ?? Number.NaN);
      const sentiment = coerce(row["sentiment"], SENTIMENTS);
      const feedbackType = coerce(
        row["feedback_type"] ?? row["feedbackType"],
        FEEDBACK_TYPES,
      );
      const theme = coerce(row["theme"], THEMES);
      if (!Number.isFinite(id)) return;
      if (!sentiment || !feedbackType || !theme) {
        invalidIds.push(id);
        return;
      }
      results.push({ id, classification: { sentiment, feedbackType, theme } });
    });

    if (results.length === 0) {
      throw encodeError(
        "malformed_response",
        "No classification in the AI response matched the allowed values.",
      );
    }

    if (invalidIds.length > 0) {
      console.warn("[classify] invalid classifications skipped", invalidIds);
    }

    return { results };
  });
