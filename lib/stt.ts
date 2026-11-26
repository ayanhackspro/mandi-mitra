/**
 * Pluggable Speech-to-Text adapter (Sarvam Saarika or OpenAI Whisper).
 * Server-only: reads SARVAM_API_KEY / OPENAI_API_KEY from environment.
 */
export async function transcribeAudio(
  audio: Blob,
  filename = "voice.webm",
): Promise<string | null> {
  if (process.env.SARVAM_API_KEY) {
    const form = new FormData();
    form.append("file", audio, filename);
    form.append("model", process.env.SARVAM_STT_MODEL ?? "saarika:v2");
    form.append("language_code", "hi-IN");

    const res = await fetch("https://api.sarvam.ai/speech-to-text", {
      method: "POST",
      headers: {
        "api-subscription-key": process.env.SARVAM_API_KEY,
      },
      body: form,
    });
    if (!res.ok) {
      throw new Error(`Sarvam STT failed (${res.status})`);
    }
    const json = (await res.json()) as { transcript?: string };
    return json.transcript?.trim() ?? null;
  }

  if (process.env.OPENAI_API_KEY) {
    const form = new FormData();
    form.append("file", audio, filename);
    form.append("model", process.env.OPENAI_STT_MODEL ?? "whisper-1");
    form.append("language", "hi");

    const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: form,
    });
    if (!res.ok) {
      throw new Error(`Whisper STT failed (${res.status})`);
    }
    const json = (await res.json()) as { text?: string };
    return json.text?.trim() ?? null;
  }

  return null;
}

export function hasServerSttConfigured(): boolean {
  return Boolean(process.env.SARVAM_API_KEY || process.env.OPENAI_API_KEY);
}
