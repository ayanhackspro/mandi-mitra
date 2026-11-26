import { Suspense } from "react";
import { connection } from "next/server";
import { PricesScreen } from "@/components/PricesScreen";
import { computeAdviceSignal } from "@/lib/advice-rules";
import { listAlerts } from "@/lib/db/alerts-service";
import { getPricesSeries } from "@/lib/db/prices-service";
import { SEED_CROPS, SEED_MANDIS } from "@/lib/db/seed";
import { wordAdvice } from "@/lib/llm/advice-wording";

async function PricesLoader() {
  await connection();
  const [prices, alerts] = await Promise.all([
    getPricesSeries({ crop: "soy", mandi: "ujjain", days: 14 }),
    listAlerts(),
  ]);

  if (!prices) {
    return (
      <main className="mx-auto max-w-2xl p-4">
        <p className="text-ink">भाव के आँकड़े अभी उपलब्ध नहीं हैं।</p>
      </main>
    );
  }

  const signal = computeAdviceSignal(prices.series.map((p) => p.price));
  const wording = await wordAdvice({
    verdict: signal.verdict,
    change_7d: signal.change_7d,
    crop: "soy",
    mandi: "ujjain",
    lang: "hi",
  });

  return (
    <PricesScreen
      initialPrices={prices}
      initialAdvice={{
        verdict: signal.verdict,
        text_hi: wording.text_hi,
        text_en: wording.text_en,
        change_7d: signal.change_7d,
        pct_7d: signal.pct_7d,
        vol_pct: signal.vol_pct,
        as_of: prices.as_of,
        is_demo: prices.is_demo,
      }}
      initialAlerts={alerts}
      crops={SEED_CROPS}
      mandis={SEED_MANDIS}
    />
  );
}

export default function PricesPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-[1060px] p-4">
          <div className="rounded-[6px] bg-board p-5 text-chalk">
            <p className="text-[20px] font-bold">मंडी मित्र</p>
            <p className="mt-1 text-[16px] text-chalk/80">भाव</p>
          </div>
        </main>
      }
    >
      <PricesLoader />
    </Suspense>
  );
}
