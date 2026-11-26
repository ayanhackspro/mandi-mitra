"use client";

import { useEffect, useRef, useState } from "react";
import { t } from "@/lib/i18n";
import type { Lang, VoiceResponse } from "@/lib/schemas";

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

interface VoiceButtonProps {
  lang: Lang;
  onResult: (result: VoiceResponse) => void;
  onError: (message: string) => void;
}

function MicIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0" />
      <path d="M12 17v5M8 22h8" />
    </svg>
  );
}

export function VoiceButton({ lang, onResult, onError }: VoiceButtonProps) {
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const transcriptRef = useRef<string>("");
  const startedAtRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cleanup = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore already stopped
      }
      recognitionRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    recorderRef.current = null;
  };

  useEffect(() => cleanup, []);

  const submitVoice = async (audioBlob: Blob | null, transcriptText: string) => {
    setProcessing(true);
    try {
      const form = new FormData();
      if (audioBlob && audioBlob.size > 0) {
        form.append("audio", audioBlob, "voice.webm");
      }
      if (transcriptText.trim()) {
        form.append("transcript", transcriptText.trim());
      }
      const durationSec = Math.max(
        1,
        Math.round((Date.now() - startedAtRef.current) / 1000),
      );
      form.append("duration_sec", String(Math.min(durationSec, 15)));

      const res = await fetch("/api/voice", {
        method: "POST",
        body: form,
      });

      if (!res.ok) {
        onError(t("err.voice", lang));
        return;
      }

      const data = (await res.json()) as VoiceResponse;
      onResult(data);
    } catch {
      onError(t("err.voice", lang));
    } finally {
      setProcessing(false);
    }
  };

  const stopListening = () => {
    setListening(false);
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
      return;
    }
    const text = transcriptRef.current;
    cleanup();
    if (text.trim()) {
      void submitVoice(null, text);
    } else {
      onError(t("err.voice", lang));
    }
  };

  const startListening = async () => {
    if (listening) {
      stopListening();
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      onError(t("err.voice", lang));
      return;
    }

    transcriptRef.current = "";
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      startedAtRef.current = Date.now();

      const win = window as unknown as {
        SpeechRecognition?: SpeechRecognitionCtor;
        webkitSpeechRecognition?: SpeechRecognitionCtor;
      };
      const RecognitionCtor =
        win.SpeechRecognition ?? win.webkitSpeechRecognition;

      if (RecognitionCtor) {
        const rec = new RecognitionCtor();
        rec.lang = lang === "hi" ? "hi-IN" : "en-IN";
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        rec.onresult = (ev) => {
          const item = ev.results?.[0]?.[0]?.transcript;
          if (item) {
            transcriptRef.current = item;
          }
        };
        rec.onerror = () => {
          // Audio blob still sent to server STT if available
        };
        try {
          rec.start();
          recognitionRef.current = rec;
        } catch {
          recognitionRef.current = null;
        }
      }

      if (typeof MediaRecorder !== "undefined") {
        const recorder = new MediaRecorder(stream);
        recorderRef.current = recorder;
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, {
            type: recorder.mimeType || "audio/webm",
          });
          const capturedText = transcriptRef.current;
          cleanup();
          void submitVoice(blob, capturedText);
        };
        recorder.start();
      }

      setListening(true);
      timerRef.current = setTimeout(() => {
        stopListening();
      }, 14_500);
    } catch {
      cleanup();
      setListening(false);
      onError(t("err.voice", lang));
    }
  };

  return (
    <button
      type="button"
      onClick={() => void startListening()}
      disabled={processing}
      aria-label={t("voice.cta", lang)}
      aria-pressed={listening}
      className={`flex min-h-[56px] items-center gap-2 rounded-full px-4 text-[16px] font-bold text-chalk transition-transform duration-75 active:scale-[0.98] disabled:opacity-60 ${
        listening ? "bg-laal" : "bg-board"
      }`}
    >
      <MicIcon />
      <span>
        {listening ? t("voice.listening", lang) : t("voice.pill", lang)}
      </span>
    </button>
  );
}
