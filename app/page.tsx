import { Suspense } from "react";
import { connection } from "next/server";
import { SellScreen } from "@/components/SellScreen";
import { getRankedMandis } from "@/lib/db/rank-service";
import {
  SEED_CROPS,
  SEED_VEHICLES,
  SEED_VILLAGES,
} from "@/lib/db/seed";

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

  return (
    <SellScreen
      initialRank={initialRank}
      crops={SEED_CROPS}
      villages={SEED_VILLAGES}
      vehicles={SEED_VEHICLES}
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
