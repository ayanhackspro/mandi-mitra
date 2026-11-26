import { describe, expect, it } from "vitest";
import { parseVoiceTranscriptFallback } from "./voice-intent";

describe("voice intent parser", () => {
  it("parses Hindi sell_query with Devanagari number words", () => {
    const res = parseVoiceTranscriptFallback("चालीस क्विंटल सोयाबीन कहाँ बेचूँ");
    expect(res.intent).toBe("sell_query");
    expect(res.crop).toBe("soy");
    expect(res.qty_qtl).toBe(40);
    expect(res.missing).toEqual([]);
    expect(res.confidence).toBeGreaterThanOrEqual(0.6);
  });

  it("parses Hinglish sell_query", () => {
    const res = parseVoiceTranscriptFallback("40 quintal soybean kahan bechun");
    expect(res.intent).toBe("sell_query");
    expect(res.crop).toBe("soy");
    expect(res.qty_qtl).toBe(40);
  });

  it("normalises compound Hindi number words (डेढ़ सौ, दो सौ) and ton/kg units", () => {
    expect(parseVoiceTranscriptFallback("डेढ़ सौ क्विंटल गेहूँ").qty_qtl).toBe(150);
    expect(parseVoiceTranscriptFallback("दो सौ क्विंटल मक्का").qty_qtl).toBe(200);
    expect(parseVoiceTranscriptFallback("2 ton soybean sell").qty_qtl).toBe(20);
    expect(parseVoiceTranscriptFallback("500 kg wheat").qty_qtl).toBe(5);
  });

  it("parses price_query with optional mandi", () => {
    const res = parseVoiceTranscriptFallback("गेहूं का भाव बताओ उज्जैन");
    expect(res.intent).toBe("price_query");
    expect(res.crop).toBe("wheat");
    expect(res.mandi).toBe("ujjain");
    expect(res.missing).toEqual([]);
  });

  it("parses set_alert with default at_or_above direction", () => {
    const res = parseVoiceTranscriptFallback("मक्का 2700 पर बताना");
    expect(res.intent).toBe("set_alert");
    expect(res.crop).toBe("maize");
    expect(res.target_rs).toBe(2700);
    expect(res.direction).toBe("at_or_above");
    expect(res.missing).toEqual([]);
  });

  it("parses language switch intent", () => {
    const res = parseVoiceTranscriptFallback("English mein language karo");
    expect(res.intent).toBe("change_language");
    expect(res.lang).toBe("en");
  });

  it("lists missing slots without inventing values and returns unknown on unclear speech", () => {
    const missingQty = parseVoiceTranscriptFallback("सोयाबीन कहाँ बेचूँ");
    expect(missingQty.intent).toBe("sell_query");
    expect(missingQty.crop).toBe("soy");
    expect(missingQty.qty_qtl).toBeNull();
    expect(missingQty.missing).toEqual(["qty_qtl"]);

    const unclear = parseVoiceTranscriptFallback("नमस्ते आज मौसम कैसा है");
    expect(unclear.intent).toBe("unknown");
    expect(unclear.confidence).toBeLessThan(0.6);
  });
});
