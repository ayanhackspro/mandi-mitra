"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatIstTimestamp, formatRupees, t } from "@/lib/i18n";
import type {
  Crop,
  CropId,
  RankResponse,
  Vehicle,
  Village,
  VoiceResponse,
} from "@/lib/schemas";
import { saveUserSettings, useUserSettings } from "@/lib/settings";
import { CropChips } from "./CropChips";
import { TabBar } from "./TabBar";
import { VoiceButton } from "./VoiceButton";

interface HomeScreenProps {
  crops: readonly Crop[];
  villages: readonly Village[];
  vehicles: readonly Vehicle[];
  snapshots: Record<CropId, RankResponse>;
}

export function HomeScreen({
  crops,
  villages,
  vehicles,
  snapshots,
}: HomeScreenProps) {
  const router = useRouter();
  const settings = useUserSettings();
  const lang = settings.lang;
  const [selectedCrop, setSelectedCrop] = useState<CropId>("soy");
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const activeVillage =
    villages.find((v) => v.id === settings.village) ?? villages[0];
  const activeVehicle =
    vehicles.find((v) => v.id === settings.vehicle) ?? vehicles[0];

  const activeSnap = snapshots[selectedCrop];
  const bestRow = activeSnap.best ?? activeSnap.rows[0] ?? null;
  const nearestName = activeSnap.nearest
    ? lang === "hi"
      ? activeSnap.nearest.mandi.name_hi
      : activeSnap.nearest.mandi.name_en
    : null;

  const showNotice = (msg: string) => {
    setNoticeMsg(msg);
    setTimeout(() => setNoticeMsg(null), 3500);
  };

  const handleVoiceResult = (res: VoiceResponse) => {
    const { intent, transcript } = res;
    if (intent.intent === "unknown") {
      showNotice(t("err.voice", lang));
      return;
    }
    if (intent.intent === "change_language" && intent.lang) {
      saveUserSettings({ ...settings, lang: intent.lang });
      return;
    }
    if (intent.intent === "price_query") {
      const targetCrop = intent.crop ?? selectedCrop;
      router.push(`/prices?crop=${targetCrop}`);
      return;
    }
    const params = new URLSearchParams();
    params.set("crop", intent.crop ?? selectedCrop);
    if (intent.qty_qtl) {
      params.set(
        "qty",
        String(Math.min(500, Math.max(5, Math.round(intent.qty_qtl)))),
      );
    }
    showNotice(
      lang === "hi" ? `सुना: "${transcript}"` : `Heard: "${transcript}"`,
    );
    router.push(`/sell?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-khet pb-24 text-ink min-[960px]:pb-12">
      <header className="sticky top-0 z-30 border-b border-rekha bg-khet">
        <div className="mx-auto flex min-h-[56px] max-w-[1060px] items-center justify-between gap-2 px-4 py-1.5">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex min-h-[56px] items-center text-[20px] font-bold tracking-tight text-ink"
            >
              {t("app.name", lang)}
            </Link>
            <TabBar active="home" lang={lang} variant="desktop" />
          </div>

          <div className="flex items-center gap-2">
            <VoiceButton
              lang={lang}
              onResult={handleVoiceResult}
              onError={(msg) => showNotice(msg)}
            />

            <Link
              href="/sell"
              className="hidden min-h-[56px] items-center rounded-[14px] border border-rekha bg-parchi px-3 text-[15px] font-semibold text-ink sm:flex"
            >
              {lang === "hi" ? activeVillage.name_hi : activeVillage.name_en}
            </Link>

            <button
              type="button"
              onClick={() =>
                saveUserSettings({
                  ...settings,
                  lang: lang === "hi" ? "en" : "hi",
                })
              }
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
          <div className="space-y-6">
            <section
              aria-label={
                lang === "hi" ? "मंडी मित्र मुख्य बोर्ड" : "Mandi Mitra overview"
              }
              className="rounded-[6px] bg-board p-5 text-chalk sm:p-6"
            >
              <p className="text-[15px] font-medium text-chalk/80">
                {lang === "hi"
                  ? `${activeVillage.name_hi} (${activeVehicle.name_hi}) से 5 मालवा मंडियाँ`
                  : `5 Malwa mandis from ${activeVillage.name_en} (${activeVehicle.name_en})`}
              </p>

              <h1
                className="mt-1.5 font-bold leading-snug text-chalk"
                style={{ fontSize: "var(--title)" }}
              >
                {lang === "hi"
                  ? "आज कहाँ बेचें, और हाथ में कितना मिलेगा?"
                  : "Where should you sell today, and what reaches your hand?"}
              </h1>

              <p className="mt-2 max-w-[54ch] text-[17px] text-chalk/85">
                {lang === "hi"
                  ? "सोयाबीन, गेहूँ और चना के मंडी भाव में से भाड़ा घटाकर शुद्ध हिसाब देखें, और तुरंत अनुमान पर्ची साझा करें।"
                  : "Subtract real transport freight from today's soybean, wheat, and gram rates, then share an estimate slip."}
              </p>

              <div className="mt-4">
                <CropChips
                  crops={crops}
                  selected={selectedCrop}
                  lang={lang}
                  onChange={setSelectedCrop}
                />
              </div>

              <div className="mt-5 flex flex-wrap gap-3 border-t border-chalk/20 pt-4">
                <Link
                  href={`/sell?crop=${selectedCrop}&qty=40`}
                  className="flex min-h-[56px] flex-1 items-center justify-center rounded-[14px] bg-chalk px-5 text-[18px] font-bold text-board transition-transform duration-75 active:scale-[0.98]"
                >
                  {lang === "hi"
                    ? "भाड़ा जोड़कर भाव देखें"
                    : "Compare net prices"}
                </Link>

                <Link
                  href="/prices"
                  className="flex min-h-[56px] items-center justify-center rounded-[14px] border-[1.5px] border-chalk px-5 text-[17px] font-bold text-chalk transition-transform duration-75 hover:bg-chalk/10 active:scale-[0.98]"
                >
                  {lang === "hi" ? "14 दिन के भाव" : "14-day prices"}
                </Link>
              </div>
            </section>

            <section aria-label={lang === "hi" ? "आज का सार" : "Today's summary"}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[15px] text-mitti">
                <span>
                  {lang === "hi"
                    ? "40 क्विंटल पर आज की सबसे बेहतर मंडी"
                    : "Best mandi today for 40 quintal"}
                </span>
                <span className="flex items-center gap-2">
                  {activeSnap.is_demo && (
                    <span className="rounded-[4px] border border-rekha bg-parchi px-2 py-0.5 font-medium text-ink">
                      {t("demo.tag", lang)}
                    </span>
                  )}
                  <span>{formatIstTimestamp(activeSnap.as_of, lang)}</span>
                </span>
              </div>

              <div className="border-t border-rekha">
                {crops.map((c) => {
                  const snap = snapshots[c.id];
                  const top = snap.best;
                  if (!top) return null;
                  const cropName = lang === "hi" ? c.name_hi : c.name_en;
                  const mandiName =
                    lang === "hi" ? top.mandi.name_hi : top.mandi.name_en;
                  const isFocused = c.id === selectedCrop;

                  return (
                    <Link
                      key={c.id}
                      href={`/sell?crop=${c.id}&qty=40`}
                      className={`block border-b border-rekha px-3 py-3 transition-colors ${
                        isFocused
                          ? "border-l-[3px] border-l-ink bg-parchi/60"
                          : "border-l-[3px] border-l-transparent hover:bg-parchi/35"
                      }`}
                    >
                      <div className="flex items-baseline gap-2">
                        <span className="shrink-0 text-[20px] font-bold text-ink">
                          {cropName}
                        </span>
                        <span className="shrink-0 text-[16px] text-mitti">
                          {mandiName}
                        </span>
                        <span
                          aria-hidden="true"
                          className="mx-1 min-w-[16px] flex-1 border-b-2 border-dotted border-rekha"
                        />
                        <span
                          className={`num shrink-0 rounded-[4px] px-2 py-0.5 text-ink ${
                            isFocused ? "bg-soya" : ""
                          }`}
                          style={{ fontSize: "var(--num-l)" }}
                        >
                          {formatRupees(top.net_per_qtl)}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2 text-[15px]">
                        <span className="text-mitti">
                          {t("sell.line", lang, {
                            bhav: formatRupees(top.price),
                            freight: formatRupees(top.freight_per_qtl),
                          })}
                        </span>
                        {snap.gain_vs_nearest > 0 && snap.nearest && (
                          <span className="font-bold text-hara">
                            {t("slip.gain", lang, {
                              mandi:
                                lang === "hi"
                                  ? snap.nearest.mandi.name_hi
                                  : snap.nearest.mandi.name_en,
                              n: formatRupees(snap.gain_vs_nearest),
                            })}
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>

            <section
              aria-label={lang === "hi" ? "अन्य सुविधाएँ" : "Other tools"}
              className="border-t border-rekha pt-3"
            >
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Link
                  href="/prices"
                  className="flex min-h-[56px] items-center justify-between border-b border-rekha px-3 py-3 text-left hover:bg-parchi/45"
                >
                  <div>
                    <p className="text-[18px] font-bold text-ink">
                      {lang === "hi"
                        ? "भाव रुख और अलर्ट"
                        : "Price trend and alerts"}
                    </p>
                    <p className="text-[15px] text-mitti">
                      {lang === "hi"
                        ? "14 दिन का ग्राफ़ और लक्ष्य भाव सूचना"
                        : "14-day line and target price alerts"}
                    </p>
                  </div>
                </Link>

                <Link
                  href="/check"
                  className="flex min-h-[56px] items-center justify-between border-b border-rekha px-3 py-3 text-left hover:bg-parchi/45"
                >
                  <div>
                    <p className="text-[18px] font-bold text-ink">
                      {lang === "hi"
                        ? "फोटो से माल जाँच"
                        : "Photo produce check"}
                    </p>
                    <p className="text-[15px] text-mitti">
                      {lang === "hi"
                        ? "नमी, टूटे दाने और कचरे का अंदाज़ा"
                        : "Estimate moisture, broken grain, and foreign matter"}
                    </p>
                  </div>
                </Link>
              </div>
            </section>
          </div>

          {bestRow && (
            <aside
              aria-label={t("slip.title", lang)}
              className="slip-perforated relative rounded-t-[2px] bg-parchi px-5 pt-5 pb-8 text-ink min-[960px]:sticky min-[960px]:top-20"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rekha pb-3">
                <h2 className="text-[20px] font-bold text-ink">
                  {t("slip.title", lang)}
                </h2>
                {activeSnap.is_demo && (
                  <span className="rounded-[4px] border border-rekha bg-khet px-2 py-0.5 text-[15px] font-medium text-mitti">
                    {t("demo.tag", lang)}
                  </span>
                )}
              </div>

              <p className="mt-3 text-[18px] font-bold text-ink">
                40 {t("sell.qty", lang)}{" "}
                {lang === "hi"
                  ? crops.find((c) => c.id === selectedCrop)?.name_hi
                  : crops.find((c) => c.id === selectedCrop)?.name_en}{" "}
                —{" "}
                {lang === "hi"
                  ? bestRow.mandi.name_hi
                  : bestRow.mandi.name_en}
              </p>
              <p className="text-[15px] text-mitti">
                {formatIstTimestamp(activeSnap.as_of, lang)}
              </p>

              <div className="mt-4 border-t-2 border-ink pt-3">
                <p className="text-[15px] font-medium text-mitti">
                  {t("slip.total", lang)}
                </p>
                <p
                  className="num mt-0.5 text-ink"
                  style={{ fontSize: "var(--num-xl)" }}
                >
                  {formatRupees(bestRow.total)}
                </p>

                {nearestName &&
                  activeSnap.nearest?.mandi.id !== bestRow.mandi.id &&
                  activeSnap.gain_vs_nearest > 0 && (
                    <p className="mt-1 text-[16px] font-bold text-hara">
                      {t("slip.gain", lang, {
                        mandi: nearestName,
                        n: formatRupees(activeSnap.gain_vs_nearest),
                      })}
                    </p>
                  )}
              </div>

              <p className="mt-3 text-[15px] text-mitti">
                {t("slip.disclaimer", lang)}
              </p>

              <div className="mt-4">
                <Link
                  href={`/sell?crop=${selectedCrop}&qty=40`}
                  className="flex min-h-[56px] w-full items-center justify-center rounded-[14px] bg-board px-5 text-[18px] font-bold text-chalk transition-transform duration-75 active:scale-[0.98]"
                >
                  {lang === "hi"
                    ? "पर्ची व पूरी सूची खोलें"
                    : "Open full ranking and slip"}
                </Link>
              </div>
            </aside>
          )}
        </div>
      </main>

      <TabBar active="home" lang={lang} variant="mobile" />
    </div>
  );
}
