import { NextResponse } from "next/server";
import { computeAdviceSignal } from "@/lib/advice-rules";
import { wordAdvice } from "@/lib/llm/advice-wording";
import { AdviceRequestSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "BAD_REQUEST",
          message_hi: "अनुरोध का JSON प्रारूप सही नहीं है।",
          message_en: "Malformed JSON request body.",
        },
      },
      { status: 400 },
    );
  }

  const parsed = AdviceRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "BAD_REQUEST",
          message_hi: "सलाह के लिए फसल, मंडी या भाव का इतिहास सही नहीं है।",
          message_en: "Invalid crop, mandi, quantity, or price history.",
        },
      },
      { status: 400 },
    );
  }

  const { crop, mandi, history, lang, storageRisk } = parsed.data;
  const signal = computeAdviceSignal(history, Boolean(storageRisk));
  const wording = await wordAdvice({
    verdict: signal.verdict,
    change_7d: signal.change_7d,
    crop,
    mandi,
    lang,
  });

  return NextResponse.json(
    {
      verdict: signal.verdict,
      text_hi: wording.text_hi,
      text_en: wording.text_en,
      change_7d: signal.change_7d,
      pct_7d: signal.pct_7d,
      vol_pct: signal.vol_pct,
      as_of: new Date().toISOString(),
      is_demo: true,
    },
    { status: 200 },
  );
}
