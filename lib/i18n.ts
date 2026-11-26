import type { Lang } from "./schemas";

export const COPY = {
  "app.name": { hi: "मंडी मित्र", en: "Mandi Mitra" },
  "sell.title": { hi: "आज कहाँ बेचें?", en: "Where should I sell today?" },
  "sell.qty": { hi: "क्विंटल", en: "quintal" },
  "sell.best": { hi: "सबसे ज़्यादा मिलेगा", en: "You get the most here" },
  "sell.line": {
    hi: "भाव {bhav} − भाड़ा {freight}",
    en: "Price {bhav} − freight {freight}",
  },
  "sell.diff": { hi: "{n} कम", en: "{n} less" },
  "sell.note.cost": {
    hi: "भाड़ा जोड़कर, हाथ में आने वाला भाव",
    en: "Net price after freight",
  },
  "slip.title": { hi: "बिक्री अनुमान पर्ची", en: "Sale estimate slip" },
  "slip.total": { hi: "कुल अनुमान", en: "Estimated total" },
  "slip.gain": {
    hi: "{mandi} में बेचने से {n} ज़्यादा",
    en: "{n} more than selling at {mandi}",
  },
  "slip.disclaimer": {
    hi: "यह अनुमान है। असली भाव तौल पर तय होगा।",
    en: "This is an estimate. The final price is set at weighing.",
  },
  "slip.share": { hi: "WhatsApp पर भेजें", en: "Send on WhatsApp" },
  "slip.shared": { hi: "पर्ची भेजी गई", en: "Slip sent" },
  "advice.up": {
    hi: "भाव सात दिन में {n} बढ़ा है। दो-तीन दिन रुकने पर थोड़ा और मिल सकता है, पर यह अनुमान है।",
    en: "Price rose {n} in seven days. Waiting two or three days may bring a little more, but this is an estimate.",
  },
  "advice.flat": {
    hi: "भाव लगभग स्थिर है। आज बेचने में नुकसान नहीं दिखता।",
    en: "Price is steady. Selling today looks fine.",
  },
  "advice.down": {
    hi: "भाव गिर रहा है। जल्दी बेचना ठीक रहेगा, पर यह अनुमान है।",
    en: "Price is falling. Selling soon looks better, but this is an estimate.",
  },
  "price.title": { hi: "भाव", en: "Prices" },
  "price.alert": { hi: "इस भाव पर बताएं", en: "Tell me at this price" },
  "price.alert.set": { hi: "अलर्ट लगाएं", en: "Set alert" },
  "price.alert.done": { hi: "अलर्ट लग गया", en: "Alert set" },
  "check.title": { hi: "माल जाँच", en: "Check my produce" },
  "check.cta": { hi: "फोटो खींचें", en: "Take a photo" },
  "check.caveat": {
    hi: "फोटो से अंदाज़ा है, लैब जाँच नहीं।",
    en: "This is a photo-based estimate, not a lab test.",
  },
  "voice.cta": { hi: "बोलकर पूछें", en: "Ask by voice" },
  "voice.pill": { hi: "बोलें", en: "Speak" },
  "voice.listening": { hi: "सुन रहा हूँ", en: "Listening" },
  "demo.tag": { hi: "डेमो आँकड़े", en: "Demo data" },
  "err.offline": {
    hi: "इंटरनेट नहीं है। आख़िरी भाव (सुबह 9:40) दिखा रहा हूँ।",
    en: "No internet. Showing last prices (9:40 am).",
  },
  "err.stale": {
    hi: "आज के भाव अभी नहीं आए। मंडी से पूछकर तय करें।",
    en: "Today's prices are not in yet. Confirm with the mandi.",
  },
  "err.voice": {
    hi: "आवाज़ समझ नहीं आई। फिर बोलें या फसल चुनें।",
    en: "I did not catch that. Speak again or pick a crop.",
  },
  "err.photo": {
    hi: "फोटो साफ़ नहीं है। दिन की रोशनी में माल पर कैमरा रखकर दोबारा लें।",
    en: "The photo is unclear. Retake it in daylight, close to the produce.",
  },
  "empty.alert": {
    hi: "अभी कोई अलर्ट नहीं। ऊपर भाव चुनकर लगाएं।",
    en: "No alerts yet. Choose a price above to set one.",
  },
  "tab.sell": { hi: "बेचें", en: "Sell" },
  "tab.prices": { hi: "भाव", en: "Prices" },
  "tab.check": { hi: "माल जाँच", en: "Check" },
} as const;

export type CopyKey = keyof typeof COPY;

export function t(
  key: CopyKey,
  lang: Lang,
  vars?: Record<string, string | number>,
): string {
  let text: string = COPY[key][lang];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replaceAll(`{${k}}`, String(v));
    }
  }
  return text;
}

const indianNumberFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

export function formatRupees(amount: number): string {
  const rounded = Math.round(amount);
  const absFormatted = indianNumberFormatter.format(Math.abs(rounded));
  return rounded < 0 ? `−₹${absFormatted}` : `₹${absFormatted}`;
}

export function formatIstTimestamp(isoString: string, lang: Lang): string {
  const date = new Date(isoString);
  if (!Number.isFinite(date.getTime())) return isoString;

  const formatted = new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);

  return `${formatted} IST`;
}
