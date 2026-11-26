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
import { CropIdSchema, type AdviceResponse, type CropId } from "@/lib/schemas";

interface SellPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function SellLoader({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const params = await searchParamsPromise;

  const rawCrop = typeof params.crop === "string" ? params.crop : undefined;
  const parsedCrop = CropIdSchema.safeParse(rawCrop);
  const crop: CropId = parsedCrop.success ? parsedCrop.data : "soy";

  const rawQty = typeof params.qty === "string" ? Number(params.qty) : NaN;
  const qty =
    Number.isFinite(rawQty) && rawQty >= 5 && rawQty <= 500
      ? Math.round(rawQty)
      : 40;

  const initialRank = await getRankedMandis({
    crop,
    qty,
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
    crop,
    mandi: targetMandi,
    days: 14,
  });
  if (priceSeries && priceSeries.series.length >= 2) {
    const signal = computeAdviceSignal(priceSeries.series.map((s) => s.price));
    const wording = await wordAdvice({
      verdict: signal.verdict,
      change_7d: signal.change_7d,
      crop,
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

export default function SellPage({ searchParams }: SellPageProps) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-[1060px] p-4">
          <div className="rounded-[6px] bg-board p-5 text-chalk">
            <p className="text-[20px] font-bold">मंडी मित्र</p>
            <p className="mt-1 text-[16px] text-chalk/80">आज कहाँ बेचें?</p>
          </div>
        </main>
      }
    >
      <SellLoader searchParamsPromise={searchParams} />
    </Suspense>
  );
}
