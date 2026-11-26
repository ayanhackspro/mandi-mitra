"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatIstTimestamp, formatRupees, t } from "@/lib/i18n";
import type {
  Crop,
  CropId,
  RankResponse,
  Vehicle,
  Village,
  VoiceResponse,
} from "@/lib/schemas";
import { saveUserSettings, useUserSettings } from "@/lib/settings";
import { CropChips } from "./CropChips";
import { TabBar } from "./TabBar";
import { VoiceButton } from "./VoiceButton";

interface HomeScreenProps {
  crops: readonly Crop[];
  villages: readonly Village[];
  vehicles: readonly Vehicle[];
  snapshots: Record<CropId, RankResponse>;
}

function ScaleIcon({ className = "h-6 w-6 text-board" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3v18M5 8h14M3 14l2-6 2 6a2.5 2.5 0 0 1-4 0zM17 14l2-6 2 6a2.5 2.5 0 0 1-4 0z" />
    </svg>
  );
}

function VoiceFeatureIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-6 w-6 text-board"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8" />
    </svg>
  );
}

function SlipIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-6 w-6 text-board"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 3h14v18l-2.5-1.5L14 21l-2-1.5L10 21l-2.5-1.5L5 21V3z" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </svg>
  );
}

function TrendIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-6 w-6 text-board"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 17l6-6 4 4 8-8" />
      <path d="M17 7h4v4" />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-6 w-6 text-board"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="6" width="18" height="14" rx="2" />
      <circle cx="12" cy="13" r="3.5" />
      <path d="M8 6l1.5-2h5L16 6" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-6 w-6 text-board"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

