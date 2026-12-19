import { describe, expect, it } from "vitest";
import {
  bargainRequestSchema,
  evaluateDorDamOffer,
  type DorDamResult,
} from "../dor-dam";

const PRODUCT_ID = "91111111-1111-4111-8111-111111111111";
const BASE = 200_000; // ৳2,000
const FLOOR = 160_000; // ৳1,600

function assertNeverLeaksFloor(result: DorDamResult, floor: number): void {
  const serialized = JSON.stringify(result);
  // Fields must never carry the floor value or a floor-derived unknown field.
  expect(result).not.toHaveProperty("minNegotiablePricePaisa");
  expect(result).not.toHaveProperty("floorPaisa");
  expect(Object.keys(result).sort()).toEqual([
    "counterOfferPaisa",
    "discountPaisa",
    "finalRound",
    "message",
    "status",
  ]);
  // Below-floor probes: the exact floor value must not appear as a counter.
  if (result.status === "declined") {
    expect(result.counterOfferPaisa).toBeNull();
    expect(serialized).not.toContain(String(floor));
    expect(serialized).not.toContain(String(floor / 100));
  }
}

describe("bargainRequestSchema", () => {
  it("applies defaults for round and locale", () => {
    const parsed = bargainRequestSchema.safeParse({
      productId: PRODUCT_ID,
      offerPaisa: 150_000,
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data).toEqual({
      productId: PRODUCT_ID,
      offerPaisa: 150_000,
      round: 1,
      locale: "en",
    });
  });

  it("accepts valid boundaries and both locales", () => {
    expect(
      bargainRequestSchema.safeParse({
        productId: PRODUCT_ID,
        offerPaisa: 100,
        round: 1,
        locale: "bn",
      }).success
    ).toBe(true);
    expect(
      bargainRequestSchema.safeParse({
        productId: PRODUCT_ID,
        offerPaisa: 500_000_000,
        round: 3,
        locale: "en",
      }).success
    ).toBe(true);
  });

  it("rejects invalid uuid, offer bounds, rounds, locales and extra keys (strict)", () => {
    const base = { productId: PRODUCT_ID, offerPaisa: 150_000 };
    const badPayloads: unknown[] = [
      { ...base, productId: "not-a-uuid" },
      { ...base, offerPaisa: 99 },
      { ...base, offerPaisa: 500_000_001 },
      { ...base, offerPaisa: 150_000.5 },
      { ...base, offerPaisa: "150000" },
      { ...base, round: 0 },
      { ...base, round: 4 },
      { ...base, round: 1.5 },
      { ...base, locale: "bn-BD" },
      { ...base, minNegotiablePricePaisa: 1 },
      { productId: PRODUCT_ID },
      { offerPaisa: 150_000 },
      null,
    ];
    for (const bad of badPayloads) {
      expect(
        bargainRequestSchema.safeParse(bad).success,
        JSON.stringify(bad)
      ).toBe(false);
    }
  });
});

describe("evaluateDorDamOffer accept rules", () => {
  it("accepts offers at or above base at exactly base price", () => {
    for (const offerPaisa of [BASE, BASE + 50_000]) {
      const result = evaluateDorDamOffer({
        basePricePaisa: BASE,
        minNegotiablePricePaisa: FLOOR,
        offerPaisa,
        round: 1,
        locale: "en",
      });
      expect(result.status).toBe("accepted");
      expect(result.counterOfferPaisa).toBeNull();
      expect(result.discountPaisa).toBe(0);
      expect(result.finalRound).toBe(true);
      expect(result.message).toContain("৳2000");
    }
  });

  it("accepts within 5% of base before round 3", () => {
    const result = evaluateDorDamOffer({
      basePricePaisa: BASE,
      minNegotiablePricePaisa: FLOOR,
      offerPaisa: Math.ceil(BASE * 0.95),
      round: 1,
      locale: "en",
    });
    expect(result.status).toBe("accepted");
    expect(result.discountPaisa).toBe(BASE - Math.ceil(BASE * 0.95));
    expect(result.finalRound).toBe(true);
  });

  it("accepts any at-or-above-floor offer on round 3 (finalization)", () => {
    const result = evaluateDorDamOffer({
      basePricePaisa: BASE,
      minNegotiablePricePaisa: FLOOR,
      offerPaisa: FLOOR,
      round: 3,
      locale: "en",
    });
    expect(result.status).toBe("accepted");
    expect(result.finalRound).toBe(true);
    expect(result.discountPaisa).toBe(BASE - FLOOR);
  });

  it("round 3 accepts only offers >= floor and never goes below it", () => {
    const result = evaluateDorDamOffer({
      basePricePaisa: BASE,
      minNegotiablePricePaisa: FLOOR,
      offerPaisa: FLOOR - 1,
      round: 3,
      locale: "bn",
    });
    expect(result.status).toBe("declined");
    expect(result.finalRound).toBe(true);
    expect(result.counterOfferPaisa).toBeNull();
    assertNeverLeaksFloor(result, FLOOR);
  });
});

describe("evaluateDorDamOffer counter rules", () => {
  it("counters gently between offer and base on rounds 1 and 2", () => {
    for (const round of [1, 2]) {
      const result = evaluateDorDamOffer({
        basePricePaisa: BASE,
        minNegotiablePricePaisa: FLOOR,
        offerPaisa: 165_000,
        round,
        locale: "en",
      });
      expect(result.status).toBe("counter");
      expect(result.finalRound).toBe(false);
      expect(result.counterOfferPaisa).not.toBeNull();
      if (result.counterOfferPaisa === null) return;
      expect(result.counterOfferPaisa).toBeGreaterThan(165_000);
      expect(result.counterOfferPaisa).toBeLessThanOrEqual(BASE);
      expect(result.counterOfferPaisa).toBeGreaterThanOrEqual(FLOOR);
      expect(result.discountPaisa).toBe(BASE - result.counterOfferPaisa);
      expect(Number.isInteger(result.counterOfferPaisa)).toBe(true);
    }
  });

  it("is deterministic for identical inputs", () => {
    const input = {
      basePricePaisa: BASE,
      minNegotiablePricePaisa: FLOOR,
      offerPaisa: 170_000,
      round: 1,
      locale: "bn" as const,
    };
    expect(evaluateDorDamOffer(input)).toEqual(evaluateDorDamOffer(input));
  });
});

describe("evaluateDorDamOffer floor protection", () => {
  it("declines below-floor offers without leaking the floor price", () => {
    for (const offerPaisa of [100, 50_000, FLOOR - 1]) {
      for (const locale of ["en", "bn"] as const) {
        const result = evaluateDorDamOffer({
          basePricePaisa: BASE,
          minNegotiablePricePaisa: FLOOR,
          offerPaisa,
          round: 1,
          locale,
        });
        expect(result.status).toBe("declined");
        expect(result.counterOfferPaisa).toBeNull();
        expect(result.discountPaisa).toBe(0);
        expect(result.finalRound).toBe(false);
        assertNeverLeaksFloor(result, FLOOR);
      }
    }
  });

  it("never leaks floor in any message across many offers", () => {
    for (let offerPaisa = 100; offerPaisa <= BASE + 10_000; offerPaisa += 7_500) {
      for (const round of [1, 2, 3]) {
        for (const locale of ["en", "bn"] as const) {
          const result = evaluateDorDamOffer({
            basePricePaisa: BASE,
            minNegotiablePricePaisa: FLOOR,
            offerPaisa,
            round,
            locale,
          });
          expect(JSON.stringify(result)).not.toContain("minNegotiablePricePaisa");
          if (offerPaisa < FLOOR) {
            expect(result.status).toBe("declined");
            expect(JSON.stringify(result)).not.toContain(String(FLOOR));
            expect(JSON.stringify(result)).not.toContain(String(FLOOR / 100));
          }
          if (result.counterOfferPaisa !== null) {
            expect(result.counterOfferPaisa).toBeGreaterThanOrEqual(FLOOR);
            expect(result.counterOfferPaisa).toBeGreaterThanOrEqual(100);
            expect(result.counterOfferPaisa).toBeLessThanOrEqual(BASE);
          }
        }
      }
    }
  });

  it("clamps invalid/high minimums to base and clamps floor at 100 paisa", () => {
    const aboveBase = evaluateDorDamOffer({
      basePricePaisa: BASE,
      minNegotiablePricePaisa: BASE + 50_000,
      offerPaisa: BASE - 1,
      round: 1,
      locale: "en",
    });
    expect(aboveBase.status).toBe("declined");
    expect(aboveBase.counterOfferPaisa).toBeNull();

    const tinyBase = evaluateDorDamOffer({
      basePricePaisa: 50,
      minNegotiablePricePaisa: 10,
      offerPaisa: 40,
      round: 1,
      locale: "en",
    });
    expect(tinyBase.status).toBe("declined");
    expect(tinyBase.counterOfferPaisa).toBeNull();
  });

  it("treats a null minimum conservatively as base price (no discount)", () => {
    const result = evaluateDorDamOffer({
      basePricePaisa: BASE,
      minNegotiablePricePaisa: null,
      offerPaisa: BASE - 1,
      round: 3,
      locale: "en",
    });
    expect(result.status).toBe("declined");
    expect(result.discountPaisa).toBe(0);
  });
});

describe("evaluateDorDamOffer bilingual messages", () => {
  it("returns English messages for locale=en", () => {
    const accepted = evaluateDorDamOffer({
      basePricePaisa: BASE,
      minNegotiablePricePaisa: FLOOR,
      offerPaisa: BASE,
      round: 1,
      locale: "en",
    });
    const counter = evaluateDorDamOffer({
      basePricePaisa: BASE,
      minNegotiablePricePaisa: FLOOR,
      offerPaisa: 165_000,
      round: 1,
      locale: "en",
    });
    const declined = evaluateDorDamOffer({
      basePricePaisa: BASE,
      minNegotiablePricePaisa: FLOOR,
      offerPaisa: 100_000,
      round: 1,
      locale: "en",
    });
    expect(accepted.message).toMatch(/Deal|Done/);
    expect(counter.message).toContain("৳1860");
    expect(declined.message).toMatch(/low|fair/i);
  });

  it("returns Bengali messages for locale=bn with Bengali numerals", () => {
    const accepted = evaluateDorDamOffer({
      basePricePaisa: BASE,
      minNegotiablePricePaisa: FLOOR,
      offerPaisa: BASE,
      round: 1,
      locale: "bn",
    });
    const counter = evaluateDorDamOffer({
      basePricePaisa: BASE,
      minNegotiablePricePaisa: FLOOR,
      offerPaisa: 165_000,
      round: 1,
      locale: "bn",
    });
    const declined = evaluateDorDamOffer({
      basePricePaisa: BASE,
      minNegotiablePricePaisa: FLOOR,
      offerPaisa: 100_000,
      round: 1,
      locale: "bn",
    });
    expect(accepted.message).toMatch(/[\u0980-\u09FF]/);
    expect(counter.message).toMatch(/[\u0980-\u09FF]/);
    expect(counter.message).toContain("৳");
    expect(declined.message).toMatch(/[\u0980-\u09FF]/);
    expect(accepted.message).not.toBe(
      evaluateDorDamOffer({
        basePricePaisa: BASE,
        minNegotiablePricePaisa: FLOOR,
        offerPaisa: BASE,
        round: 1,
        locale: "en",
      }).message
    );
  });
});
