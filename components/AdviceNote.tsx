"use client";

import type { AdviceResponse, Lang } from "@/lib/schemas";

interface AdviceNoteProps {
  advice: AdviceResponse | null;
  lang: Lang;
}

export function AdviceNote({ advice, lang }: AdviceNoteProps) {
  if (!advice) return null;

  const text = lang === "hi" ? advice.text_hi : advice.text_en;

  return (
    <section
      aria-label={lang === "hi" ? "भाव सलाह" : "Price note"}
      className="border-l-[3px] border-l-hara py-1 pl-3.5"
    >
      <p className="text-[15px] font-semibold text-mitti">
        {lang === "hi" ? "सलाह" : "Note"}
      </p>
      <p className="mt-0.5 font-serif text-[18px] leading-[1.6] text-ink">
        {text}
      </p>
    </section>
  );
}
