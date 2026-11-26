"use client";

import { useEffect, useRef, useState } from "react";
import { formatIstTimestamp, t } from "@/lib/i18n";
import type {
  Crop,
  CropId,
  GradeResponse,
  Lang,
  VoiceResponse,
} from "@/lib/schemas";
import {
  saveUserSettings,
  useUserSettings,
} from "@/lib/settings";
import { CropChips } from "./CropChips";
import { TabBar } from "./TabBar";
import { VoiceButton } from "./VoiceButton";

interface CheckScreenProps {
  crops: readonly Crop[];
}

function IndicatorBar({
  label,
  word,
  level,
}: {
  label: string;
  word: string;
  level: 1 | 2 | 3;
}) {
  const barTone =
    level === 1 ? "bg-hara" : level === 2 ? "bg-soya" : "bg-laal";

  return (
    <div className="border-b border-rekha py-3 last:border-b-0">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[17px] font-semibold text-ink">{label}</span>
        <span className="text-[17px] font-bold text-ink">{word}</span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-1.5" aria-hidden="true">
        {[1, 2, 3].map((step) => (
          <div
            key={step}
            className={`h-2.5 rounded-[2px] ${
              step <= level ? barTone : "bg-rekha"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export function CheckScreen({ crops }: CheckScreenProps) {
  const settings = useUserSettings();
  const lang = settings.lang;
  const [crop, setCrop] = useState<CropId>("soy");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<GradeResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const showNotice = (msg: string) => {
    setNoticeMsg(msg);
    setTimeout(() => setNoticeMsg(null), 3500);
  };

  const toggleLang = () => {
    const next: Lang = lang === "hi" ? "en" : "hi";
    saveUserSettings({ ...settings, lang: next });
  };

  const handleFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    setLoading(true);
    setResult(null);

    try {
      const form = new FormData();
      form.append("crop", crop);
      form.append("image", file);

      const res = await fetch("/api/grade", {
        method: "POST",
        body: form,
      });
      if (!res.ok) {
        showNotice(t("err.photo", lang));
        return;
      }
      const data = (await res.json()) as GradeResponse;
      setResult(data);
    } catch {
      showNotice(t("err.photo", lang));
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceResult = (res: VoiceResponse) => {
    if (res.intent.intent === "change_language" && res.intent.lang) {
      saveUserSettings({ ...settings, lang: res.intent.lang });
      return;
    }
    if (res.intent.crop) {
      setCrop(res.intent.crop);
    }
    showNotice(
      lang === "hi"
        ? `सुना: "${res.transcript}"`
        : `Heard: "${res.transcript}"`,
    );
  };

  const wordAndLevel = (
    kind: "moisture" | "quality",
    val: "low" | "ok" | "medium" | "high",
  ): { word: string; level: 1 | 2 | 3 } => {
    if (kind === "moisture") {
      if (val === "low") {
        return { word: lang === "hi" ? "सूखा" : "Dry", level: 1 };
      }
      if (val === "ok") {
        return { word: lang === "hi" ? "ठीक" : "Normal", level: 2 };
      }
      return { word: lang === "hi" ? "ज़्यादा नमी" : "High moisture", level: 3 };
    }
    if (val === "low") {
      return { word: lang === "hi" ? "कम" : "Low", level: 1 };
    }
    if (val === "medium") {
      return { word: lang === "hi" ? "मध्यम" : "Medium", level: 2 };
    }
    return { word: lang === "hi" ? "ज़्यादा" : "High", level: 3 };
  };

  const retakeReasonLabel = (
    reason: GradeResponse["retake_reason"],
  ): string => {
    if (reason === "dark") {
      return lang === "hi" ? "रोशनी कम है" : "Too dark";
    }
    if (reason === "too_far") {
      return lang === "hi" ? "कैमरा बहुत दूर है" : "Too far";
    }
    if (reason === "wrong_crop") {
      return lang === "hi"
        ? "चुनी हुई फसल से अलग दिखता है"
        : "Does not match selected crop";
    }
    return lang === "hi" ? "फोटो धुंधली है" : "Image is blurry";
  };

  return (
    <div className="min-h-screen bg-khet pb-24 text-ink min-[960px]:pb-10">
      <header className="sticky top-0 z-30 border-b border-rekha bg-khet">
        <div className="mx-auto flex min-h-[56px] max-w-[1060px] items-center justify-between gap-2 px-4 py-1.5">
          <div className="flex items-center gap-4">
            <span className="text-[20px] font-bold tracking-tight text-ink">
              {t("app.name", lang)}
            </span>
            <TabBar
              active="check"
              lang={lang}
              variant="desktop"
              onNotice={showNotice}
            />
          </div>

          <div className="flex items-center gap-2">
            <VoiceButton
              lang={lang}
              onResult={handleVoiceResult}
              onError={(msg) => showNotice(msg)}
            />
            <button
              type="button"
              onClick={toggleLang}
              aria-label={
                lang === "hi" ? "Switch to English" : "हिंदी में बदलें"
              }
              className="flex min-h-[56px] min-w-[56px] items-center justify-center rounded-[14px] border-[1.5px] border-ink px-3 text-[16px] font-bold text-ink transition-transform duration-75 active:scale-[0.98]"
            >
              {lang === "hi" ? "EN" : "हि"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1060px] px-4 pt-4">
        {noticeMsg && (
          <div
            role="status"
            aria-live="polite"
            className="mb-3 rounded-[6px] border-l-4 border-l-board bg-parchi px-4 py-2.5 text-[15px] text-ink"
          >
            {noticeMsg}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 min-[960px]:grid-cols-[minmax(0,640px)_380px] min-[960px]:items-start min-[960px]:gap-8">
          <div className="space-y-4">
            <section className="rounded-[6px] bg-board p-5 text-chalk">
              <h1
                className="font-bold text-chalk"
                style={{ fontSize: "var(--title)" }}
              >
                {t("check.title", lang)}
              </h1>

              <div className="mt-4">
                <CropChips
                  crops={crops}
                  selected={crop}
                  lang={lang}
                  onChange={(c) => {
                    setCrop(c);
                    setResult(null);
                  }}
                />
              </div>

              <div className="mt-5 border-t border-chalk/20 pt-4">
                <input
                  id="sample-photo-input"
                  name="sample_photo"
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => void handleFileSelected(e)}
                  className="sr-only"
                />
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[56px] w-full items-center justify-center rounded-[14px] bg-chalk px-5 text-[18px] font-bold text-board transition-transform duration-75 active:scale-[0.98] disabled:opacity-60"
                >
                  {loading
                    ? lang === "hi"
                      ? "जाँच हो रही है..."
                      : "Checking sample..."
                    : t("check.cta", lang)}
                </button>
              </div>
            </section>

            <p className="px-1 text-[15px] text-mitti">
              {t("check.caveat", lang)}
            </p>

            {previewUrl && (
              <div className="overflow-hidden rounded-[6px] border border-rekha bg-parchi">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt={
                    lang === "hi"
                      ? "फसल के नमूने की फोटो"
                      : "Produce sample photo"
                  }
                  className="max-h-72 w-full object-cover"
                />
              </div>
            )}
          </div>

          <aside className="rounded-[2px] border border-rekha bg-parchi p-5 min-[960px]:sticky min-[960px]:top-20">
            {!result ? (
              <div className="space-y-2">
                <h2 className="text-[20px] font-bold text-ink">
                  {lang === "hi" ? "नमूना रिपोर्ट" : "Sample estimate"}
                </h2>
                <p className="text-[16px] text-mitti">
                  {lang === "hi"
                    ? "दिन की रोशनी में अनाज के पास कैमरा रखकर फोटो लें।"
                    : "Take a close photo of the grain in daylight."}
                </p>
                <p className="text-[15px] text-mitti">
                  {t("check.caveat", lang)}
                </p>
              </div>
            ) : result.retake ? (
              <div role="alert" className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[20px] font-bold text-laal">
                    {lang === "hi" ? "दोबारा फोटो लें" : "Retake photo"}
                  </h2>
                  <span className="rounded-[4px] border border-rekha bg-khet px-2 py-0.5 text-[15px] text-ink">
                    {retakeReasonLabel(result.retake_reason)}
                  </span>
                </div>
                <p className="text-[16px] font-semibold text-ink">
                  {t("err.photo", lang)}
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[56px] w-full items-center justify-center rounded-[14px] bg-board px-5 text-[18px] font-bold text-chalk"
                >
                  {t("check.cta", lang)}
                </button>
              </div>
            ) : (
              <div className="space-y-3" aria-live="polite">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rekha pb-3">
                  <div>
                    <p className="text-[15px] text-mitti">
                      {lang === "hi" ? "अनुमानित ग्रेड" : "Estimated grade"}
                    </p>
                    <p className="num text-[36px] text-ink">
                      {lang === "hi"
                        ? `ग्रेड ${result.grade}`
                        : `Grade ${result.grade}`}
                    </p>
                  </div>
                  {result.is_demo && (
                    <span className="rounded-[4px] border border-rekha bg-khet px-2 py-0.5 text-[15px] font-medium text-mitti">
                      {t("demo.tag", lang)}
                    </span>
                  )}
                </div>

                <div>
                  <IndicatorBar
                    label={lang === "hi" ? "नमी" : "Moisture"}
                    {...wordAndLevel("moisture", result.indicators.moisture)}
                  />
                  <IndicatorBar
                    label={lang === "hi" ? "टूटे दाने" : "Broken grains"}
                    {...wordAndLevel("quality", result.indicators.broken)}
                  />
                  <IndicatorBar
                    label={lang === "hi" ? "कचरा / मिट्टी" : "Foreign matter"}
                    {...wordAndLevel("quality", result.indicators.foreign)}
                  />
                </div>

                <p className="text-[15px] text-mitti">
                  {formatIstTimestamp(result.as_of, lang)}
                </p>
                <p className="text-[15px] font-semibold text-ink">
                  {t("check.caveat", lang)}
                </p>
              </div>
            )}
          </aside>
        </div>
      </main>

      <TabBar
        active="check"
        lang={lang}
        variant="mobile"
        onNotice={showNotice}
      />
    </div>
  );
}
