"use client";

import { useEffect, useRef, useState } from "react";
import { formatIstTimestamp, formatRupees, t } from "@/lib/i18n";
import { saveUserSettings, useUserSettings } from "@/lib/settings";
import type {
  AdviceResponse,
  AlertDirection,
  AlertItem,
  Crop,
  CropId,
  Mandi,
  PricesResponse,
  VoiceResponse,
} from "@/lib/schemas";
import { AdviceNote } from "./AdviceNote";
import { PriceLine } from "./PriceLine";
import { TabBar } from "./TabBar";
import { VoiceButton } from "./VoiceButton";

interface PricesScreenProps {
  initialPrices: PricesResponse;
  initialAdvice: AdviceResponse;
  initialAlerts: AlertItem[];
  crops: readonly Crop[];
  mandis: readonly Mandi[];
}

export function PricesScreen({
  initialPrices,
  initialAdvice,
  initialAlerts,
  crops,
  mandis,
}: PricesScreenProps) {
  const settings = useUserSettings();
  const lang = settings.lang;
  const [crop, setCrop] = useState<CropId>(initialPrices.crop);
  const [mandiId, setMandiId] = useState<string>(initialPrices.mandi.id);
  const [prices, setPrices] = useState<PricesResponse>(initialPrices);
  const [advice, setAdvice] = useState<AdviceResponse | null>(initialAdvice);
  const [alerts, setAlerts] = useState<AlertItem[]>(initialAlerts);

  const latestPrice =
    prices.series[prices.series.length - 1]?.price ?? 5000;
  const [targetRs, setTargetRs] = useState<number>(
    Math.ceil((latestPrice + 100) / 50) * 50,
  );
  const [direction, setDirection] = useState<AlertDirection>("at_or_above");
  const [savingAlert, setSavingAlert] = useState(false);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const isFirstRender = useRef(true);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const controller = new AbortController();
    const run = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(
          `/api/prices?crop=${crop}&mandi=${mandiId}&days=14`,
          { signal: controller.signal },
        );
        if (!res.ok) return;
        const data = (await res.json()) as PricesResponse;
        setPrices(data);

        const nextLatest = data.series[data.series.length - 1]?.price ?? 5000;
        setTargetRs(Math.ceil((nextLatest + 100) / 50) * 50);

        if (data.series.length >= 2) {
          const advRes = await fetch("/api/advice", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              crop,
              mandi: mandiId,
              history: data.series.map((s) => s.price),
              qty: 40,
              lang,
            }),
            signal: controller.signal,
          });
          if (advRes.ok) {
            setAdvice((await advRes.json()) as AdviceResponse);
          }
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setNoticeMsg(
            lang === "hi"
              ? "भाव लोड नहीं हो सके।"
              : "Could not load prices.",
          );
        }
      } finally {
        setIsLoading(false);
      }
    };
    void run();

    return () => controller.abort();
  }, [crop, mandiId, lang]);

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
    if (intent.crop) setCrop(intent.crop);
    if (intent.mandi) setMandiId(intent.mandi);
    if (intent.intent === "set_alert" && intent.target_rs) {
      setTargetRs(intent.target_rs);
      if (intent.direction) setDirection(intent.direction);
    }
    showNotice(
      lang === "hi" ? `सुना: "${transcript}"` : `Heard: "${transcript}"`,
    );
  };

  const handleCreateAlert = async () => {
    if (!Number.isFinite(targetRs) || targetRs <= 0) return;
    setSavingAlert(true);
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          crop,
          mandi: mandiId,
          target: Math.round(targetRs),
          direction,
        }),
      });
      if (!res.ok) {
        showNotice(
          lang === "hi" ? "अलर्ट सेव नहीं हो सका।" : "Could not save alert.",
        );
        return;
      }
      const json = (await res.json()) as { alert: AlertItem };
      setAlerts((prev) => [json.alert, ...prev]);
      showNotice(t("price.alert.done", lang));
    } finally {
      setSavingAlert(false);
    }
  };

  const handleDeleteAlert = async (id: string) => {
    const res = await fetch(`/api/alerts/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok || res.status === 204) {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    }
  };

  const activeCrop = crops.find((c) => c.id === crop) ?? crops[0];
  const activeMandi = mandis.find((m) => m.id === mandiId) ?? mandis[0];

  return (
    <div className="min-h-screen bg-khet pb-24 text-ink min-[960px]:pb-10">
      <header className="sticky top-0 z-30 border-b border-rekha bg-khet">
        <div className="mx-auto flex min-h-[56px] max-w-[1060px] items-center justify-between gap-2 px-4 py-1.5">
          <div className="flex items-center gap-4">
            <span className="text-[20px] font-bold tracking-tight text-ink">
              {t("app.name", lang)}
            </span>
            <TabBar
              active="prices"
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
          <div className="space-y-4">
            <section className="rounded-[6px] bg-board p-5 text-chalk">
              <h1
                className="font-bold text-chalk"
                style={{ fontSize: "var(--title)" }}
              >
                {t("price.title", lang)} —{" "}
                {lang === "hi" ? activeCrop.name_hi : activeCrop.name_en} (
                {lang === "hi" ? activeMandi.name_hi : activeMandi.name_en})
              </h1>

              <div
                role="radiogroup"
                aria-label={lang === "hi" ? "फसल चुनें" : "Choose crop"}
                className="mt-4 flex flex-wrap gap-2.5"
              >
                {crops.map((c) => {
                  const selected = c.id === crop;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setCrop(c.id)}
                      className={`min-h-[56px] rounded-full border-[1.5px] border-chalk px-5 text-[17px] ${
                        selected
                          ? "bg-chalk font-bold text-board"
                          : "bg-transparent font-medium text-chalk hover:bg-chalk/10"
                      }`}
                    >
                      {lang === "hi" ? c.name_hi : c.name_en}
                    </button>
                  );
                })}
              </div>

              <div
                role="radiogroup"
                aria-label={lang === "hi" ? "मंडी चुनें" : "Choose mandi"}
                className="mt-3 flex flex-wrap gap-2"
              >
                {mandis.map((m) => {
                  const selected = m.id === mandiId;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setMandiId(m.id)}
                      className={`min-h-[56px] rounded-[14px] border px-3.5 text-[15px] ${
                        selected
                          ? "border-soya bg-soya font-bold text-ink"
                          : "border-chalk/40 bg-transparent text-chalk hover:bg-chalk/10"
                      }`}
                    >
                      {lang === "hi" ? m.name_hi : m.name_en}
                    </button>
                  );
                })}
              </div>
            </section>

            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[15px] text-mitti">
              <span>
                {lang === "hi"
                  ? "मंडी मोडल भाव (रुपये प्रति क्विंटल)"
                  : "Mandi modal price (Rs per quintal)"}
              </span>
              <span className="flex items-center gap-2">
                {prices.is_demo && (
                  <span className="rounded-[4px] border border-rekha bg-parchi px-2 py-0.5 font-medium text-ink">
                    {t("demo.tag", lang)}
                  </span>
                )}
                <span>{formatIstTimestamp(prices.as_of, lang)}</span>
              </span>
            </div>

            {prices.is_stale && (
              <div
                role="alert"
                className="rounded-[6px] border-l-4 border-l-laal bg-parchi px-4 py-3 text-[16px] font-semibold text-laal"
              >
                {t("err.stale", lang)}
              </div>
            )}

            <div aria-busy={isLoading}>
              <PriceLine series={prices.series} lang={lang} />
            </div>

            <AdviceNote advice={advice} lang={lang} />

            <section
              aria-label={
                lang === "hi" ? "आज सभी मंडियों के भाव" : "Today across mandis"
              }
              className="border-t border-rekha pt-2"
            >
              <h2 className="mb-1 text-[18px] font-bold text-ink">
                {lang === "hi" ? "आज की सभी मंडियाँ" : "All mandis today"}
              </h2>
              {prices.today_by_mandi.map((item) => {
                const name =
                  lang === "hi" ? item.mandi.name_hi : item.mandi.name_en;
                const diffLabel =
                  item.change_1d > 0
                    ? `+${formatRupees(item.change_1d)}`
                    : item.change_1d < 0
                      ? formatRupees(item.change_1d)
                      : lang === "hi"
                        ? "स्थिर"
                        : "Flat";
                const diffColor =
                  item.change_1d > 0
                    ? "text-hara"
                    : item.change_1d < 0
                      ? "text-laal"
                      : "text-mitti";

                return (
                  <button
                    key={item.mandi.id}
                    type="button"
                    onClick={() => setMandiId(item.mandi.id)}
                    className={`flex min-h-[64px] w-full items-baseline gap-2 border-b border-rekha px-3 py-2 text-left ${
                      item.mandi.id === mandiId
                        ? "border-l-[3px] border-l-ink bg-parchi/60"
                        : "border-l-[3px] border-l-transparent hover:bg-parchi/35"
                    }`}
                  >
                    <span className="shrink-0 text-[18px] font-bold text-ink">
                      {name}
                    </span>
                    <span className={`shrink-0 text-[15px] font-semibold ${diffColor}`}>
                      {diffLabel}
                    </span>
                    <span
                      aria-hidden="true"
                      className="mx-1 flex-1 border-b-2 border-dotted border-rekha"
                    />
                    <span className="num shrink-0 text-[24px] text-ink">
                      {formatRupees(item.price)}
                    </span>
                  </button>
                );
              })}
            </section>
          </div>

          <aside className="rounded-[2px] border border-rekha bg-parchi p-5 min-[960px]:sticky min-[960px]:top-20">
            <h2 className="text-[20px] font-bold text-ink">
              {t("price.alert", lang)}
            </h2>
            <p className="mt-1 text-[15px] text-mitti">
              {lang === "hi" ? activeCrop.name_hi : activeCrop.name_en} —{" "}
              {lang === "hi" ? activeMandi.name_hi : activeMandi.name_en}
            </p>

            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                aria-label={lang === "hi" ? "50 रुपये घटाएं" : "Decrease by 50"}
                onClick={() => setTargetRs((v) => Math.max(500, v - 50))}
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[14px] border-[1.5px] border-ink text-[22px] font-bold text-ink"
              >
                −
              </button>
              <input
                id="alert-target-rs"
                name="target_rs"
                type="number"
                inputMode="numeric"
                value={targetRs}
                onChange={(e) => setTargetRs(Number(e.target.value) || 0)}
                aria-label={
                  lang === "hi" ? "लक्ष्य भाव रुपये" : "Target price in rupees"
                }
                className="num min-h-[56px] w-full rounded-[6px] border border-rekha bg-khet px-3 text-center text-[26px] text-ink"
              />
              <button
                type="button"
                aria-label={lang === "hi" ? "50 रुपये बढ़ाएं" : "Increase by 50"}
                onClick={() => setTargetRs((v) => Math.min(100000, v + 50))}
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[14px] border-[1.5px] border-ink text-[22px] font-bold text-ink"
              >
                +
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDirection("at_or_above")}
                className={`min-h-[56px] rounded-[14px] border px-3 text-[15px] font-semibold ${
                  direction === "at_or_above"
                    ? "border-board bg-board text-chalk"
                    : "border-rekha bg-khet text-ink"
                }`}
              >
                {lang === "hi" ? "या उससे ऊपर" : "Or above"}
              </button>
              <button
                type="button"
                onClick={() => setDirection("at_or_below")}
                className={`min-h-[56px] rounded-[14px] border px-3 text-[15px] font-semibold ${
                  direction === "at_or_below"
                    ? "border-board bg-board text-chalk"
                    : "border-rekha bg-khet text-ink"
                }`}
              >
                {lang === "hi" ? "या उससे नीचे" : "Or below"}
              </button>
            </div>

            <button
              type="button"
              disabled={savingAlert}
              onClick={() => void handleCreateAlert()}
              className="mt-4 flex min-h-[56px] w-full items-center justify-center rounded-[14px] bg-board px-5 text-[18px] font-bold text-chalk transition-transform duration-75 active:scale-[0.98] disabled:opacity-60"
            >
              {t("price.alert.set", lang)}
            </button>

            <div className="mt-5 border-t border-rekha pt-4">
              {alerts.length === 0 ? (
                <p className="text-[15px] text-mitti">
                  {t("empty.alert", lang)}
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {alerts.map((al) => {
                    const c = crops.find((x) => x.id === al.crop);
                    const m = mandis.find((x) => x.id === al.mandi);
                    const cLabel = c
                      ? lang === "hi"
                        ? c.name_hi
                        : c.name_en
                      : al.crop;
                    const mLabel = m
                      ? lang === "hi"
                        ? m.name_hi
                        : m.name_en
                      : al.mandi;
                    return (
                      <li
                        key={al.id}
                        className="flex items-center justify-between gap-2 border-b border-rekha pb-2"
                      >
                        <div>
                          <p className="text-[16px] font-bold text-ink">
                            {cLabel} — {mLabel}
                          </p>
                          <p className="text-[15px] text-mitti">
                            {formatRupees(al.target)}{" "}
                            {al.direction === "at_or_below"
                              ? lang === "hi"
                                ? "या कम"
                                : "or below"
                              : lang === "hi"
                                ? "या ज़्यादा"
                                : "or above"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteAlert(al.id)}
                          className="min-h-[56px] min-w-[56px] rounded-[14px] border border-laal px-3 text-[15px] font-bold text-laal"
                        >
                          {lang === "hi" ? "हटाएं" : "Remove"}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </aside>
        </div>
      </main>

      <TabBar
        active="prices"
        lang={lang}
        variant="mobile"
        onNotice={showNotice}
      />
    </div>
  );
}
