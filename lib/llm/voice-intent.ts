import Anthropic from "@anthropic-ai/sdk";
import {
  VoiceIntentSchema,
  type CropId,
  type Lang,
  type VoiceIntent,
  type VoiceMissingSlot,
} from "../schemas";

const SYSTEM_PROMPT = `You parse short Hindi, Hinglish or English speech transcripts from farmers into one JSON object. Output JSON only, no prose.

Intents: sell_query {crop, qty_qtl}, price_query {crop, mandi?}, set_alert {crop, mandi?, target_rs, direction}, change_language {lang}, unknown.
Crops: soy (सोयाबीन), wheat (गेहूँ), maize (मक्का). Mandis: sanwer, indore, dewas, ujjain, mandsaur.

Rules:
1. Convert number words: "डेढ़ सौ" 150, "दो सौ" 200, "चालीस" 40, "पचास क्विंटल" 50. Units: quintal only; if "टन" or "kg" appears, convert (1 ton = 10 quintal, 100 kg = 1 quintal).
2. Never invent slots. If crop or quantity is missing, set it to null and list it in "missing".
3. Add "confidence" 0 to 1. Below 0.6, set intent "unknown".
4. Direction defaults to "at_or_above" for "जब भाव X हो जाए".
5. Include keys: intent, crop, qty_qtl, mandi, target_rs, direction, lang, missing, confidence.`;

const DEVANAGARI_DIGITS: Record<string, string> = {
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9",
};

const HINDI_NUMBER_PHRASES: readonly [RegExp, number][] = [
  [/ढाई\s*सौ|dhai\s*sau/i, 250],
  [/डेढ़\s*सौ|डेढ\s*सौ|dedh\s*sau/i, 150],
  [/सवा\s*सौ|sawa\s*sau/i, 125],
  [/पौने\s*सौ|paune\s*sau/i, 75],
  [/पाँच\s*सौ|पांच\s*सौ|paanch\s*sau|panch\s*sau/i, 500],
  [/चार\s*सौ|char\s*sau|chaar\s*sau/i, 400],
  [/तीन\s*सौ|teen\s*sau/i, 300],
  [/दो\s*सौ|do\s*sau/i, 200],
  [/एक\s*सौ\s*पचास/i, 150],
  [/एक\s*सौ|सौ|ek\s*sau|\bsau\b/i, 100],
  [/नब्बे|nabbe/i, 90],
  [/अस्सी|assi/i, 80],
  [/पचहत्तर|pachhattar/i, 75],
  [/सत्तर|sattar/i, 70],
  [/पैंसठ|painsath/i, 65],
  [/साठ|saath|sath/i, 60],
  [/पचपन|pachpan/i, 55],
  [/पचास|pachas|pachaas/i, 50],
  [/पैंतालीस|paintalis/i, 45],
  [/चालीस|chalis|chaalis/i, 40],
  [/पैंतीस|paintees|paintis/i, 35],
  [/तीस|tees|tis/i, 30],
  [/पच्चीस|pachis|pachchis/i, 25],
  [/बीस|bees|bis/i, 20],
  [/पंद्रह|पन्द्रह|pandrah/i, 15],
  [/दस|das/i, 10],
  [/आठ|aath/i, 8],
  [/पाँच|पांच|paanch|panch/i, 5],
  [/चार|char|chaar/i, 4],
  [/तीन|teen/i, 3],
  [/दो|do/i, 2],
  [/एक|ek/i, 1],
];

function toAsciiDigits(text: string): string {
  return text.replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch);
}

function detectCrop(text: string): CropId | null {
  if (/सोयाबीन|सोया|soyabean|soybean|\bsoy\b|soya/i.test(text)) return "soy";
  if (/गेहूँ|गेहूं|गेंहू|गेंहूँ|wheat|gehu|gehun/i.test(text)) return "wheat";
  if (/मक्का|मकई|भुट्टा|maize|makka|corn/i.test(text)) return "maize";
  return null;
}

function detectMandi(text: string): string | null {
  if (/सांवेर|साँवेर|sanwer|sawer/i.test(text)) return "sanwer";
  if (/इंदौर|इन्दौर|indore/i.test(text)) return "indore";
  if (/देवास|dewas/i.test(text)) return "dewas";
  if (/उज्जैन|ujjain/i.test(text)) return "ujjain";
  if (/मंदसौर|mandsaur/i.test(text)) return "mandsaur";
  return null;
}

function detectLanguageChange(text: string): Lang | null {
  if (
    /(english|अंग्रेजी|अंग्रेज़ी|inglish).*(mein|में|karo|करो|chahiye|language|bhasha|भाषा|switch|set)?/i.test(
      text,
    ) &&
    /switch|change|language|भाषा|करो|बदलो|english|अंग्रेजी/i.test(text)
  ) {
    return "en";
  }
  if (
    /(hindi|हिंदी|हिन्दी).*(mein|में|karo|करो|chahiye|language|bhasha|भाषा|switch|set)?/i.test(
      text,
    ) &&
    /switch|change|language|भाषा|करो|बदलो/i.test(text)
  ) {
    return "hi";
  }
  return null;
}

function extractNumbers(ascii: string): number[] {
  const matches = ascii.match(/\d+(?:\.\d+)?/g);
  if (!matches) return [];
  return matches.map(Number).filter((n) => Number.isFinite(n) && n > 0);
}

