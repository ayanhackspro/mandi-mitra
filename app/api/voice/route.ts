import { NextResponse } from "next/server";
import { parseVoiceIntent } from "@/lib/llm/voice-intent";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import { hasServerSttConfigured, transcribeAudio } from "@/lib/stt";

const MAX_AUDIO_BYTES = 5 * 1024 * 1024; // 5 MB (~15s compressed mobile audio)
const MAX_DURATION_SEC = 15;

export async function POST(request: Request) {
  const limit = checkRateLimit(`voice:${getClientKey(request)}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message_hi: "बहुत ज़्यादा अनुरोध भेजे गए। थोड़ी देर बाद कोशिश करें।",
          message_en: "Too many voice requests. Please wait a moment.",
        },
      },
      { status: 429 },
    );
  }

  let transcript = "";
  let audioBlob: Blob | null = null;
  let audioName = "voice.webm";
  let durationSec = 0;

  const contentType = request.headers.get("content-type") ?? "";
  try {
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const tField = form.get("transcript");
      if (typeof tField === "string") {
        transcript = tField.trim();
      }
      const durField = form.get("duration_sec");
      if (typeof durField === "string") {
        durationSec = Number(durField) || 0;
      }
      const audioField = form.get("audio");
      if (audioField instanceof Blob && audioField.size > 0) {
        audioBlob = audioField;
        if ("name" in audioField && typeof audioField.name === "string") {
          audioName = audioField.name;
        }
      }
    } else if (contentType.includes("application/json")) {
      const json = (await request.json()) as { transcript?: unknown };
      if (typeof json.transcript === "string") {
        transcript = json.transcript.trim();
      }
    }
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "BAD_AUDIO",
          message_hi: "आवाज़ समझ नहीं आई। फिर बोलें या फसल चुनें।",
          message_en: "I did not catch that. Speak again or pick a crop.",
        },
      },
      { status: 400 },
    );
  }

  if (durationSec > MAX_DURATION_SEC || (audioBlob && audioBlob.size > MAX_AUDIO_BYTES)) {
    return NextResponse.json(
      {
        error: {
          code: "BAD_AUDIO",
          message_hi: "आवाज़ 15 सेकंड से छोटी रखें या फसल चुनें।",
          message_en: "Keep voice recording under 15 seconds or pick a crop.",
        },
      },
      { status: 400 },
    );
  }

  if (!transcript && audioBlob && hasServerSttConfigured()) {
    try {
      transcript = (await transcribeAudio(audioBlob, audioName)) ?? "";
    } catch {
      return NextResponse.json(
        {
          error: {
            code: "BAD_AUDIO",
            message_hi: "आवाज़ समझ नहीं आई। फिर बोलें या फसल चुनें।",
            message_en: "I did not catch that. Speak again or pick a crop.",
          },
        },
        { status: 400 },
      );
    }
  }

  if (!transcript) {
    return NextResponse.json(
      {
        error: {
          code: "BAD_AUDIO",
          message_hi: "आवाज़ समझ नहीं आई। फिर बोलें या फसल चुनें।",
          message_en: "I did not catch that. Speak again or pick a crop.",
        },
      },
      { status: 400 },
    );
  }

  const intent = await parseVoiceIntent(transcript);

  return NextResponse.json(
    {
      transcript,
      intent,
      as_of: new Date().toISOString(),
      is_demo: true,
    },
    { status: 200 },
  );
}
