"use client";

import { useEffect, useRef } from "react";
import { t } from "@/lib/i18n";
import type { Lang } from "@/lib/schemas";

interface QtyStepperProps {
  qty: number;
  lang: Lang;
  min?: number;
  max?: number;
  step?: number;
  onChange: (nextQty: number) => void;
}

export function QtyStepper({
  qty,
  lang,
  min = 5,
  max = 500,
  step = 5,
  onChange,
}: QtyStepperProps) {
  const qtyRef = useRef(qty);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    qtyRef.current = qty;
  }, [qty]);

  const stopHold = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => stopHold, []);

  const applyDelta = (delta: number) => {
    const next = Math.min(max, Math.max(min, qtyRef.current + delta));
    if (next !== qtyRef.current) {
      qtyRef.current = next;
      onChange(next);
    }
  };

  const startHold = (delta: number) => {
    stopHold();
    applyDelta(delta);
    timeoutRef.current = setTimeout(() => {
      intervalRef.current = setInterval(() => {
        applyDelta(delta);
      }, 110);
    }, 380);
  };

  return (
    <div className="flex items-center justify-between gap-3 pt-1">
      <button
        type="button"
        disabled={qty <= min}
        aria-label={
          lang === "hi"
            ? `${step} क्विंटल घटाएं`
            : `Decrease by ${step} quintal`
        }
        onPointerDown={(e) => {
          if (e.button !== 0 && e.pointerType === "mouse") return;
          startHold(-step);
        }}
        onPointerUp={stopHold}
        onPointerLeave={stopHold}
        onPointerCancel={stopHold}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            applyDelta(-step);
          }
        }}
        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[14px] border-[1.5px] border-chalk/80 bg-chalk/10 text-[28px] font-bold text-chalk transition-transform duration-75 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
      >
        −
      </button>

      <div className="flex items-baseline justify-center gap-2 text-center">
        <span
          className="num text-chalk"
          style={{ fontSize: "var(--num-l)" }}
          aria-live="polite"
        >
          {qty}
        </span>
        <span className="text-[18px] font-medium text-chalk/90">
          {t("sell.qty", lang)}
        </span>
      </div>

      <button
        type="button"
        disabled={qty >= max}
        aria-label={
          lang === "hi"
            ? `${step} क्विंटल बढ़ाएं`
            : `Increase by ${step} quintal`
        }
        onPointerDown={(e) => {
          if (e.button !== 0 && e.pointerType === "mouse") return;
          startHold(step);
        }}
        onPointerUp={stopHold}
        onPointerLeave={stopHold}
        onPointerCancel={stopHold}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            applyDelta(step);
          }
        }}
        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[14px] border-[1.5px] border-chalk/80 bg-chalk/10 text-[28px] font-bold text-chalk transition-transform duration-75 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
      >
        +
      </button>
    </div>
  );
}
