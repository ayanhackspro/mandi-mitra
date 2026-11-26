import { describe, expect, it } from "vitest";
import {
  normaliseExternalRecords,
  normalizeCropId,
  normalizeMandiId,
  normalizePriceDate,
  parseIntegerRupees,
} from "./ingest";

describe("ingest normaliser", () => {
  it("maps Malwa mandi aliases and ignores non-Malwa mandis", () => {
    expect(normalizeMandiId("Ujjain(F&V)")).toBe("ujjain");
    expect(normalizeMandiId("Indore")).toBe("indore");
    expect(normalizeMandiId("Sanwer")).toBe("sanwer");
    expect(normalizeMandiId("Dewas(APMC)")).toBe("dewas");
    expect(normalizeMandiId("Mandsaur")).toBe("mandsaur");
    expect(normalizeMandiId("Bhopal")).toBeNull();
  });

  it("maps commodity names and parses DD/MM/YYYY dates and integer rupees", () => {
    expect(normalizeCropId("Soyabean")).toBe("soy");
    expect(normalizeCropId("Lokwan Wheat")).toBe("wheat");
    expect(normalizeCropId("Bengal Gram(Gram)(Whole)")).toBe("gram");
    expect(normalizeCropId("Red gram/Arhar/Tur(whole)")).toBeNull();
    expect(normalizeCropId("Black Gram(Urd Beans)(Whole)")).toBeNull();
    expect(normalizeCropId("Green Gram(Moong)(Whole)")).toBeNull();
    expect(normalizeCropId("Kabuli Chana(Chickpeas-White)")).toBeNull();
    expect(normalizeCropId("Onion")).toBeNull();

    expect(normalizePriceDate("26/11/2026", "2026-11-26")).toBe("2026-11-26");
    expect(parseIntegerRupees("4,870.4")).toBe(4870);
    expect(parseIntegerRupees("-10")).toBeNull();
  });

  it("normalises valid data.gov.in records and skips invalid ones cleanly", () => {
    const now = new Date("2026-11-26T04:15:00.000Z");
    const res = normaliseExternalRecords(
      [
        {
          market: "Ujjain",
          commodity: "Soyabean",
          arrival_date: "26/11/2026",
          modal_price: "4890",
          min_price: "4750",
          max_price: "4980",
        },
        {
          market: "Bhopal",
          commodity: "Soyabean",
          arrival_date: "26/11/2026",
          modal_price: "4700",
        },
        {
          market: "Indore",
          commodity: "Wheat",
          arrival_date: "bad-date",
          modal_price: "2650",
        },
        {
          market: "Dewas",
          commodity: "Gram",
          arrival_date: "26/11/2026",
          modal_price: "0",
        },
      ],
      { source: "data.gov.in", is_demo: false, now },
    );

    expect(res.quotes).toHaveLength(1);
    expect(res.quotes[0]).toEqual({
      mandi_id: "ujjain",
      crop_id: "soy",
      price_date: "2026-11-26",
      modal_price_rs: 4890,
      min_price_rs: 4750,
      max_price_rs: 4980,
      arrivals_qtl: undefined,
      source: "data.gov.in",
      is_demo: false,
      fetched_at: "2026-11-26T04:15:00.000Z",
    });
    expect(res.skipped).toBe(3);
    expect(res.errors).toHaveLength(2); // Indore bad-date + Dewas 0 price (Bhopal out-of-region skipped quietly)
  });
});
