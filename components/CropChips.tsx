"use client";

import type { Crop, CropId, Lang } from "@/lib/schemas";

interface CropChipsProps {
  crops: readonly Crop[];
  selected: CropId;
  lang: Lang;
  onChange: (crop: CropId) => void;
}

export function CropChips({ crops, selected, lang, onChange }: CropChipsProps) {
  return (
    <div
      role="radiogroup"
      aria-label={lang === "hi" ? "फसल चुनें" : "Choose crop"}
      className="flex flex-wrap gap-3"
    >
      {crops.map((crop) => {
        const isSelected = crop.id === selected;
        return (
          <button
            key={crop.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onChange(crop.id)}
            className={`min-h-[56px] rounded-full border-[1.5px] border-chalk px-5 text-[18px] transition-transform duration-75 active:scale-[0.98] ${
              isSelected
                ? "bg-chalk font-bold text-board"
                : "bg-transparent font-medium text-chalk hover:bg-chalk/10"
            }`}
          >
            {lang === "hi" ? crop.name_hi : crop.name_en}
          </button>
        );
      })}
    </div>
  );
}
