import Anthropic from "@anthropic-ai/sdk";
import { t } from "../i18n";
import {
  PhotoGradeLlmSchema,
  type CropId,
  type GradeResponse,
  type PhotoGradeLlm,
} from "../schemas";

const SYSTEM_PROMPT = `You look at one photo of harvested grain (soybean, wheat or maize) and estimate visible quality indicators for a farmer. This is an advisory estimate, not a lab test.

Return JSON only: {"crop_match":bool,"moisture":"low|ok|high","broken":"low|medium|high","foreign":"low|medium|high","grade":"A|B|C"|null,"confidence":0..1,"retake":bool,"retake_reason":null|"blurry"|"dark"|"too_far"|"wrong_crop"}

Rules:
1. Moisture cannot be measured visually with precision; use it only as a coarse hint (shine, shrivelling, clumping) and keep confidence modest.
2. If the image is blurry, dark, too far, or not the stated crop, set retake true with a reason and leave grade null.
3. Never output percentages, prices, or claims about certification.
4. Use only what is visible. Do not guess origin or variety.`;

export type SupportedImageMediaType =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "image/gif";

/**
 * Normalises a raw LLM/fallback grade payload per 06_algorithms.md section 3:
 * confidence < 0.5 or crop mismatch or retake_reason forces retake=true and grade=null.
 */
export function normalizePhotoGrade(
  raw: PhotoGradeLlm,
  crop: CropId,
  is_demo: boolean,
  now = new Date(),
): GradeResponse {
  const needsRetake =
    raw.retake ||
    !raw.crop_match ||
    raw.confidence < 0.5 ||
    raw.retake_reason !== null ||
    raw.grade === null;

  const retake_reason = !raw.crop_match
    ? "wrong_crop"
    : raw.retake_reason ?? (needsRetake ? "blurry" : null);

  return {
    crop,
    grade: needsRetake ? null : raw.grade,
    indicators: {
      moisture: raw.moisture,
      broken: raw.broken,
      foreign: raw.foreign,
    },
    confidence: raw.confidence,
    retake: needsRetake,
    retake_reason,
    crop_match: raw.crop_match,
    caveat_hi: t("check.caveat", "hi"),
    caveat_en: t("check.caveat", "en"),
    as_of: now.toISOString(),
    is_demo,
  };
}

export function buildFallbackPhotoGrade(
  bytes: Uint8Array,
  crop: CropId,
  now = new Date(),
): GradeResponse {
  // Very tiny/empty payloads cannot carry enough visual detail -> prompt retake.
  if (bytes.byteLength < 512) {
    return normalizePhotoGrade(
      {
        crop_match: true,
        moisture: "ok",
        broken: "low",
        foreign: "low",
        grade: null,
        confidence: 0.35,
        retake: true,
        retake_reason: "dark",
      },
      crop,
      true,
      now,
    );
  }

  return normalizePhotoGrade(
    {
      crop_match: true,
      moisture: "ok",
      broken: "low",
      foreign: "low",
      grade: "B",
      confidence: 0.68,
      retake: false,
      retake_reason: null,
    },
    crop,
    true,
    now,
  );
}

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return JSON.parse(fenced ? fenced[1].trim() : trimmed);
}

/**
 * Estimates produce quality from a sample photo using Claude Vision when ANTHROPIC_API_KEY
 * is set (with Zod validation + 1 retry), or falls back to the demo advisory estimator.
 */
export async function gradeProducePhoto(input: {
  bytes: Uint8Array;
  mediaType: SupportedImageMediaType;
  crop: CropId;
  now?: Date;
}): Promise<GradeResponse> {
  const now = input.now ?? new Date();
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || input.bytes.byteLength < 512) {
    return buildFallbackPhotoGrade(input.bytes, input.crop, now);
  }

  const client = new Anthropic({ apiKey });
  const model =
    process.env.ANTHROPIC_VISION_MODEL ??
    process.env.ANTHROPIC_MODEL ??
    "claude-haiku-4-5";
  const base64 = Buffer.from(input.bytes).toString("base64");

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const msg = await client.messages.create({
        model,
        max_tokens: 256,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image",
                source: {
                  type: "base64",
                  media_type: input.mediaType,
                  data: base64,
                },
              },
              {
                type: "text",
                text: `Stated crop: ${input.crop}. Return JSON only.`,
              },
            ],
          },
        ],
      });

      const textBlock = msg.content.find((b) => b.type === "text");
      if (!textBlock || textBlock.type !== "text") continue;

      const parsed = PhotoGradeLlmSchema.safeParse(
        extractJsonObject(textBlock.text),
      );
      if (parsed.success) {
        return normalizePhotoGrade(parsed.data, input.crop, false, now);
      }
    } catch {
      // Retry once then fall back.
    }
  }

  return buildFallbackPhotoGrade(input.bytes, input.crop, now);
}
