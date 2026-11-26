"use client";

import { useEffect } from "react";
import type { Deduction, Lang, Vehicle, VehicleId, Village } from "@/lib/schemas";

interface SheetProps {
  open: boolean;
  lang: Lang;
  villages: readonly Village[];
  vehicles: readonly Vehicle[];
  deductions: readonly Deduction[];
  selectedVillage: string;
  selectedVehicle: VehicleId;
  enabledDeductions: readonly string[];
  onSelectVillage: (id: string) => void;
  onSelectVehicle: (id: VehicleId) => void;
  onToggleDeduction: (id: string) => void;
  onClose: () => void;
}

export function Sheet({
  open,
  lang,
  villages,
  vehicles,
  deductions,
  selectedVillage,
  selectedVehicle,
  enabledDeductions,
  onSelectVillage,
  onSelectVehicle,
  onToggleDeduction,
  onClose,
}: SheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={lang === "hi" ? "गाँव और वाहन चुनें" : "Village and vehicle settings"}
    >
      <div
        className="w-full max-w-lg rounded-t-[24px] bg-parchi px-5 pt-3 pb-7 text-ink transition-transform duration-200 ease-out"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-rekha" />

        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[22px] font-bold text-ink">
            {lang === "hi" ? "गाँव और वाहन" : "Village and vehicle"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[56px] min-w-[56px] rounded-[14px] border-[1.5px] border-ink px-4 text-[16px] font-bold text-ink"
          >
            {lang === "hi" ? "बंद करें" : "Close"}
          </button>
        </div>

        <div className="mt-4">
          <p className="mb-2 text-[15px] font-bold text-mitti">
            {lang === "hi" ? "आपका गाँव" : "Your village"}
          </p>
          <div className="flex flex-wrap gap-2.5">
            {villages.map((v) => {
              const active = v.id === selectedVillage;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onSelectVillage(v.id)}
                  className={`min-h-[56px] rounded-[14px] border-[1.5px] px-4 text-[17px] font-semibold transition-transform duration-75 active:scale-[0.98] ${
                    active
                      ? "border-board bg-board text-chalk"
                      : "border-rekha bg-khet text-ink"
                  }`}
                >
                  {lang === "hi" ? v.name_hi : v.name_en}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          <p className="mb-2 text-[15px] font-bold text-mitti">
            {lang === "hi" ? "वाहन का प्रकार" : "Vehicle type"}
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {vehicles.map((veh) => {
              const active = veh.id === selectedVehicle;
              return (
                <button
                  key={veh.id}
                  type="button"
                  onClick={() => onSelectVehicle(veh.id)}
                  className={`min-h-[56px] rounded-[14px] border-[1.5px] px-4 py-2 text-left transition-transform duration-75 active:scale-[0.98] ${
                    active
                      ? "border-board bg-board text-chalk"
                      : "border-rekha bg-khet text-ink"
                  }`}
                >
                  <div className="text-[17px] font-bold">
                    {lang === "hi" ? veh.name_hi : veh.name_en}
                  </div>
                  <div
                    className={`text-[15px] ${
                      active ? "text-chalk/80" : "text-mitti"
                    }`}
                  >
                    {veh.capacity_qtl} {lang === "hi" ? "क्विंटल" : "qtl"}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          <p className="mb-2 text-[15px] font-bold text-mitti">
            {lang === "hi"
              ? "मंडी खर्च (वैकल्पिक — स्थानीय नियम जाँचें)"
              : "Mandi deductions (optional — confirm local rules)"}
          </p>
          <div className="flex flex-wrap gap-2">
            {deductions.map((d) => {
              const active = enabledDeductions.includes(d.id);
              const unitLabel =
                d.mode === "per_qtl" ? `₹${d.value}` : `${d.value}%`;
              return (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleDeduction(d.id)}
                  className={`min-h-[56px] rounded-[14px] border-[1.5px] px-3.5 text-[15px] font-semibold transition-transform duration-75 active:scale-[0.98] ${
                    active
                      ? "border-board bg-board text-chalk"
                      : "border-rekha bg-khet text-ink"
                  }`}
                >
                  {lang === "hi" ? d.name_hi : d.name_en} ({unitLabel})
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
