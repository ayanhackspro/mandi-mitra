"use client";

import { t } from "@/lib/i18n";
import type { Crop, CropId, Lang, Vehicle, Village } from "@/lib/schemas";
import { CropChips } from "./CropChips";
import { QtyStepper } from "./QtyStepper";

interface BoardProps {
  crops: readonly Crop[];
  crop: CropId;
  qty: number;
  village: Village;
  vehicle: Vehicle;
  lang: Lang;
  onCropChange: (crop: CropId) => void;
  onQtyChange: (qty: number) => void;
  onOpenSettings: () => void;
}

export function Board({
  crops,
  crop,
  qty,
  village,
  vehicle,
  lang,
  onCropChange,
  onQtyChange,
  onOpenSettings,
}: BoardProps) {
  return (
    <section
      aria-label={t("sell.title", lang)}
      className="rounded-[6px] bg-board p-5 text-chalk"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1
          className="font-bold leading-snug text-chalk"
          style={{ fontSize: "var(--title)" }}
        >
          {t("sell.title", lang)}
        </h1>

        <button
          type="button"
          onClick={onOpenSettings}
          className="min-h-[56px] rounded-[14px] border border-chalk/35 px-3.5 text-[15px] font-medium text-chalk/95 transition-transform duration-75 hover:bg-chalk/10 active:scale-[0.98]"
        >
          {lang === "hi"
            ? `${village.name_hi} (${vehicle.name_hi})`
            : `${village.name_en} (${vehicle.name_en})`}
        </button>
      </div>

      <div className="mt-4">
        <CropChips
          crops={crops}
          selected={crop}
          lang={lang}
          onChange={onCropChange}
        />
      </div>

      <div className="mt-5 border-t border-chalk/20 pt-4">
        <QtyStepper qty={qty} lang={lang} onChange={onQtyChange} />
      </div>
    </section>
  );
}