function extractQtyAndTarget(
  ascii: string,
  isAlert: boolean,
): { qty_qtl: number | null; target_rs: number | null } {
  const nums = extractNumbers(ascii);
  let qty: number | null = null;
  let target: number | null = null;

  if (isAlert) {
    // Price targets are typically >= 500 Rs/qtl; smaller numbers with quintal/ton/kg are qty.
    const big = nums.find((n) => n >= 500);
    if (big !== undefined) target = Math.round(big);
    const small = nums.find((n) => n < 500);
    if (small !== undefined) qty = small;
  } else if (nums.length > 0) {
    qty = nums[0];
  }

  if (qty === null) {
    for (const [pattern, val] of HINDI_NUMBER_PHRASES) {
      if (pattern.test(ascii)) {
        qty = val;
        break;
      }
    }
  }

  if (qty !== null) {
    if (/\bton\b|\btons\b|टन/i.test(ascii)) {
      qty = qty * 10;
    } else if (/\bkg\b|किलो|kilogram/i.test(ascii)) {
      qty = Math.max(0.5, Math.round((qty / 100) * 100) / 100);
    }
    if (qty > 5000) qty = null;
  }

  return { qty_qtl: qty, target_rs: target };
}

/**
 * Deterministic Hindi/Hinglish/English intent parser used as fallback when Claude is
 * unavailable or fails Zod validation twice. Never invents missing slots.
 */
export function parseVoiceTranscriptFallback(transcript: string): VoiceIntent {
  const ascii = toAsciiDigits(transcript.trim());
  if (!ascii) {
    return {
      intent: "unknown",
      crop: null,
      qty_qtl: null,
      mandi: null,
      target_rs: null,
      direction: null,
      lang: null,
      missing: [],
      confidence: 0,
    };
  }

  const langChange = detectLanguageChange(ascii);
  if (langChange) {
    return {
      intent: "change_language",
      crop: null,
      qty_qtl: null,
      mandi: null,
      target_rs: null,
      direction: null,
      lang: langChange,
      missing: [],
      confidence: 0.9,
    };
  }

  const crop = detectCrop(ascii);
  const mandi = detectMandi(ascii);

  const isAlert =
    /अलर्ट|alert|बता\s*देना|बताना|बताएं|हो\s*जाए|पहुंचे|notify|tell\s*me\s*at|jab\s*bhav/i.test(
      ascii,
    );
  const isSellExplicit =
    /कहाँ\s*बेच|कहां\s*बेच|बेचूँ|बेचूं|बेचना|kahan\s*bech|bechu|where.*sell|\bsell\b/i.test(
      ascii,
    );
  const isPriceQuery =
    !isAlert &&
    !isSellExplicit &&
    /भाव|रेट|bhav|rate|price|कितने\s*का|kya\s*hai/i.test(ascii);

  const { qty_qtl, target_rs } = extractQtyAndTarget(ascii, isAlert);

  if (isAlert) {
    const missing: VoiceMissingSlot[] = [];
    if (!crop) missing.push("crop");
    if (!target_rs) missing.push("target_rs");
    const direction =
      /कम|नीचे|गिरे|below|under/i.test(ascii) ? "at_or_below" : "at_or_above";
    return {
      intent: "set_alert",
      crop,
      qty_qtl: null,
      mandi,
      target_rs,
      direction,
      lang: null,
      missing,
      confidence: crop || target_rs ? 0.85 : 0.45,
    };
  }

  if (isPriceQuery) {
    const missing: VoiceMissingSlot[] = [];
    if (!crop) missing.push("crop");
    return {
      intent: "price_query",
      crop,
      qty_qtl: null,
      mandi,
      target_rs: null,
      direction: null,
      lang: null,
      missing,
      confidence: crop ? 0.9 : 0.5,
    };
  }

  if (isSellExplicit || crop !== null || qty_qtl !== null) {
    const missing: VoiceMissingSlot[] = [];
    if (!crop) missing.push("crop");
    if (!qty_qtl) missing.push("qty_qtl");
    const confidence = crop && qty_qtl ? 0.92 : crop || qty_qtl ? 0.72 : 0.4;
    if (confidence < 0.6) {
      return {
        intent: "unknown",
        crop,
        qty_qtl,
        mandi,
        target_rs: null,
        direction: null,
        lang: null,
        missing,
        confidence,
      };
    }
    return {
      intent: "sell_query",
      crop,
      qty_qtl,
      mandi,
      target_rs: null,
      direction: null,
      lang: null,
      missing,
      confidence,
    };
  }

  return {
    intent: "unknown",
    crop: null,
    qty_qtl: null,
    mandi: null,
    target_rs: null,
    direction: null,
    lang: null,
    missing: [],
    confidence: 0.25,
  };
}

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(candidate);
}

/**
 * Parses a transcript into a Zod-validated VoiceIntent.
 * When ANTHROPIC_API_KEY is set, calls Claude, validates with Zod, retries once on failure,
 * and falls back to the deterministic parser per AGENTS.md rule 3.
 */
export async function parseVoiceIntent(transcript: string): Promise<VoiceIntent> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return parseVoiceTranscriptFallback(transcript);
  }

  const client = new Anthropic({ apiKey });
  const model = process.env.ANTHROPIC_MODEL ?? "claude-haiku-4-5";

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const msg = await client.messages.create({
        model,
        max_tokens: 256,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content:
              attempt === 0
                ? transcript
                : `Output ONLY valid JSON matching the schema for this transcript: ${transcript}`,
          },
        ],
      });

      const textBlock = msg.content.find((b) => b.type === "text");
      if (!textBlock || textBlock.type !== "text") {
        continue;
      }

      const rawJson = extractJsonObject(textBlock.text);
      const parsed = VoiceIntentSchema.safeParse(rawJson);
      if (parsed.success) {
        if (parsed.data.confidence < 0.6) {
          return { ...parsed.data, intent: "unknown" };
        }
        return parsed.data;
      }
    } catch {
      // Retry once, then fall back cleanly.
    }
  }

  return parseVoiceTranscriptFallback(transcript);
}
