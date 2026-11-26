"use client";

import { useEffect, useRef, useState } from "react";
import { formatIstTimestamp, t } from "@/lib/i18n";
import type {
  AdviceResponse,
  Crop,
  CropId,
  Deduction,
  PricesResponse,
  RankResponse,
  Vehicle,
  Village,
  VoiceResponse,
} from "@/lib/schemas";
import { saveUserSettings, useUserSettings } from "@/lib/settings";
import { AdviceNote } from "./AdviceNote";
import { Board } from "./Board";
import { LedgerRow } from "./LedgerRow";
import { Sheet } from "./Sheet";
import { Slip } from "./Slip";
import { TabBar } from "./TabBar";
import { VoiceButton } from "./VoiceButton";

interface SellScreenProps {
  initialRank: RankResponse;
  initialAdvice: AdviceResponse | null;
  crops: readonly Crop[];
  villages: readonly Village[];
  vehicles: readonly Vehicle[];
  deductions: readonly Deduction[];
}

export function SellScreen({
  initialRank,
  initialAdvice,
  crops,
  villages,
  vehicles,
  deductions,
}: SellScreenProps) {
  const settings = useUserSettings();
  const lang = settings.lang;
  const villageId = villages.some((v) => v.id === settings.village)
    ? settings.village
    : initialRank.village;
  const vehicleId = vehicles.some((v) => v.id === settings.vehicle)
    ? settings.vehicle
    : initialRank.vehicle;
  const enabledDeductions = settings.deductions;

  const [crop, setCrop] = useState<CropId>(initialRank.crop);
  const [qty, setQty] = useState<number>(initialRank.qty);
  const [rank, setRank] = useState<RankResponse>(initialRank);
  const [advice, setAdvice] = useState<AdviceResponse | null>(initialAdvice);
  const [selectedMandiId, setSelectedMandiId] = useState<string | null>(
    initialRank.best?.mandi.id ?? null,
  );
  const [sheetOpen, setSheetOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [revealKey, setRevealKey] = useState(0);

  const isFirstRender = useRef(true);
  const isFirstAdviceRender = useRef(true);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    try {
      const key = `mandi-mitra:rank:${initialRank.crop}:${initialRank.qty}:${initialRank.village}:${initialRank.vehicle}`;
      window.localStorage.setItem(key, JSON.stringify(initialRank));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, [initialRank]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const deductionsKey = enabledDeductions.slice().sort().join(",");
    const cacheKey = `mandi-mitra:rank:${crop}:${qty}:${villageId}:${vehicleId}:${deductionsKey}`;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLoading(true);
      setErrorMsg(null);
      setIsOffline(false);
      try {
        const params = new URLSearchParams({
          crop,
          qty: String(qty),
          village: villageId,
          vehicle: vehicleId,
        });
        if (deductionsKey) {
          params.set("deductions", deductionsKey);
        }
        const res = await fetch(`/api/rank?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error("Rank request failed");
        }
        const data = (await res.json()) as RankResponse;
        setRank(data);
        setRevealKey((k) => k + 1);
        setSelectedMandiId((prev) => {
          if (prev && data.rows.some((r) => r.mandi.id === prev)) {
            return prev;
          }
          return data.best?.mandi.id ?? null;
        });
        try {
          window.localStorage.setItem(cacheKey, JSON.stringify(data));
        } catch {
          // Ignore storage errors
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          let restored = false;
          try {
            const cachedRaw = window.localStorage.getItem(cacheKey);
            if (cachedRaw) {
              const cached = JSON.parse(cachedRaw) as RankResponse;
              setRank(cached);
              restored = true;
            }
          } catch {
            // Ignore malformed cache
          }

          if (restored || (typeof navigator !== "undefined" && !navigator.onLine)) {
            setIsOffline(true);
          } else {
            setErrorMsg(
              lang === "hi"
                ? "भाव लोड नहीं हो सके। कृपया दोबारा कोशिश करें।"
                : "Could not load mandi ranking. Please try again.",
            );
          }
        }
      } finally {
        setIsLoading(false);
      }
    }, 80);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [crop, qty, villageId, vehicleId, enabledDeductions, lang]);

  const activeCrop = crops.find((c) => c.id === crop) ?? crops[0];
  const activeVillage =
    villages.find((v) => v.id === villageId) ?? villages[0];
  const activeVehicle =
    vehicles.find((v) => v.id === vehicleId) ?? vehicles[0];

  const selectedRow =
    rank.rows.find((r) => r.mandi.id === selectedMandiId) ??
    rank.best ??
    rank.rows[0] ??
    null;

  const targetAdviceMandi = selectedRow?.mandi.id ?? null;

  useEffect(() => {
    if (isFirstAdviceRender.current) {
      isFirstAdviceRender.current = false;
      return;
    }
    if (!targetAdviceMandi) return;

    const controller = new AbortController();
    const run = async () => {
      try {
        const pricesRes = await fetch(
          `/api/prices?crop=${crop}&mandi=${targetAdviceMandi}&days=14`,
          { signal: controller.signal },
        );
        if (!pricesRes.ok) return;
        const pricesData = (await pricesRes.json()) as PricesResponse;
        if (pricesData.series.length < 2) return;

        const advRes = await fetch("/api/advice", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            crop,
            mandi: targetAdviceMandi,
            history: pricesData.series.map((s) => s.price),
            qty,
            lang,
          }),
          signal: controller.signal,
        });
        if (advRes.ok) {
          setAdvice((await advRes.json()) as AdviceResponse);
        }
      } catch {
        // Keep last advice on transient offline error
      }
    };
    void run();

    return () => controller.abort();
  }, [crop, targetAdviceMandi, qty, lang]);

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
      showNotice(
        intent.lang === "en" ? "Switched to English" : "हिंदी भाषा चुनी गई",
      );
      return;
    }

    if (intent.crop) {
      setCrop(intent.crop);
    }
    if (intent.qty_qtl) {
      const clampedQty = Math.min(500, Math.max(1, Math.round(intent.qty_qtl)));
      setQty(clampedQty);
    }
    if (intent.mandi) {
      setSelectedMandiId(intent.mandi);
    }

    if (intent.missing.includes("crop")) {
      showNotice(
        lang === "hi"
          ? `"${transcript}" — कृपया ऊपर फसल चुनें।`
          : `"${transcript}" — please tap a crop above.`,
      );
      return;
    }
    if (intent.missing.includes("qty_qtl")) {
      showNotice(
        lang === "hi"
          ? `"${transcript}" — कृपया ऊपर मात्रा (+ / −) चुनें।`
          : `"${transcript}" — please adjust quantity (+ / −) above.`,
      );
      return;
    }

    showNotice(
      lang === "hi" ? `सुना: "${transcript}"` : `Heard: "${transcript}"`,
    );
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
              active="sell"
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
              onClick={() => setSheetOpen(true)}
              className="hidden min-h-[56px] items-center rounded-[14px] border border-rekha bg-parchi px-3 text-[15px] font-semibold text-ink sm:flex"
            >
              {lang === "hi" ? activeVillage.name_hi : activeVillage.name_en}
            </button>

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
            <Board
              crops={crops}
              crop={crop}
              qty={qty}
              village={activeVillage}
              vehicle={activeVehicle}
              lang={lang}
              onCropChange={(nextCrop) => setCrop(nextCrop)}
              onQtyChange={(nextQty) => setQty(nextQty)}
              onOpenSettings={() => setSheetOpen(true)}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[15px] text-mitti">
              <span>{t("sell.note.cost", lang)}</span>
              <span className="flex items-center gap-2">
                {rank.is_demo && (
                  <span className="rounded-[4px] border border-rekha bg-parchi px-2 py-0.5 font-medium text-ink">
                    {t("demo.tag", lang)}
                  </span>
                )}
                <span>{formatIstTimestamp(rank.as_of, lang)}</span>
              </span>
            </div>

            {isOffline && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-[6px] border-l-4 border-l-soya bg-parchi px-4 py-3 text-[16px] font-semibold text-ink"
              >
                {t("err.offline", lang)} ({formatIstTimestamp(rank.as_of, lang)})
              </div>
            )}

            {rank.is_stale && (
              <div
                role="alert"
                className="rounded-[6px] border-l-4 border-l-laal bg-parchi px-4 py-3 text-[16px] font-semibold text-laal"
              >
                {t("err.stale", lang)}
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="rounded-[6px] border-l-4 border-l-laal bg-parchi px-4 py-3 text-[16px] font-semibold text-laal"
              >
                {errorMsg}
              </div>
            )}

            <section
              aria-label={lang === "hi" ? "मंडियों की सूची" : "Ranked mandis"}
              aria-live="polite"
              aria-busy={isLoading}
              key={revealKey}
              className="border-t border-rekha"
            >
              {rank.rows.map((row, idx) => (
                <LedgerRow
                  key={row.mandi.id}
                  row={row}
                  index={idx}
                  isBest={rank.best?.mandi.id === row.mandi.id}
                  isSelected={selectedRow?.mandi.id === row.mandi.id}
                  lang={lang}
                  onSelect={(id) => setSelectedMandiId(id)}
                />
              ))}

              {rank.rows.length === 0 && (
                <p className="py-6 text-[17px] text-mitti">
                  {t("err.stale", lang)}
                </p>
              )}
            </section>

            <AdviceNote advice={advice} lang={lang} />

            {rank.excluded.length > 0 && (
              <section
                aria-label={
                  lang === "hi"
                    ? "आज बंद या बिना भाव वाली मंडियाँ"
                    : "Closed or unavailable mandis"
                }
                className="pt-2 text-[15px] text-mitti"
              >
                <p className="font-semibold">
                  {lang === "hi"
                    ? "सूची से बाहर मंडियाँ"
                    : "Not ranked today"}
                </p>
                <ul className="mt-1 space-y-1">
                  {rank.excluded.map((ex) => {
                    const name =
                      lang === "hi" ? ex.mandi.name_hi : ex.mandi.name_en;
                    const reasonLabel =
                      ex.reason === "closed_today"
                        ? lang === "hi"
                          ? "आज साप्ताहिक अवकाश"
                          : "Closed today"
                        : ex.reason === "expired_price"
                          ? lang === "hi"
                            ? "7 दिन से पुराना भाव"
                            : "Price older than 7 days"
                          : lang === "hi"
                            ? "आज का भाव उपलब्ध नहीं"
                            : "Price unavailable";
                    return (
                      <li key={ex.mandi.id}>
                        {name} — {reasonLabel}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </div>

          <div className="min-[960px]:sticky min-[960px]:top-20">
            {selectedRow && (
              <Slip
                crop={activeCrop}
                qty={rank.qty}
                village={villageId}
                vehicle={vehicleId}
                deductions={enabledDeductions}
                selected={selectedRow}
                best={rank.best}
                nearest={rank.nearest}
                gainVsNearest={rank.gain_vs_nearest}
                asOf={rank.as_of}
                isDemo={rank.is_demo}
                lang={lang}
              />
            )}
          </div>
        </div>
      </main>

      <TabBar
        active="sell"
        lang={lang}
        variant="mobile"
        onNotice={showNotice}
      />

      <Sheet
        open={sheetOpen}
        lang={lang}
        villages={villages}
        vehicles={vehicles}
        deductions={deductions}
        selectedVillage={villageId}
        selectedVehicle={vehicleId}
        enabledDeductions={enabledDeductions}
        onSelectVillage={(id) => {
          saveUserSettings({ ...settings, village: id });
          setSheetOpen(false);
        }}
        onSelectVehicle={(id) => {
          saveUserSettings({ ...settings, vehicle: id });
          setSheetOpen(false);
        }}
        onToggleDeduction={(id) => {
          const next = enabledDeductions.includes(id)
            ? enabledDeductions.filter((x) => x !== id)
            : [...enabledDeductions, id];
          saveUserSettings({ ...settings, deductions: next });
        }}
        onClose={() => setSheetOpen(false)}
      />
    </div>
  );
}
