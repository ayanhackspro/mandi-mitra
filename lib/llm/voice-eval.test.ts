import { describe, expect, it } from "vitest";
import type { CropId, Lang, VoiceIntentType } from "../schemas";
import { parseVoiceTranscriptFallback } from "./voice-intent";

interface EvalCase {
  utterance: string;
  intent: VoiceIntentType;
  crop?: CropId | null;
  qty_qtl?: number | null;
  mandi?: string | null;
  target_rs?: number | null;
  lang?: Lang | null;
}

const EVAL_SET: readonly EvalCase[] = [
  // Hindi sell_query (1-12)
  { utterance: "चालीस क्विंटल सोयाबीन कहाँ बेचूँ", intent: "sell_query", crop: "soy", qty_qtl: 40 },
  { utterance: "पचास क्विंटल गेहूँ बेचने का सबसे अच्छा भाव", intent: "sell_query", crop: "wheat", qty_qtl: 50 },
  { utterance: "तीस क्विंटल मक्का कहां बेचना ठीक रहेगा", intent: "sell_query", crop: "maize", qty_qtl: 30 },
  { utterance: "दो सौ क्विंटल सोयाबीन कहाँ बेचें", intent: "sell_query", crop: "soy", qty_qtl: 200 },
  { utterance: "डेढ़ सौ क्विंटल गेहूं ले जाना है", intent: "sell_query", crop: "wheat", qty_qtl: 150 },
  { utterance: "अरे भाई पच्चीस क्विंटल मक्का बेचने जाना है", intent: "sell_query", crop: "maize", qty_qtl: 25 },
  { utterance: "६० क्विंटल सोयाबीन का बताओ कहाँ बेचूँ", intent: "sell_query", crop: "soy", qty_qtl: 60 },
  { utterance: "दस क्विंटल गेहूं बेचें", intent: "sell_query", crop: "wheat", qty_qtl: 10 },
  { utterance: "सवा सौ क्विंटल सोयाबीन", intent: "sell_query", crop: "soy", qty_qtl: 125 },
  { utterance: "ढाई सौ क्विंटल गेहूं", intent: "sell_query", crop: "wheat", qty_qtl: 250 },
  { utterance: "2 टन सोयाबीन कहाँ बेचूँ", intent: "sell_query", crop: "soy", qty_qtl: 20 },
  { utterance: "500 किलो मक्का बेचना है", intent: "sell_query", crop: "maize", qty_qtl: 5 },

  // Hinglish & English sell_query (13-22)
  { utterance: "40 quintal soybean kahan bechun", intent: "sell_query", crop: "soy", qty_qtl: 40 },
  { utterance: "bhaiya 35 quintal wheat kahan bechna hai", intent: "sell_query", crop: "wheat", qty_qtl: 35 },
  { utterance: "80 quintal makka sell", intent: "sell_query", crop: "maize", qty_qtl: 80 },
  { utterance: "where should I sell 45 quintal soy", intent: "sell_query", crop: "soy", qty_qtl: 45 },
  { utterance: "20 quintal gehu kahan bechu", intent: "sell_query", crop: "wheat", qty_qtl: 20 },
  { utterance: "sell 100 quintal maize today", intent: "sell_query", crop: "maize", qty_qtl: 100 },
  { utterance: "3 ton soyabean kahan bechun", intent: "sell_query", crop: "soy", qty_qtl: 30 },
  { utterance: "1500 kg wheat sell", intent: "sell_query", crop: "wheat", qty_qtl: 15 },
  { utterance: "सोयाबीन कहाँ बेचूँ", intent: "sell_query", crop: "soy", qty_qtl: null },
  { utterance: "55 quintal kahan bechun", intent: "sell_query", crop: null, qty_qtl: 55 },

  // price_query (23-30)
  { utterance: "उज्जैन में सोयाबीन का भाव क्या है", intent: "price_query", crop: "soy", mandi: "ujjain" },
  { utterance: "गेहूं का भाव बताओ उज्जैन", intent: "price_query", crop: "wheat", mandi: "ujjain" },
  { utterance: "इंदौर मंडी में मक्का का रेट", intent: "price_query", crop: "maize", mandi: "indore" },
  { utterance: "देवास में सोयाबीन का क्या भाव है", intent: "price_query", crop: "soy", mandi: "dewas" },
  { utterance: "मंदसौर मंडी गेहूँ भाव", intent: "price_query", crop: "wheat", mandi: "mandsaur" },
  { utterance: "सांवेर मंडी मक्का का भाव बताओ", intent: "price_query", crop: "maize", mandi: "sanwer" },
  { utterance: "soybean price in indore today", intent: "price_query", crop: "soy", mandi: "indore" },
  { utterance: "aaj gehu ka bhav kya hai", intent: "price_query", crop: "wheat", mandi: null },

  // set_alert (31-35)
  { utterance: "मक्का 2700 पर बताना", intent: "set_alert", crop: "maize", target_rs: 2700 },
  { utterance: "जब सोयाबीन का भाव 5000 हो जाए तो बताना", intent: "set_alert", crop: "soy", target_rs: 5000 },
  { utterance: "उज्जैन में गेहूं 2800 पर अलर्ट लगाओ", intent: "set_alert", crop: "wheat", mandi: "ujjain", target_rs: 2800 },
  { utterance: "notify me at 5200 for soybean in dewas", intent: "set_alert", crop: "soy", mandi: "dewas", target_rs: 5200 },
  { utterance: "makka 2900 ho jaye tab bata dena", intent: "set_alert", crop: "maize", target_rs: 2900 },

  // change_language & unknown (36-40)
  { utterance: "English mein language karo", intent: "change_language", lang: "en" },
  { utterance: "हिंदी में भाषा बदलो", intent: "change_language", lang: "hi" },
  { utterance: "switch to English language", intent: "change_language", lang: "en" },
  { utterance: "आज मौसम कैसा रहेगा", intent: "unknown" },
  { utterance: "हैलो मंडी मित्र नमस्ते", intent: "unknown" },
];

describe("40-utterance voice eval (09_test_and_eval.md)", () => {
  it("achieves at least 90% intent accuracy and 90% slot accuracy across 40 utterances", () => {
    expect(EVAL_SET).toHaveLength(40);

    let intentPass = 0;
    let slotChecks = 0;
    let slotPass = 0;

    for (const c of EVAL_SET) {
      const res = parseVoiceTranscriptFallback(c.utterance);
      if (res.intent === c.intent) {
        intentPass += 1;
      }

      if (c.crop !== undefined) {
        slotChecks += 1;
        if (res.crop === c.crop) slotPass += 1;
      }
      if (c.qty_qtl !== undefined) {
        slotChecks += 1;
        if (res.qty_qtl === c.qty_qtl) slotPass += 1;
      }
      if (c.mandi !== undefined) {
        slotChecks += 1;
        if (res.mandi === c.mandi) slotPass += 1;
      }
      if (c.target_rs !== undefined) {
        slotChecks += 1;
        if (res.target_rs === c.target_rs) slotPass += 1;
      }
      if (c.lang !== undefined) {
        slotChecks += 1;
        if (res.lang === c.lang) slotPass += 1;
      }
    }

    const intentAcc = intentPass / EVAL_SET.length;
    const slotAcc = slotPass / slotChecks;

    expect(intentAcc).toBeGreaterThanOrEqual(0.9);
    expect(slotAcc).toBeGreaterThanOrEqual(0.9);
  });
});
