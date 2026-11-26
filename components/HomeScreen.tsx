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

function ScaleIcon() {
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

  const features = [
    {
      href: `/sell?crop=${selectedCrop}&qty=40`,
      icon: <ScaleIcon />,
      title_hi: "भाड़ा घटाकर मंडी रैंकिंग",
      title_en: "Net-in-hand mandi ranking",
      body_hi:
        "गाँव से दूरी और वाहन (ट्रॉली, पिकअप, ट्रक) के फेरों का भाड़ा घटाकर सही शुद्ध भाव।",
      body_en:
        "Subtracts round-trip transport and multi-trip vehicle costs from every mandi's modal price.",
      action_hi: "अभी तुलना करें",
      action_en: "Compare mandis",
    },
    {
      href: "/sell",
      icon: <VoiceFeatureIcon />,
      title_hi: "बोलकर पूछें (हिंदी व हिंग्लिश)",
      title_en: "Voice-first in Hindi and Hinglish",
      body_hi:
        '"चालीस क्विंटल सोयाबीन कहाँ बेचूँ" या "डेढ़ सौ क्विंटल गेहूँ" बोलें, संख्या अपने आप समझ आती है।',
      body_en:
        'Say "40 quintal soybean kahan bechun" — number words and quintal units resolve automatically.',
      action_hi: "आवाज़ व कैलकुलेटर",
      action_en: "Open voice & sell",
    },
    {
      href: "/sell",
      icon: <SlipIcon />,
      title_hi: "WhatsApp अनुमान पर्ची",
      title_en: "Shareable WhatsApp estimate slip",
      body_hi:
        "तौल पर्ची जैसा साफ़ हिसाब और PNG चित्र, जिसे परिवार या व्यापारी को एक टैप में भेजा जा सके।",
      body_en:
        "Weighbridge-style breakdown rendered as a crisp PNG slip ready to share on WhatsApp.",
      action_hi: "पर्ची देखें",
      action_en: "View estimate slip",
    },
    {
      href: "/prices",
      icon: <TrendIcon />,
      title_hi: "14-दिन का रुख, सलाह और अलर्ट",
      title_en: "14-day trend, note, and price alerts",
      body_hi:
        "पिछले 14 दिनों के भाव, सरल सलाह नोट और मनचाहा भाव आने पर सूचना पाने के लिए अलर्ट।",
      body_en:
        "14-day price line, plain-language hold/sell note, and target-price alert setter.",
      action_hi: "भाव और अलर्ट खोलें",
      action_en: "Open prices & alerts",
    },
    {
      href: "/check",
      icon: <CameraIcon />,
      title_hi: "फोटो से माल की मोटी जाँच",
      title_en: "Photo-based sample grade check",
      body_hi:
        "अनाज की फोटो से नमी, टूटे दाने और कचरे का अंदाज़ा, साथ ही धुंधली फोटो पर दोबारा लेने की सलाह।",
      body_en:
        "Advisory grade with moisture, broken grain, and foreign matter indicators plus retake guidance.",
      action_hi: "माल जाँच खोलें",
      action_en: "Check produce photo",
    },
    {
      href: "/sell",
      icon: <ShieldIcon />,
      title_hi: "ईमानदार अनुमान और ऑफ़लाइन सहारा",
      title_en: "Honest estimates and offline cache",
      body_hi:
        "धूप में 56px बड़े बटन, नेटवर्क न होने पर आख़िरी सहेजे गए भाव, और हर अनुमान पर स्पष्ट चेतावनी।",
      body_en:
        "Sunlight-safe 56px tap targets, cached offline prices, and explicit estimate labels.",
      action_hi: "सेटअप देखें",
      action_en: "Open settings",
    },
  ];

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

        {/* 2. WHAT THIS PROJECT SOLVES: Problem vs Solution */}
        <section
          aria-label={
            lang === "hi"
              ? "यह प्रोजेक्ट क्या समस्या हल करता है"
              : "What Mandi Mitra solves"
          }
          className="border-t border-rekha pt-7"
        >
          <h2
            className="font-bold text-ink"
            style={{ fontSize: "var(--title)" }}
          >
            {lang === "hi"
              ? "मालवा के किसान के लिए यह क्या समस्या हल करता है?"
              : "What problem does Mandi Mitra solve?"}
          </h2>
          <p className="mt-1.5 max-w-[65ch] text-[17px] text-mitti">
            {lang === "hi"
              ? "पास की मंडी चुनें या 60 कि.मी. दूर जाएं — सही फैसला भाव से नहीं, भाड़े के बाद बचे रुपयों से होता है।"
              : "Choosing between the nearest mandi and a 60 km drive should be decided by net rupees in hand, not phone calls or rumours."}
          </p>

          <div className="mt-5 grid grid-cols-1 gap-6 min-[960px]:grid-cols-2 min-[960px]:gap-10">
            <div className="border-l-[3px] border-l-laal pl-4">
              <h3 className="text-[20px] font-bold text-ink">
                {lang === "hi" ? "आज की परेशानी" : "Without Mandi Mitra"}
              </h3>
              <ul className="mt-3 space-y-3 text-[16px] text-ink">
                <li className="border-b border-rekha pb-2.5">
                  <span className="font-bold">
                    {lang === "hi"
                      ? "ऊँचा भाव भ्रमित करता है: "
                      : "Headline prices mislead: "}
                  </span>
                  <span className="text-mitti">
                    {lang === "hi"
                      ? "दूर की मंडी में ₹140 ज़्यादा दिखता है, पर ट्रॉली के आने-जाने और कई फेरों का भाड़ा मुनाफा खत्म कर देता है।"
                      : "A farther mandi can quote ₹140 more per quintal, yet two round-trips wipe out the extra gain."}
                  </span>
                </li>
                <li className="border-b border-rekha pb-2.5">
                  <span className="font-bold">
                    {lang === "hi"
                      ? "अंदाज़े पर समय का फैसला: "
                      : "Guesswork on timing: "}
                  </span>
                  <span className="text-mitti">
                    {lang === "hi"
                      ? "आज बेचें या 2-3 दिन रुकें, और मनचाहा भाव कब आया — यह लगातार फोन करके पूछना पड़ता है।"
                      : "Deciding whether to sell today or wait a few days relies on word of mouth instead of recent price trends."}
                  </span>
                </li>
                <li className="pb-1">
                  <span className="font-bold">
                    {lang === "hi"
                      ? "टाइपिंग और जटिल ऐप्स: "
                      : "Hard to use in the field: "}
                  </span>
                  <span className="text-mitti">
                    {lang === "hi"
                      ? "धूप में एक हाथ से छोटे बटन, अंग्रेज़ी शब्द और बिना स्पष्ट चेतावनी वाले चार्ट भरोसेमंद नहीं लगते।"
                      : "Small controls, English jargon, and complex dashboards do not work one-handed in harsh sunlight."}
                  </span>
                </li>
              </ul>
            </div>

            <div className="border-l-[3px] border-l-hara pl-4">
              <h3 className="text-[20px] font-bold text-ink">
                {lang === "hi" ? "मंडी मित्र का समाधान" : "With Mandi Mitra"}
              </h3>
              <ul className="mt-3 space-y-3 text-[16px] text-ink">
                <li className="border-b border-rekha pb-2.5">
                  <span className="font-bold">
                    {lang === "hi"
                      ? "हाथ में आने वाला शुद्ध रुपया पहले: "
                      : "Net rupees ranked first: "}
                  </span>
                  <span className="text-mitti">
                    {lang === "hi"
                      ? "फसल, मात्रा और वाहन के हिसाब से पक्का गणित हर मंडी को शुद्ध कमाई के क्रम में लगाता है।"
                      : "Deterministic math computes trips, round-trip freight, and deductions so the best mandi sits at the top."}
                  </span>
                </li>
                <li className="border-b border-rekha pb-2.5">
                  <span className="font-bold">
                    {lang === "hi"
                      ? "कोड गिनता है, एआई सिर्फ़ बात समझता है: "
                      : "Code computes, AI only translates: "}
                  </span>
                  <span className="text-mitti">
                    {lang === "hi"
                      ? "एआई केवल हिंदी आवाज़, फोटो के संकेत और सलाह के शब्द बनाता है — कीमत या जोड़-घटाना कभी नहीं बदलता।"
                      : "AI parses voice and grades grain photos into structured schemas; all rupee figures stay strictly deterministic."}
                  </span>
                </li>
                <li className="pb-1">
                  <span className="font-bold">
                    {lang === "hi"
                      ? "पर्ची और हिंदी आवाज़: "
                      : "Hindi voice and weighbridge slip: "}
                  </span>
                  <span className="text-mitti">
                    {lang === "hi"
                      ? "10 सेकंड में बोलकर जवाब पाएं और WhatsApp पर तौल पर्ची जैसा स्पष्ट अनुमान साझा करें।"
                      : "Speak in Hindi or Hinglish for instant answers and send a clear PNG estimate slip via WhatsApp."}
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* 3. FEATURES: All Core Capabilities */}
        <section
          aria-label={lang === "hi" ? "मुख्य सुविधाएँ" : "Features"}
          className="border-t border-rekha pt-7"
        >
          <h2
            className="font-bold text-ink"
            style={{ fontSize: "var(--title)" }}
          >
            {lang === "hi" ? "मुख्य सुविधाएँ" : "Key features"}
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feat) => (
              <Link
                key={feat.title_en}
                href={feat.href}
                className="group flex min-h-[56px] flex-col justify-between border-b border-rekha py-4 transition-colors hover:bg-parchi/50"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    {feat.icon}
                    <h3 className="text-[19px] font-bold text-ink">
                      {lang === "hi" ? feat.title_hi : feat.title_en}
                    </h3>
                  </div>
                  <p className="mt-2 text-[16px] leading-relaxed text-mitti">
                    {lang === "hi" ? feat.body_hi : feat.body_en}
                  </p>
                </div>
                <span className="mt-3 text-[15px] font-bold text-board underline decoration-rekha underline-offset-4 group-hover:decoration-board">
                  {lang === "hi" ? feat.action_hi : feat.action_en}
                </span>
              </Link>
            ))}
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
