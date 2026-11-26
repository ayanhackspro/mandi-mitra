"use client";

import { formatRupees } from "@/lib/i18n";
import type { Lang, PriceSeriesPoint } from "@/lib/schemas";

interface PriceLineProps {
  series: readonly PriceSeriesPoint[];
  lang: Lang;
}

function formatShortDate(isoDate: string, lang: Lang): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const date = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  if (!Number.isFinite(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  }).format(date);
}

/**
 * Hand-rolled 14-day SVG price line per DESIGN.md:
 * single Ink line, Soya dot on today, no gridlines.
 */
export function PriceLine({ series, lang }: PriceLineProps) {
  if (series.length === 0) {
    return (
      <div className="rounded-[6px] border border-rekha bg-parchi p-4 text-[15px] text-mitti">
        {lang === "hi" ? "भाव इतिहास उपलब्ध नहीं है।" : "No price history available."}
      </div>
    );
  }

  const width = 560;
  const height = 160;
  const padX = 16;
  const padTop = 18;
  const padBottom = 18;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;

  const prices = series.map((p) => p.price);
  const minP = Math.min(...prices);
  const maxP = Math.max(...prices);
  const span = Math.max(1, maxP - minP);

  const coords = series.map((pt, idx) => {
    const x =
      series.length === 1
        ? padX + innerW / 2
        : padX + (idx / (series.length - 1)) * innerW;
    const y = padTop + (1 - (pt.price - minP) / span) * innerH;
    return { x, y, ...pt };
  });

  const pathD = coords
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");

  const first = coords[0];
  const latest = coords[coords.length - 1];

  return (
    <div className="rounded-[6px] border border-rekha bg-parchi p-4">
      <div className="flex items-baseline justify-between gap-2 text-[15px] text-mitti">
        <span>
          {lang === "hi" ? `${series.length} दिन का भाव` : `${series.length}-day price`}
        </span>
        <span className="num text-[18px] text-ink">
          {formatRupees(minP)} – {formatRupees(maxP)}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mt-2 h-40 w-full overflow-visible"
        role="img"
        aria-label={
          lang === "hi"
            ? `${series.length} दिनों का मंडी भाव ग्राफ़`
            : `${series.length}-day mandi price line`
        }
      >
        <path
          d={pathD}
          fill="none"
          stroke="#1B2B23"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx={latest.x}
          cy={latest.y}
          r="7"
          fill="#F2B705"
          stroke="#1B2B23"
          strokeWidth="2.5"
        />
      </svg>

      <div className="mt-1 flex items-baseline justify-between text-[15px] text-mitti">
        <span>{formatShortDate(first.date, lang)}</span>
        <span className="font-semibold text-ink">
          {lang === "hi" ? "आज" : "Today"} {formatRupees(latest.price)}
        </span>
      </div>
    </div>
  );
}
