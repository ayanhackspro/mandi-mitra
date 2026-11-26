"use client";

import { useState } from "react";
import { formatIstTimestamp, formatRupees, t } from "@/lib/i18n";
import type { Crop, Lang, RankedRow } from "@/lib/schemas";

interface SlipProps {
  crop: Crop;
  qty: number;
  village: string;
  vehicle: string;
  deductions?: readonly string[];
  selected: RankedRow;
  best: RankedRow | null;
  nearest: RankedRow | null;
  gainVsNearest: number;
  asOf: string;
  isDemo: boolean;
  lang: Lang;
}

export function Slip({
  crop,
  qty,
  village,
  vehicle,
  deductions = [],
  selected,
  best,
  nearest,
  gainVsNearest,
  asOf,
  isDemo,
  lang,
}: SlipProps) {
  const [sharedToast, setSharedToast] = useState(false);

  const mandiName = lang === "hi" ? selected.mandi.name_hi : selected.mandi.name_en;
  const cropName = lang === "hi" ? crop.name_hi : crop.name_en;
  const nearestName = nearest
    ? lang === "hi"
      ? nearest.mandi.name_hi
      : nearest.mandi.name_en
    : null;
  const bestName = best
    ? lang === "hi"
      ? best.mandi.name_hi
      : best.mandi.name_en
    : null;

  const isBestSelected = best?.mandi.id === selected.mandi.id;
  const isNearestSelected = nearest?.mandi.id === selected.mandi.id;

  let comparisonLine: { text: string; tone: "hara" | "laal" } | null = null;
  if (isBestSelected && nearestName && !isNearestSelected && gainVsNearest > 0) {
    comparisonLine = {
      text: t("slip.gain", lang, {
        mandi: nearestName,
        n: formatRupees(gainVsNearest),
      }),
      tone: "hara",
    };
  } else if (!isBestSelected && best && selected.diff_vs_best > 0 && bestName) {
    const totalLess = (best.net_per_qtl - selected.net_per_qtl) * qty;
    comparisonLine = {
      text:
        lang === "hi"
          ? `${bestName} से ${formatRupees(totalLess)} कम`
          : `${formatRupees(totalLess)} less than ${bestName}`,
      tone: "laal",
    };
  }

  const handleShare = async () => {
    const lines = [
      `${t("app.name", lang)} — ${t("slip.title", lang)}`,
      `${qty} ${t("sell.qty", lang)} ${cropName} — ${mandiName}`,
      `${lang === "hi" ? "मंडी भाव" : "Mandi price"}: ${formatRupees(selected.price)} / ${t("sell.qty", lang)}`,
      `${lang === "hi" ? "भाड़ा" : "Freight"}: −${formatRupees(selected.freight_total)} (${formatRupees(selected.freight_per_qtl)} / ${t("sell.qty", lang)})`,
      `${lang === "hi" ? "हाथ में भाव" : "Net per quintal"}: ${formatRupees(selected.net_per_qtl)}`,
      `${t("slip.total", lang)}: ${formatRupees(selected.total)}`,
      t("slip.disclaimer", lang),
      isDemo ? `[${t("demo.tag", lang)}]` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const slipParams = new URLSearchParams({
      crop: crop.id,
      qty: String(qty),
      mandi: selected.mandi.id,
      village,
      vehicle,
      lang,
    });
    if (deductions.length > 0) {
      slipParams.set("deductions", deductions.join(","));
    }
    const slipUrl = `/api/slip.png?${slipParams.toString()}`;

    try {
      let sharedFile = false;
      if (typeof navigator !== "undefined" && navigator.share) {
        try {
          const imgRes = await fetch(slipUrl);
          if (imgRes.ok) {
            const blob = await imgRes.blob();
            const file = new File([blob], `mandi-mitra-${selected.mandi.id}.png`, {
              type: "image/png",
            });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
              await navigator.share({
                files: [file],
                title: t("slip.title", lang),
                text: lines,
              });
              sharedFile = true;
            }
          }
        } catch {
          // Fall through to text share / WhatsApp link
        }
        if (!sharedFile) {
          await navigator.share({ text: lines, title: t("slip.title", lang) });
        }
      } else if (typeof window !== "undefined") {
        const link = document.createElement("a");
        link.href = slipUrl;
        link.download = `mandi-mitra-${selected.mandi.id}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        window.open(
          `https://wa.me/?text=${encodeURIComponent(lines)}`,
          "_blank",
          "noopener,noreferrer",
        );
      }
    } catch {
      // User cancelled share sheet; keep UI calm without error hype.
    }

    setSharedToast(true);
    setTimeout(() => setSharedToast(false), 2600);
  };

  return (
    <aside
      aria-label={t("slip.title", lang)}
      className="slip-perforated relative rounded-t-[2px] bg-parchi px-5 pt-5 pb-8 text-ink"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rekha pb-3">
        <h2 className="text-[20px] font-bold text-ink">{t("slip.title", lang)}</h2>
        {isDemo && (
          <span className="rounded-[4px] border border-rekha bg-khet px-2 py-0.5 text-[15px] font-medium text-mitti">
            {t("demo.tag", lang)}
          </span>
        )}
      </div>

      <p className="mt-3 text-[18px] font-bold text-ink">
        {qty} {t("sell.qty", lang)} {cropName} — {mandiName}
      </p>
      <p className="text-[15px] text-mitti">
        {formatIstTimestamp(asOf, lang)}
      </p>

      <dl className="mt-4 space-y-2.5 text-[16px]">
        <div className="flex items-baseline gap-2">
          <dt className="shrink-0 text-mitti">
            {lang === "hi" ? "मंडी भाव" : "Mandi price"}
          </dt>
          <span
            aria-hidden="true"
            className="flex-1 border-b-2 border-dotted border-rekha"
          />
          <dd className="num shrink-0 text-[18px] text-ink">
            {formatRupees(selected.price)}
          </dd>
        </div>

        <div className="flex items-baseline gap-2">
          <dt className="shrink-0 text-mitti">
            {lang === "hi"
              ? `भाड़ा (${selected.trips} फेरे)`
              : `Freight (${selected.trips} trips)`}
          </dt>
          <span
            aria-hidden="true"
            className="flex-1 border-b-2 border-dotted border-rekha"
          />
          <dd className="num shrink-0 text-[18px] text-laal">
            −{formatRupees(selected.freight_per_qtl)}
          </dd>
        </div>

        <div className="flex items-baseline gap-2">
          <dt className="shrink-0 text-mitti">
            {lang === "hi" ? "कुल भाड़ा" : "Total freight"}
          </dt>
          <span
            aria-hidden="true"
            className="flex-1 border-b-2 border-dotted border-rekha"
          />
          <dd className="num shrink-0 text-[18px] text-ink">
            {formatRupees(selected.freight_total)}
          </dd>
        </div>

        {selected.deductions_per_qtl > 0 && (
          <div className="flex items-baseline gap-2">
            <dt className="shrink-0 text-mitti">
              {lang === "hi" ? "मंडी कटौती" : "Mandi deductions"}
            </dt>
            <span
              aria-hidden="true"
              className="flex-1 border-b-2 border-dotted border-rekha"
            />
            <dd className="num shrink-0 text-[18px] text-laal">
              −{formatRupees(selected.deductions_per_qtl)}
            </dd>
          </div>
        )}

        <div className="flex items-baseline gap-2 border-t border-rekha pt-2.5">
          <dt className="shrink-0 font-bold text-ink">
            {lang === "hi" ? "हाथ में भाव" : "Net per quintal"}
          </dt>
          <span
            aria-hidden="true"
            className="flex-1 border-b-2 border-dotted border-rekha"
          />
          <dd className="num shrink-0 text-[22px] text-ink">
            {formatRupees(selected.net_per_qtl)}
          </dd>
        </div>
      </dl>

      <div className="mt-4 border-t-2 border-ink pt-3">
        <p className="text-[15px] font-medium text-mitti">
          {t("slip.total", lang)}
        </p>
        <p
          className="num mt-0.5 text-ink"
          style={{ fontSize: "var(--num-xl)" }}
        >
          {formatRupees(selected.total)}
        </p>

        {comparisonLine && (
          <p
            className={`mt-1 text-[16px] font-bold ${
              comparisonLine.tone === "hara" ? "text-hara" : "text-laal"
            }`}
          >
            {comparisonLine.text}
          </p>
        )}
      </div>

      <p className="mt-3 text-[15px] text-mitti">
        {t("slip.disclaimer", lang)}
      </p>

      <div className="mt-4">
        <button
          type="button"
          onClick={handleShare}
          className="flex min-h-[56px] w-full items-center justify-center rounded-[14px] bg-board px-5 text-[18px] font-bold text-chalk transition-transform duration-75 active:scale-[0.98]"
        >
          {t("slip.share", lang)}
        </button>

        {sharedToast && (
          <p
            role="status"
            aria-live="polite"
            className="mt-2 text-center text-[15px] font-bold text-hara"
          >
            {t("slip.shared", lang)}
          </p>
        )}
      </div>
    </aside>
  );
}