export function HomeScreen({
  crops,
  villages,
  vehicles,
  snapshots,
}: HomeScreenProps) {
  const router = useRouter();
  const settings = useUserSettings();
  const lang = settings.lang;
  const [selectedCrop, setSelectedCrop] = useState<CropId>("soy");
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const activeVillage =
    villages.find((v) => v.id === settings.village) ?? villages[0];
  const activeVehicle =
    vehicles.find((v) => v.id === settings.vehicle) ?? vehicles[0];

  const activeSnap = snapshots[selectedCrop];
  const bestRow = activeSnap.best ?? activeSnap.rows[0] ?? null;
  const highestGrossRow = activeSnap.rows.reduce(
    (max, r) => (r.price > max.price ? r : max),
    activeSnap.rows[0],
  );
  const nearestName = activeSnap.nearest
    ? lang === "hi"
      ? activeSnap.nearest.mandi.name_hi
      : activeSnap.nearest.mandi.name_en
    : null;

  const showNotice = (msg: string) => {
    setNoticeMsg(msg);
    setTimeout(() => setNoticeMsg(null), 3500);
  };

  const handleVoiceResult = (res: VoiceResponse) => {
    const { intent, transcript } = res;
    if (intent.intent === "unknown") {
      showNotice(t("err.voice", lang));
      return;
    }
    if (intent.intent === "change_language" && intent.lang) {
      saveUserSettings({ ...settings, lang: intent.lang });
      return;
    }
    if (intent.intent === "price_query") {
      const targetCrop = intent.crop ?? selectedCrop;
      router.push(`/prices?crop=${targetCrop}`);
      return;
    }
    const params = new URLSearchParams();
    params.set("crop", intent.crop ?? selectedCrop);
    if (intent.qty_qtl) {
      params.set(
        "qty",
        String(Math.min(500, Math.max(5, Math.round(intent.qty_qtl)))),
      );
    }
    showNotice(
      lang === "hi" ? `सुना: "${transcript}"` : `Heard: "${transcript}"`,
    );
    router.push(`/sell?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-khet pb-24 text-ink min-[960px]:pb-14">
      <header className="sticky top-0 z-30 border-b border-rekha bg-khet">
        <div className="mx-auto flex min-h-[56px] max-w-[1060px] items-center justify-between gap-2 px-4 py-1.5">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex min-h-[56px] items-center text-[20px] font-bold tracking-tight text-ink"
            >
              {t("app.name", lang)}
            </Link>
            <TabBar active="home" lang={lang} variant="desktop" />
          </div>

          <div className="flex items-center gap-2">
            <VoiceButton
              lang={lang}
              onResult={handleVoiceResult}
              onError={(msg) => showNotice(msg)}
            />

            <Link
              href="/sell"
              className="hidden min-h-[56px] items-center rounded-[14px] border border-rekha bg-parchi px-3 text-[15px] font-semibold text-ink sm:flex"
            >
              {lang === "hi" ? activeVillage.name_hi : activeVillage.name_en}
            </Link>

            <button
              type="button"
              onClick={() =>
                saveUserSettings({
                  ...settings,
                  lang: lang === "hi" ? "en" : "hi",
                })
              }
              aria-label={
                lang === "hi" ? "Switch to English" : "हिंदी में बदलें"
              }
              className="flex min-h-[56px] min-w-[56px] items-center justify-center rounded-[14px] border-[1.5px] border-ink px-3 text-[16px] font-bold text-ink transition-transform duration-75 active:scale-[0.98]"
            >
              {lang === "hi" ? "EN" : "हि"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1060px] space-y-10 px-4 pt-5">
        {noticeMsg && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-[6px] border-l-4 border-l-board bg-parchi px-4 py-2.5 text-[15px] text-ink"
          >
            {noticeMsg}
          </div>
        )}

        {/* 1. HERO: Bhav Board + Live Weighbridge Slip Example */}
        <section
          aria-label={
            lang === "hi" ? "मंडी मित्र परिचय" : "Mandi Mitra hero"
          }
          className="grid grid-cols-1 gap-6 min-[960px]:grid-cols-[minmax(0,640px)_380px] min-[960px]:items-start min-[960px]:gap-8"
        >
          <div className="rounded-[6px] bg-board p-6 text-chalk sm:p-7">
            <p className="text-[15px] font-medium text-chalk/80">
              {lang === "hi"
                ? `मालवा क्षेत्र: सांवेर, इंदौर, देवास, उज्जैन, मंदसौर`
                : `Malwa belt: Sanwer, Indore, Dewas, Ujjain, Mandsaur`}
            </p>

            <h1
              className="mt-2 font-bold leading-tight text-chalk"
              style={{ fontSize: "clamp(1.75rem, 5vw, 2.5rem)" }}
            >
              {lang === "hi"
                ? "एक फसल, पाँच मंडियाँ — भाड़ा घटाकर सबसे ज़्यादा पैसा कहाँ मिलेगा?"
                : "Same crop, five mandis — where do you keep the most rupees after freight?"}
            </h1>

            <p className="mt-3 max-w-[56ch] text-[18px] leading-relaxed text-chalk/90">
              {lang === "hi"
                ? "मंडी मित्र मालवा के किसानों के लिए हिंदी, आवाज़-आधारित सहायक है। यह सिर्फ़ मंडी भाव नहीं दिखाता — आपके गाँव से दूरी और ट्रॉली या पिकअप के फेरों का भाड़ा घटाकर बताता है कि आज किस मंडी में हाथ में कितना रुपया पहुंचेगा।"
                : "Mandi Mitra is a Hindi, voice-first assistant for Malwa farmers. Instead of raw price lists, it subtracts real distance and vehicle trips from today's rates so you see exact net rupees in hand."}
            </p>

            <div className="mt-5">
              <p className="mb-2 text-[15px] font-medium text-chalk/80">
                {lang === "hi"
                  ? "फसल चुनें और आज का हिसाब देखें"
                  : "Pick a crop to preview today's net best"}
              </p>
              <CropChips
                crops={crops}
                selected={selectedCrop}
                lang={lang}
                onChange={setSelectedCrop}
              />
            </div>

            <div className="mt-6 flex flex-wrap gap-3 border-t border-chalk/20 pt-5">
              <Link
                href={`/sell?crop=${selectedCrop}&qty=40`}
                className="flex min-h-[56px] flex-1 items-center justify-center rounded-[14px] bg-chalk px-5 text-[18px] font-bold text-board transition-transform duration-75 active:scale-[0.98]"
              >
                {lang === "hi"
                  ? "मंडी तुलना और पर्ची खोलें"
                  : "Open ranking and slip"}
              </Link>

              <Link
                href={`/prices?crop=${selectedCrop}`}
                className="flex min-h-[56px] items-center justify-center rounded-[14px] border-[1.5px] border-chalk px-5 text-[17px] font-bold text-chalk transition-transform duration-75 hover:bg-chalk/10 active:scale-[0.98]"
              >
                {lang === "hi" ? "14 दिन के भाव" : "14-day prices"}
              </Link>
            </div>
          </div>

          {bestRow && (
            <aside
              aria-label={t("slip.title", lang)}
              className="slip-perforated relative rounded-t-[2px] bg-parchi px-5 pt-5 pb-8 text-ink"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rekha pb-3">
                <h2 className="text-[20px] font-bold text-ink">
                  {lang === "hi"
                    ? "आज का उदाहरण (40 क्विंटल)"
                    : "Today's example (40 quintal)"}
                </h2>
                {activeSnap.is_demo && (
                  <span className="rounded-[4px] border border-rekha bg-khet px-2 py-0.5 text-[15px] font-medium text-mitti">
                    {t("demo.tag", lang)}
                  </span>
                )}
              </div>

              <p className="mt-3 text-[17px] font-bold text-ink">
                {lang === "hi"
                  ? `${activeVillage.name_hi} (${activeVehicle.name_hi}) से ${crops.find((c) => c.id === selectedCrop)?.name_hi}`
                  : `${crops.find((c) => c.id === selectedCrop)?.name_en} from ${activeVillage.name_en} (${activeVehicle.name_en})`}
              </p>
              <p className="text-[15px] text-mitti">
                {formatIstTimestamp(activeSnap.as_of, lang)}
              </p>

              <div className="mt-4 space-y-2 border-t border-rekha pt-3 text-[15px]">
                {highestGrossRow &&
                  highestGrossRow.mandi.id !== bestRow.mandi.id && (
                    <div className="flex items-baseline justify-between gap-2 text-mitti">
                      <span>
                        {lang === "hi"
                          ? `ऊँचा भाव (${highestGrossRow.mandi.name_hi})`
                          : `Highest headline (${highestGrossRow.mandi.name_en})`}
                      </span>
                      <span className="num text-[17px] text-laal">
                        {formatRupees(highestGrossRow.price)} −{" "}
                        {formatRupees(highestGrossRow.freight_per_qtl)} ={" "}
                        {formatRupees(highestGrossRow.net_per_qtl)}
                      </span>
                    </div>
                  )}

                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-bold text-ink">
                    {lang === "hi"
                      ? `सबसे ज़्यादा हाथ में (${bestRow.mandi.name_hi})`
                      : `Best net in hand (${bestRow.mandi.name_en})`}
                  </span>
                  <span className="num rounded-[4px] bg-soya px-2 py-0.5 text-[20px] text-ink">
                    {formatRupees(bestRow.net_per_qtl)}
                  </span>
                </div>
              </div>

              <div className="mt-4 border-t-2 border-ink pt-3">
                <p className="text-[15px] font-medium text-mitti">
                  {t("slip.total", lang)}
                </p>
                <p
                  className="num mt-0.5 text-ink"
                  style={{ fontSize: "var(--num-xl)" }}
                >
                  {formatRupees(bestRow.total)}
                </p>

                {nearestName &&
                  activeSnap.nearest?.mandi.id !== bestRow.mandi.id &&
                  activeSnap.gain_vs_nearest > 0 && (
                    <p className="mt-1 text-[16px] font-bold text-hara">
                      {t("slip.gain", lang, {
                        mandi: nearestName,
                        n: formatRupees(activeSnap.gain_vs_nearest),
                      })}
                    </p>
                  )}
              </div>

              <p className="mt-3 text-[15px] text-mitti">
                {t("slip.disclaimer", lang)}
              </p>

              <div className="mt-4">
                <Link
                  href={`/sell?crop=${selectedCrop}&qty=40`}
                  className="flex min-h-[56px] w-full items-center justify-center rounded-[14px] bg-board px-5 text-[18px] font-bold text-chalk transition-transform duration-75 active:scale-[0.98]"
                >
                  {lang === "hi"
                    ? "अपनी मात्रा डालकर गिनें"
                    : "Calculate for your quantity"}
                </Link>
              </div>
            </aside>
          )}
        </section>

        {/* 2. WHAT THIS PROJECT SOLVES: Editorial Problem-to-Solution Ledger */}
        <section
          aria-label={
            lang === "hi"
              ? "यह प्रोजेक्ट क्या समस्या हल करता है"
              : "What Mandi Mitra solves"
          }
          className="border-t border-rekha pt-8"
        >
          <div className="grid grid-cols-1 gap-6 min-[960px]:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] min-[960px]:items-end">
            <div>
              <h2
                className="font-bold leading-snug text-ink"
                style={{ fontSize: "var(--title)" }}
              >
                {lang === "hi"
                  ? "मालवा के किसान के लिए यह क्या समस्या हल करता है?"
                  : "What problem does Mandi Mitra solve?"}
              </h2>
              <p className="mt-2 max-w-[58ch] text-[17px] text-mitti">
                {lang === "hi"
                  ? "पास की मंडी चुनें या 60 कि.मी. दूर जाएं — सही फैसला सिर्फ़ भाव से नहीं, भाड़े और फेरों के बाद हाथ में बचे रुपयों से होता है।"
                  : "Choosing between the nearest mandi and a 60 km drive should be decided by net rupees in hand, not phone calls or rumours."}
              </p>
            </div>

            <blockquote className="border-l-[3px] border-l-hara bg-parchi px-4 py-3 font-serif text-[18px] leading-[1.55] text-ink">
              {lang === "hi"
                ? "“मंडी का ऊँचा भाव नहीं, भाड़ा घटाकर जो रुपया हाथ में बचे — वही किसान की असली कमाई है।”"
                : "“Not the highest headline rate, but the rupees left in your hand after freight — that is the true price.”"}
            </blockquote>
          </div>

          <div className="mt-6 overflow-hidden rounded-[2px] border border-rekha bg-parchi">
            <div className="hidden grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] border-b border-rekha bg-khet/65 px-5 py-3 text-[15px] font-bold text-ink min-[960px]:grid">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 rounded-full bg-laal"
                />
                <span>
                  {lang === "hi" ? "बिना मंडी मित्र" : "Without Mandi Mitra"}
                </span>
              </div>
              <div className="flex items-center gap-2 pl-6">
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 rounded-full bg-hara"
                />
                <span>
                  {lang === "hi" ? "मंडी मित्र के साथ" : "With Mandi Mitra"}
                </span>
              </div>
            </div>

            {[
              {
                tag_bad_hi: "भाड़े की अनदेखी",
                tag_bad_en: "Hidden freight loss",
                stat_bad: "₹5,010 − ₹235 = ₹4,776",
                title_bad_hi: "ऊँचा मंडी भाव भ्रमित करता है",
                title_bad_en: "Headline prices mislead",
                desc_bad_hi:
                  "165 कि.मी. दूर की मंडी का भाव ₹140 ज़्यादा दिखता है, पर ट्रॉली के आने-जाने और कई फेरों का भाड़ा मुनाफा खत्म कर देता है।",
                desc_bad_en:
                  "A farther mandi quotes ₹140 more per quintal, yet round-trip transport across multiple trips wipes out the gain.",
                tag_good_hi: "पक्का शुद्ध हिसाब",
                tag_good_en: "Net-in-hand math",
                stat_good: "₹4,870 − ₹67 = ₹4,803",
                title_good_hi: "हाथ में आने वाले रुपये के क्रम में रैंकिंग",
                title_good_en: "Net rupees ranked first",
                desc_good_hi:
                  "फसल, मात्रा और वाहन (ट्रॉली, पिकअप, ट्रक) का भाड़ा घटाकर सबसे ज़्यादा कमाई वाली मंडी सबसे ऊपर दिखती है।",
                desc_good_en:
                  "Deterministic math computes trips, round-trip freight, and optional deductions so the best mandi sits on top.",
              },
              {
                tag_bad_hi: "अनुमान और फ़ोन कॉल",
                tag_bad_en: "Phone calls & rumours",
                stat_bad: lang === "hi" ? "कोई स्पष्ट हिसाब नहीं" : "No trend check",
                title_bad_hi: "आज बेचें या रुकें — सिर्फ़ अटकलें",
                title_bad_en: "Guesswork on sell timing",
                desc_bad_hi:
                  "पिछले दो हफ़्ते में भाव बढ़ा है या गिरा, और मनचाहा भाव कब आया — यह पूछने में समय और अवसर दोनों निकलते हैं।",
                desc_bad_en:
                  "Deciding whether to sell today or wait two days relies on word of mouth instead of recent mandi history.",
                tag_good_hi: "कोड गिनता है, एआई समझाता है",
                tag_good_en: "Code computes, AI words",
                stat_good: lang === "hi" ? "14 दिन + अलर्ट" : "14-day + alerts",
                title_good_hi: "7-दिन नियम, सरल सलाह और लक्ष्य भाव अलर्ट",
                title_good_en: "7-day rule, plain note, and alerts",
                desc_good_hi:
                  "कोड 14-दिन का रुख गिनता है और एआई केवल सरल हिंदी में समझाता है — हर अनुमान पर स्पष्ट चेतावनी दर्ज रहती है।",
                desc_good_en:
                  "Code calculates the 7-day trend and volatility; AI only phrases the note with an explicit estimate label.",
              },
              {
                tag_bad_hi: "अंग्रेज़ी और छोटे बटन",
                tag_bad_en: "Field-unfriendly apps",
                stat_bad: lang === "hi" ? "धूप में पढ़ना कठिन" : "Hard in sunlight",
                title_bad_hi: "टाइपिंग और जटिल स्क्रीन",
                title_bad_en: "Hard to use one-handed",
                desc_bad_hi:
                  "खेत या मंडी में तेज़ धूप के बीच छोटे बटन, अंग्रेज़ी शब्द और बिना नेटवर्क के खाली स्क्रीन किसान के काम नहीं आती।",
                desc_bad_en:
                  "Tiny tap targets, English jargon, and online-only charts fail farmers working outdoors on mid-range phones.",
                tag_good_hi: "एक टैप व हिंदी आवाज़",
                tag_good_en: "Voice & WhatsApp slip",
                stat_good: lang === "hi" ? "56px + PNG पर्ची" : "56px + PNG slip",
                title_good_hi: "बोलकर पूछें, फोटो जाँचें और पर्ची भेजें",
                title_good_en: "Hindi voice, photo check, and slip",
                desc_good_hi:
                  "हिंदी या हिंग्लिश में बोलें, अनाज की फोटो से मोटी जाँच करें और एक टैप में तौल पर्ची WhatsApp पर भेजें।",
                desc_good_en:
                  "Speak in Hindi or Hinglish, check sample photos, work offline from cache, and share a PNG slip via WhatsApp.",
              },
            ].map((row, idx) => (
              <div
                key={row.title_bad_en}
                className={`grid grid-cols-1 min-[960px]:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] ${
                  idx < 2 ? "border-b border-rekha" : ""
                }`}
              >
                <div className="bg-khet/30 p-5 min-[960px]:border-r min-[960px]:border-rekha">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[15px] font-bold text-laal">
                      {lang === "hi" ? row.tag_bad_hi : row.tag_bad_en}
                    </span>
                    <span className="num rounded-[4px] border border-laal/30 bg-parchi px-2 py-0.5 text-[15px] text-laal">
                      {row.stat_bad}
                    </span>
                  </div>
                  <h3 className="mt-2 text-[19px] font-bold text-ink">
                    {lang === "hi" ? row.title_bad_hi : row.title_bad_en}
                  </h3>
                  <p className="mt-1.5 text-[16px] leading-relaxed text-mitti">
                    {lang === "hi" ? row.desc_bad_hi : row.desc_bad_en}
                  </p>
                </div>

                <div className="border-t border-rekha bg-parchi p-5 min-[960px]:border-t-0 min-[960px]:border-l-[3px] min-[960px]:border-l-hara min-[960px]:pl-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[15px] font-bold text-hara">
                      {lang === "hi" ? row.tag_good_hi : row.tag_good_en}
                    </span>
                    <span className="num rounded-[4px] bg-soya px-2.5 py-0.5 text-[16px] text-ink">
                      {row.stat_good}
                    </span>
                  </div>
                  <h3 className="mt-2 text-[19px] font-bold text-ink">
                    {lang === "hi" ? row.title_good_hi : row.title_good_en}
                  </h3>
                  <p className="mt-1.5 text-[16px] leading-relaxed text-ink/85">
                    {lang === "hi" ? row.desc_good_hi : row.desc_good_en}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. FEATURES: Asymmetric Mandi Artifact Showcase */}
        <section
          aria-label={lang === "hi" ? "मुख्य सुविधाएँ" : "Features"}
          className="border-t border-rekha pt-8"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              className="font-bold text-ink"
              style={{ fontSize: "var(--title)" }}
            >
              {lang === "hi" ? "मुख्य सुविधाएँ" : "What is inside Mandi Mitra"}
            </h2>
            <span className="text-[15px] text-mitti">
              {lang === "hi"
                ? "हर स्क्रीन धूप में एक हाथ से चलाने के लिए बनी है"
                : "Built for sunlight, one hand, and zero typing"}
            </span>
          </div>

          {/* Row 1: 7-col Deterministic Freight Engine + 5-col Hindi Voice Parser */}
          <div className="mt-5 grid grid-cols-1 gap-5 min-[960px]:grid-cols-12">
            <div className="flex flex-col justify-between rounded-[6px] bg-board p-6 text-chalk min-[960px]:col-span-7">
              <div>
                <div className="flex items-center gap-2.5">
                  <ScaleIcon className="h-6 w-6 text-soya" />
                  <h3 className="text-[21px] font-bold text-chalk">
                    {lang === "hi"
                      ? "भाड़ा घटाकर शुद्ध मंडी रैंकिंग"
                      : "Deterministic net-in-hand ranking"}
                  </h3>
                </div>
                <p className="mt-2 max-w-[52ch] text-[16px] leading-relaxed text-chalk/85">
                  {lang === "hi"
                    ? "आपके गाँव की दूरी, वाहन की क्षमता और आने-जाने के फेरों के हिसाब से पक्का भाड़ा घटता है।"
                    : "Computes exact round-trip freight across vehicle capacities and optional local mandi deductions."}
                </p>

                <div className="mt-4 rounded-[4px] border border-chalk/20 bg-chalk/10 p-4">
                  <div className="flex flex-wrap gap-2 text-[15px]">
                    <span className="rounded-full border border-chalk/40 px-3 py-1 font-semibold text-chalk">
                      {lang === "hi" ? "ट्रॉली 30 क्विंटल" : "Trolley 30 qtl"}
                    </span>
                    <span className="rounded-full border border-chalk/40 px-3 py-1 font-semibold text-chalk">
                      {lang === "hi" ? "पिकअप 15 क्विंटल" : "Pickup 15 qtl"}
                    </span>
                    <span className="rounded-full border border-chalk/40 px-3 py-1 font-semibold text-chalk">
                      {lang === "hi" ? "ट्रक 100 क्विंटल" : "Truck 100 qtl"}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-chalk/20 pt-3 text-[15px]">
                    <span className="text-chalk/85">
                      {lang === "hi"
                        ? "40 क्विंटल (2 फेरे) उज्जैन:"
                        : "40 qtl (2 trips) Ujjain:"}
                    </span>
                    <span className="num rounded-[4px] bg-soya px-2.5 py-0.5 text-[18px] text-ink">
                      ₹4,870 − ₹67 = ₹4,803
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <Link
                  href={`/sell?crop=${selectedCrop}&qty=40`}
                  className="inline-flex min-h-[56px] items-center justify-center rounded-[14px] bg-chalk px-5 text-[17px] font-bold text-board transition-transform duration-75 active:scale-[0.98]"
                >
                  {lang === "hi"
                    ? "भाड़ा व मंडी तुलना खोलें"
                    : "Open freight & mandi rank"}
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-[2px] border border-rekha border-t-[4px] border-t-soya bg-parchi p-6 min-[960px]:col-span-5">
              <div>
                <div className="flex items-center gap-2.5">
                  <VoiceFeatureIcon />
                  <h3 className="text-[21px] font-bold text-ink">
                    {lang === "hi"
                      ? "हिंदी व हिंग्लिश में बोलकर पूछें"
                      : "Hindi & Hinglish voice query"}
                  </h3>
                </div>
                <p className="mt-2 text-[16px] leading-relaxed text-mitti">
                  {lang === "hi"
                    ? "संख्या शब्द (डेढ़ सौ, दो सौ, चालीस) और टन/किलो अपने आप क्विंटल में बदलते हैं।"
                    : "Converts spoken Hindi numbers and units straight into the same deterministic ranking path."}
                </p>

                <div className="mt-4 space-y-2.5 rounded-[4px] border border-rekha bg-khet/60 p-3.5">
                  <p className="font-serif text-[17px] text-ink">
                    “डेढ़ सौ क्विंटल सोयाबीन कहाँ बेचूँ”
                  </p>
                  <div className="flex flex-wrap gap-2 text-[15px] font-semibold">
                    <span className="rounded-[4px] bg-parchi px-2.5 py-1 text-ink">
                      {lang === "hi" ? "फसल: सोयाबीन" : "Crop: Soybean"}
                    </span>
                    <span className="num rounded-[4px] bg-soya px-2.5 py-1 text-[15px] text-ink">
                      {lang === "hi" ? "150 क्विंटल" : "150 qtl"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <Link
                  href="/sell"
                  className="inline-flex min-h-[56px] w-full items-center justify-center rounded-[14px] border-[1.5px] border-ink px-5 text-[17px] font-bold text-ink transition-transform duration-75 hover:bg-khet active:scale-[0.98]"
                >
                  {lang === "hi"
                    ? "बोलकर पूछें आज़माएं"
                    : "Try voice search"}
                </Link>
              </div>
            </div>
          </div>

          {/* Row 2: 3 Artifact Modules (Slip PNG, 14-day SVG Trend + Advice, Photo Grade Bars) */}
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="slip-perforated relative flex flex-col justify-between rounded-t-[2px] border border-rekha bg-parchi px-5 pt-5 pb-8">
              <div>
                <div className="flex items-center gap-2.5">
                  <SlipIcon />
                  <h3 className="text-[19px] font-bold text-ink">
                    {lang === "hi"
                      ? "WhatsApp अनुमान पर्ची"
                      : "Shareable WhatsApp slip"}
                  </h3>
                </div>
                <p className="mt-2 text-[15px] text-mitti">
                  {lang === "hi"
                    ? "तौल पर्ची जैसा PNG चित्र और साफ़ हिसाब जो एक टैप में साझा हो।"
                    : "Renders the estimate slip as a crisp PNG image for WhatsApp."}
                </p>

                <div className="mt-4 border-t border-b border-rekha py-3 text-[15px]">
                  <div className="flex items-baseline gap-2">
                    <span className="shrink-0 font-semibold text-ink">
                      {lang === "hi" ? "40 क्विंटल उज्जैन" : "40 qtl Ujjain"}
                    </span>
                    <span
                      aria-hidden="true"
                      className="flex-1 border-b-2 border-dotted border-rekha"
                    />
                    <span className="num shrink-0 text-[20px] text-ink">
                      ₹1,92,128
                    </span>
                  </div>
                  <p className="mt-1 text-[14px] text-mitti">
                    {t("slip.disclaimer", lang)}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <Link
                  href="/sell"
                  className="inline-flex min-h-[56px] w-full items-center justify-center rounded-[14px] bg-board px-4 text-[16px] font-bold text-chalk transition-transform duration-75 active:scale-[0.98]"
                >
                  {lang === "hi" ? "अनुमान पर्ची खोलें" : "Open estimate slip"}
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-[2px] border border-rekha bg-parchi p-5">
              <div>
                <div className="flex items-center gap-2.5">
                  <TrendIcon />
                  <h3 className="text-[19px] font-bold text-ink">
                    {lang === "hi"
                      ? "14-दिन भाव, सलाह और अलर्ट"
                      : "14-day trend & alerts"}
                  </h3>
                </div>
                <p className="mt-2 text-[15px] text-mitti">
                  {lang === "hi"
                    ? "रोकें या बेचें की सरल सलाह और मनचाहे भाव पर अलर्ट।"
                    : "Plain hold/sell note plus target price alert setter."}
                </p>

                <div className="mt-4 rounded-[4px] border border-rekha bg-khet/45 p-3">
                  <svg
                    viewBox="0 0 220 56"
                    className="h-14 w-full"
                    aria-hidden="true"
                  >
                    <path
                      d="M 8 44 L 42 40 L 76 37 L 110 30 L 144 26 L 178 18 L 210 12"
                      fill="none"
                      stroke="#1B2B23"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <circle
                      cx="210"
                      cy="12"
                      r="5"
                      fill="#F2B705"
                      stroke="#1B2B23"
                      strokeWidth="2"
                    />
                  </svg>
                  <p className="mt-1 border-l-[3px] border-l-hara pl-2 font-serif text-[15px] text-ink">
                    {lang === "hi"
                      ? "सात दिन में भाव बढ़ा है, पर यह अनुमान है।"
                      : "Up over 7 days — this is an estimate."}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <Link
                  href="/prices"
                  className="inline-flex min-h-[56px] w-full items-center justify-center rounded-[14px] border-[1.5px] border-ink px-4 text-[16px] font-bold text-ink transition-transform duration-75 hover:bg-khet active:scale-[0.98]"
                >
                  {lang === "hi" ? "भाव और अलर्ट खोलें" : "Open prices & alerts"}
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-[2px] border border-rekha bg-parchi p-5 sm:col-span-2 lg:col-span-1">
              <div>
                <div className="flex items-center gap-2.5">
                  <CameraIcon />
                  <h3 className="text-[19px] font-bold text-ink">
                    {lang === "hi"
                      ? "फोटो से माल की जाँच"
                      : "Photo sample check"}
                  </h3>
                </div>
                <p className="mt-2 text-[15px] text-mitti">
                  {lang === "hi"
                    ? "नमी, टूटे दाने और कचरे के तीन साफ़ संकेत, बिना किसी भ्रामक अंक के।"
                    : "Moisture, broken grain, and foreign matter hints with retake check."}
                </p>

                <div className="mt-4 space-y-2.5 rounded-[4px] border border-rekha bg-khet/45 p-3 text-[15px]">
                  <div>
                    <div className="flex justify-between font-semibold text-ink">
                      <span>{lang === "hi" ? "नमी" : "Moisture"}</span>
                      <span>{lang === "hi" ? "ठीक" : "Normal"}</span>
                    </div>
                    <div className="mt-1 grid grid-cols-3 gap-1" aria-hidden="true">
                      <span className="h-2 rounded-[2px] bg-soya" />
                      <span className="h-2 rounded-[2px] bg-soya" />
                      <span className="h-2 rounded-[2px] bg-rekha" />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between font-semibold text-ink">
                      <span>{lang === "hi" ? "टूटे दाने व कचरा" : "Broken & foreign"}</span>
                      <span>{lang === "hi" ? "कम" : "Low"}</span>
                    </div>
                    <div className="mt-1 grid grid-cols-3 gap-1" aria-hidden="true">
                      <span className="h-2 rounded-[2px] bg-hara" />
                      <span className="h-2 rounded-[2px] bg-rekha" />
                      <span className="h-2 rounded-[2px] bg-rekha" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <Link
                  href="/check"
                  className="inline-flex min-h-[56px] w-full items-center justify-center rounded-[14px] border-[1.5px] border-ink px-4 text-[16px] font-bold text-ink transition-transform duration-75 hover:bg-khet active:scale-[0.98]"
                >
                  {lang === "hi" ? "फोटो जाँच खोलें" : "Open produce check"}
                </Link>
              </div>
            </div>
          </div>

          {/* Row 3: Offline & Field-Ready Strip */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-[2px] border border-rekha bg-parchi px-5 py-4">
            <div className="flex items-start gap-3">
              <ShieldIcon />
              <div>
                <h3 className="text-[18px] font-bold text-ink">
                  {lang === "hi"
                    ? "ऑफ़लाइन सहारा, 56px बड़े बटन और मंडी कटौती सेटिंग्स"
                    : "Offline cache, 56px sunlight controls, and deduction toggles"}
                </h3>
                <p className="mt-0.5 text-[15px] text-mitti">
                  {lang === "hi"
                    ? "नेटवर्क न होने पर भी आख़िरी भाव दिखते हैं; हमाली, तुलाई और आढ़त ज़रूरत के अनुसार चालू-बंद करें।"
                    : "Keeps your last ranked prices offline and lets you toggle hamali, tulai, and commission per mandi."}
                </p>
              </div>
            </div>
            <Link
              href="/sell"
              className="inline-flex min-h-[56px] shrink-0 items-center justify-center rounded-[14px] border-[1.5px] border-ink px-5 text-[16px] font-bold text-ink transition-transform duration-75 hover:bg-khet active:scale-[0.98]"
            >
              {lang === "hi" ? "गाँव व वाहन चुनें" : "Village & vehicle setup"}
            </Link>
          </div>
        </section>

        {/* 4. LIVE MALWA SNAPSHOT LEDGER */}
        <section
          aria-label={
            lang === "hi" ? "तीनों फसलों का आज का सार" : "Live Malwa snapshot"
          }
          className="border-t border-rekha pt-7"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              className="font-bold text-ink"
              style={{ fontSize: "var(--title)" }}
            >
              {lang === "hi"
                ? "आज तीनों फसलों की सबसे बेहतर मंडी (40 क्विंटल)"
                : "Best mandi per crop today (40 quintal)"}
            </h2>
            <span className="flex items-center gap-2 text-[15px] text-mitti">
              {activeSnap.is_demo && (
                <span className="rounded-[4px] border border-rekha bg-parchi px-2 py-0.5 font-medium text-ink">
                  {t("demo.tag", lang)}
                </span>
              )}
              <span>{formatIstTimestamp(activeSnap.as_of, lang)}</span>
            </span>
          </div>

          <div className="mt-3 border-t border-rekha">
            {crops.map((c) => {
              const snap = snapshots[c.id];
              const top = snap.best;
              if (!top) return null;
              const cropName = lang === "hi" ? c.name_hi : c.name_en;
              const mandiName =
                lang === "hi" ? top.mandi.name_hi : top.mandi.name_en;
              const isFocused = c.id === selectedCrop;

              return (
                <Link
                  key={c.id}
                  href={`/sell?crop=${c.id}&qty=40`}
                  className={`block min-h-[76px] border-b border-rekha px-3 py-3 transition-colors ${
                    isFocused
                      ? "border-l-[3px] border-l-ink bg-parchi/60"
                      : "border-l-[3px] border-l-transparent hover:bg-parchi/35"
                  }`}
                >
                  <div className="flex items-baseline gap-2">
                    <span className="shrink-0 text-[20px] font-bold text-ink">
                      {cropName}
                    </span>
                    <span className="shrink-0 text-[16px] text-mitti">
                      {mandiName}
                    </span>
                    <span
                      aria-hidden="true"
                      className="mx-1 min-w-[16px] flex-1 border-b-2 border-dotted border-rekha"
                    />
                    <span
                      className={`num shrink-0 rounded-[4px] px-2 py-0.5 text-ink ${
                        isFocused ? "bg-soya" : ""
                      }`}
                      style={{ fontSize: "var(--num-l)" }}
                    >
                      {formatRupees(top.net_per_qtl)}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2 text-[15px]">
                    <span className="text-mitti">
                      {t("sell.line", lang, {
                        bhav: formatRupees(top.price),
                        freight: formatRupees(top.freight_per_qtl),
                      })}
                    </span>
                    {snap.gain_vs_nearest > 0 && snap.nearest && (
                      <span className="font-bold text-hara">
                        {t("slip.gain", lang, {
                          mandi:
                            lang === "hi"
                              ? snap.nearest.mandi.name_hi
                              : snap.nearest.mandi.name_en,
                          n: formatRupees(snap.gain_vs_nearest),
                        })}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 5. HONESTY, DATA & SCOPE FOOTER */}
        <section
          aria-label={lang === "hi" ? "भरोसा और नियम" : "Trust and scope"}
          className="rounded-[6px] border border-rekha bg-parchi p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[20px] font-bold text-ink">
                {lang === "hi"
                  ? "पारदर्शिता और ईमानदार सीमाएँ"
                  : "Built for honest clarity"}
              </h2>
              <p className="mt-1 text-[16px] text-mitti">
                {lang === "hi"
                  ? "हर अनुमान के साथ समय और डेमो टैग दर्ज है। यहाँ खरीद-बिक्री, भुगतान या पक्की भविष्यवाणी नहीं की जाती — अंतिम भाव मंडी तौल पर तय होता है।"
                  : "Every projection displays its timestamp and demo tag. Mandi Mitra does not process payments or promise future prices — final rates are set at weighing."}
              </p>
            </div>
            <Link
              href="/sell"
              className="flex min-h-[56px] shrink-0 items-center justify-center rounded-[14px] bg-board px-6 text-[17px] font-bold text-chalk transition-transform duration-75 active:scale-[0.98]"
            >
              {lang === "hi" ? "बेचें स्क्रीन खोलें" : "Open Sell calculator"}
            </Link>
          </div>
        </section>
      </main>

      <TabBar active="home" lang={lang} variant="mobile" />
    </div>
  );
}
