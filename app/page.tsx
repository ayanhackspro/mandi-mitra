import { Suspense } from "react";
import { connection } from "next/server";
import { HomeScreen } from "@/components/HomeScreen";
import { getRankedMandis } from "@/lib/db/rank-service";
import {
  SEED_CROPS,
  SEED_VEHICLES,
  SEED_VILLAGES,
} from "@/lib/db/seed";
import type { CropId, RankResponse } from "@/lib/schemas";

async function HomeLoader() {
  await connection();
  const [soy, wheat, maize] = await Promise.all([
    getRankedMandis({ crop: "soy", qty: 40, village: "sanwer", vehicle: "trolley" }),
    getRankedMandis({ crop: "wheat", qty: 40, village: "sanwer", vehicle: "trolley" }),
    getRankedMandis({ crop: "maize", qty: 40, village: "sanwer", vehicle: "trolley" }),
  ]);

  if (!soy || !wheat || !maize) {
    return (
      <main className="mx-auto max-w-2xl p-4">
        <p className="text-ink">आज के भाव अभी उपलब्ध नहीं हैं।</p>
      </main>
    );
  }

  const snapshots: Record<CropId, RankResponse> = {
    soy,
    wheat,
    maize,
  };

  return (
    <HomeScreen
      crops={SEED_CROPS}
      villages={SEED_VILLAGES}
      vehicles={SEED_VEHICLES}
      snapshots={snapshots}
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
              आज कहाँ बेचें, और हाथ में कितना मिलेगा?
            </p>
          </div>
        </main>
      }
    >
      <HomeLoader />
    </Suspense>
  );
}
