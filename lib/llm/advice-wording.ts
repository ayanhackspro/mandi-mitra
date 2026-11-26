import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { formatRupees, t } from "../i18n";
import type { AdviceVerdict, CropId, Lang } from "../schemas";

const SYSTEM_PROMPT = `Write one or two short sentences in simple Hindi (or English if lang=en) that explain a hold/sell verdict to a farmer.
Inputs come from code: verdict (hold|sell|steady), change_7d_rs, crop, mandi.

Rules:
1. Use only the numbers provided. Do not add predictions, percentages, or amounts that are not in the input.
2. Always include the word "अनुमान" (when Hindi) or "estimate" (when English) and never promise an outcome.
3. Respectful, plain verbs, no jargon, no urgency or fear words, at most 30 words.
4. For hold: mention waiting two to three days may bring a little more. For sell: say selling soon looks better. For steady: say selling today looks fine.
5. Output JSON only: {"text_hi":"...","text_en":"..."}`;

const WordingSchema = z.object({
  text_hi: z.string().min(5).max(240),
  text_en: z.string().min(5).max(240),
});

export function buildFallbackAdviceText(
  verdict: AdviceVerdict,
  change_7d: number,
): { text_hi: string; text_en: string } {
  const absChange = formatRupees(Math.abs(change_7d));

  if (verdict === "hold") {
    return {
      text_hi: t("advice.up", "hi", { n: absChange }),
      text_en: t("advice.up", "en", { n: absChange }),
    };
  }
  if (verdict === "sell") {
    return {
      text_hi: t("advice.down", "hi"),
      text_en: t("advice.down", "en"),
    };
  }
  // copy_deck.md advice.flat paired with mandatory estimate clause per DESIGN.md & prompts/advice_wording.md
  return {
    text_hi: `${t("advice.flat", "hi")} यह अनुमान है।`,
    text_en: `${t("advice.flat", "en")} This is an estimate.`,
  };
}

function hasAllowedNumbersOnly(
  text: string,
  change_7d: number,
): boolean {
  const allowed = new Set([
    String(Math.abs(change_7d)),
    "2",
    "3",
    "7",
    "दो",
    "तीन",
    "सात",
  ]);
  const digits = text.replace(/,/g, "").match(/\d+/g) ?? [];
  return digits.every((d) => allowed.has(d));
}

function extractJson(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return JSON.parse(fenced ? fenced[1].trim() : trimmed);
}

/**
 * Generates farmer-facing advice wording from pre-computed verdict & change_7d.
 * Validates with Zod + number-safety check, retries once, and falls back to copy_deck templates.
 */
export async function wordAdvice(input: {
  verdict: AdviceVerdict;
  change_7d: number;
  crop: CropId;
  mandi: string;
  lang?: Lang;
}): Promise<{ text_hi: string; text_en: string }> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return buildFallbackAdviceText(input.verdict, input.change_7d);
  }

  const client = new Anthropic({ apiKey });
  const model = process.env.ANTHROPIC_MODEL ?? "claude-haiku-4-5";

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const msg = await client.messages.create({
        model,
        max_tokens: 220,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: JSON.stringify({
              verdict: input.verdict,
              change_7d_rs: input.change_7d,
              crop: input.crop,
              mandi: input.mandi,
            }),
          },
        ],
      });

      const block = msg.content.find((b) => b.type === "text");
      if (!block || block.type !== "text") continue;

      const parsed = WordingSchema.safeParse(extractJson(block.text));
      if (!parsed.success) continue;

      const { text_hi, text_en } = parsed.data;
      if (
        !text_hi.includes("अनुमान") ||
        !text_en.toLowerCase().includes("estimate")
      ) {
        continue;
      }
      if (
        !hasAllowedNumbersOnly(text_hi, input.change_7d) ||
        !hasAllowedNumbersOnly(text_en, input.change_7d)
      ) {
        continue;
      }

      return { text_hi, text_en };
    } catch {
      // Retry once then fall back cleanly.
    }
  }

  return buildFallbackAdviceText(input.verdict, input.change_7d);
}
