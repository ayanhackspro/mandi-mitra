"use client";

import { formatRupees, t } from "@/lib/i18n";
import type { Lang, RankedRow } from "@/lib/schemas";

interface LedgerRowProps {
  row: RankedRow;
  isBest: boolean;
  isSelected: boolean;
  lang: Lang;
  index: number;
  onSelect: (mandiId: string) => void;
}

export function LedgerRow({
  row,
  isBest,
  isSelected,
  lang,
  index,
  onSelect,
}: LedgerRowProps) {
  const mandiName = lang === "hi" ? row.mandi.name_hi : row.mandi.name_en;
  const kmLabel = lang === "hi" ? `${row.km} कि.मी.` : `${row.km} km`;
  const priceLine = t("sell.line", lang, {
    bhav: formatRupees(row.price),
    freight: formatRupees(row.freight_per_qtl),
  });

  return (
    <button
      type="button"
      onClick={() => onSelect(row.mandi.id)}
      aria-pressed={isSelected}
      style={{ animationDelay: `${Math.min(index, 5) * 70}ms` }}
      className={`ledger-reveal w-full min-h-[76px] border-b border-rekha px-3 py-3 text-left transition-transform duration-75 active:scale-[0.98] ${
        isSelected
          ? "border-l-[3px] border-l-ink bg-parchi/60"
          : "border-l-[3px] border-l-transparent hover:bg-parchi/35"
      }`}
    >
      <div className="flex items-baseline gap-2">
        <span className="shrink-0 text-[20px] font-bold text-ink">
          {mandiName}
        </span>
        <span className="shrink-0 text-[15px] text-mitti">{kmLabel}</span>
        <span
          aria-hidden="true"
          className="mx-1 min-w-[16px] flex-1 border-b-2 border-dotted border-rekha"
        />
        <span
          className={`num shrink-0 rounded-[4px] px-2 py-0.5 text-ink ${
            isBest ? "bg-soya" : ""
          }`}
          style={{ fontSize: "var(--num-l)" }}
        >
          {formatRupees(row.net_per_qtl)}
        </span>
      </div>

      <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2 text-[15px]">
        <span className="text-mitti">{priceLine}</span>
        {isBest ? (
          <span className="font-bold text-hara">{t("sell.best", lang)}</span>
        ) : (
          <span className="font-semibold text-laal">
            {t("sell.diff", lang, { n: formatRupees(row.diff_vs_best) })}
          </span>
        )}
      </div>
    </button>
  );
}
