import { Suspense } from "react";
import { connection } from "next/server";
import { SellScreen } from "@/components/SellScreen";
import { computeAdviceSignal } from "@/lib/advice-rules";
import { getPricesSeries } from "@/lib/db/prices-service";
import { getRankedMandis } from "@/lib/db/rank-service";
import {
  SEED_CROPS,
  SEED_DEDUCTIONS,
  SEED_VEHICLES,
  SEED_VILLAGES,
} from "@/lib/db/seed";
import { wordAdvice } from "@/lib/llm/advice-wording";
import type { AdviceResponse } from "@/lib/schemas";

async function SellLoader() {
  await connection();
  const initialRank = await getRankedMandis({
    crop: "soy",
    qty: 40,
    village: "sanwer",
    vehicle: "trolley",
  });

  if (!initialRank) {
    return (
      <main className="mx-auto max-w-2xl p-4">
        <p className="text-ink">आज के भाव अभी उपलब्ध नहीं हैं।</p>
      </main>
    );
  }

  let initialAdvice: AdviceResponse | null = null;
  const targetMandi = initialRank.best?.mandi.id ?? "ujjain";
  const priceSeries = await getPricesSeries({
    crop: "soy",
    mandi: targetMandi,
    days: 14,
  });
  if (priceSeries && priceSeries.series.length >= 2) {
    const signal = computeAdviceSignal(priceSeries.series.map((s) => s.price));
    const wording = await wordAdvice({
      verdict: signal.verdict,
      change_7d: signal.change_7d,
      crop: "soy",
      mandi: targetMandi,
      lang: "hi",
    });
    initialAdvice = {
      verdict: signal.verdict,
      text_hi: wording.text_hi,
      text_en: wording.text_en,
      change_7d: signal.change_7d,
      pct_7d: signal.pct_7d,
      vol_pct: signal.vol_pct,
      as_of: priceSeries.as_of,
      is_demo: priceSeries.is_demo,
    };
  }

  return (
    <SellScreen
      initialRank={initialRank}
      initialAdvice={initialAdvice}
      crops={SEED_CROPS}
      villages={SEED_VILLAGES}
      vehicles={SEED_VEHICLES}
      deductions={SEED_DEDUCTIONS}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-[1060px] p-4">
          <div className="rounded-[6px] bg-board p-5 text-chalk">
            <p className="text-[20px] font-bold">मंडी मित्र</p>
            <p className="mt-1 text-[16px] text-chalk/80">
              आज कहाँ बेचें?
            </p>
          </div>
        </main>
      }
    >
      <SellLoader />
    </Suspense>
  );
}
