import { describe, expect, it } from "vitest";
import {
  SMART_FIT_SIZES,
  predictSmartFit,
  smartFitInputSchema,
} from "../smart-fit";

describe("SMART_FIT_SIZES", () => {
  it("exports the six canonical sizes in order", () => {
    expect(SMART_FIT_SIZES).toEqual(["XS", "S", "M", "L", "XL", "XXL"]);
  });
});

describe("smartFitInputSchema", () => {
  it("applies default fit preference and fabric", () => {
    const parsed = smartFitInputSchema.safeParse({
      heightCm: 170,
      weightKg: 65,
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data).toEqual({
      heightCm: 170,
      weightKg: 65,
      fitPreference: "regular",
      fabric: "cotton",
    });
  });

  it("accepts exact boundary values for height, weight and chest", () => {
    expect(
      smartFitInputSchema.safeParse({ heightCm: 130, weightKg: 30 }).success
    ).toBe(true);
    expect(
      smartFitInputSchema.safeParse({ heightCm: 220, weightKg: 160 }).success
    ).toBe(true);
    expect(
      smartFitInputSchema.safeParse({
        heightCm: 170,
        weightKg: 65,
        chestCm: 65,
      }).success
    ).toBe(true);
    expect(
      smartFitInputSchema.safeParse({
        heightCm: 170,
        weightKg: 65,
        chestCm: 150,
      }).success
    ).toBe(true);
  });

  it("rejects out-of-bounds and non-numeric measurements", () => {
    for (const bad of [
      { heightCm: 129, weightKg: 65 },
      { heightCm: 221, weightKg: 65 },
      { heightCm: 170, weightKg: 29 },
      { heightCm: 170, weightKg: 161 },
      { heightCm: 170, weightKg: 65, chestCm: 64 },
      { heightCm: 170, weightKg: 65, chestCm: 151 },
      { heightCm: Number.NaN, weightKg: 65 },
      { heightCm: "170", weightKg: 65 },
    ]) {
      expect(
        smartFitInputSchema.safeParse(bad).success,
        JSON.stringify(bad)
      ).toBe(false);
    }
  });

  it("rejects unknown enums, missing fields and extra keys (strict)", () => {
    expect(
      smartFitInputSchema.safeParse({
        heightCm: 170,
        weightKg: 65,
        fitPreference: "oversized",
      }).success
    ).toBe(false);
    expect(
      smartFitInputSchema.safeParse({
        heightCm: 170,
        weightKg: 65,
        fabric: "polyester",
      }).success
    ).toBe(false);
    expect(smartFitInputSchema.safeParse({ weightKg: 65 }).success).toBe(false);
    expect(
      smartFitInputSchema.safeParse({
        heightCm: 170,
        weightKg: 65,
        extra: true,
      }).success
    ).toBe(false);
    expect(smartFitInputSchema.safeParse(null).success).toBe(false);
  });
});

describe("predictSmartFit size ranges", () => {
  it("maps explicit chest measurements across XS through XXL", () => {
    const cases: Array<[number, string]> = [
      [80, "XS"],
      [89, "S"],
      [95, "M"],
      [101, "L"],
      [107, "XL"],
      [115, "XXL"],
    ];

    for (const [chestCm, expectedSize] of cases) {
      const result = predictSmartFit({
        heightCm: 170,
        weightKg: 65,
        chestCm,
        fitPreference: "regular",
        fabric: "cotton",
      });
      expect(result.recommendedSize, `chest=${chestCm}`).toBe(expectedSize);
      expect(result.chestEstimateCm).toBe(chestCm);
      expect(SMART_FIT_SIZES).toContain(result.recommendedSize);
      expect(SMART_FIT_SIZES).toContain(result.alternateSize);
      expect(result.alternateSize).not.toBe(result.recommendedSize);
    }
  });

  it("derives XS through XXL from height and weight alone", () => {
    const profiles: Array<[number, number, string]> = [
      [145, 38, "XS"],
      [168, 60, "S"],
      [175, 75, "M"],
      [180, 85, "L"],
      [180, 95, "XL"],
      [185, 105, "XXL"],
    ];

    for (const [heightCm, weightKg, expectedSize] of profiles) {
      const result = predictSmartFit({ heightCm, weightKg });
      expect(result.recommendedSize, `${heightCm}/${weightKg}`).toBe(
        expectedSize
      );
      expect(Number.isInteger(result.chestEstimateCm)).toBe(true);
    }
  });

  it("picks boundary-safe alternate sizes at both ends", () => {
    const xs = predictSmartFit({
      heightCm: 170,
      weightKg: 65,
      chestCm: 80,
    });
    expect(xs.alternateSize).toBe("S");

    const xxl = predictSmartFit({
      heightCm: 170,
      weightKg: 65,
      chestCm: 120,
    });
    expect(xxl.alternateSize).toBe("XL");

    const mHigh = predictSmartFit({
      heightCm: 170,
      weightKg: 65,
      chestCm: 97,
    });
    expect(mHigh.recommendedSize).toBe("M");
    expect(mHigh.alternateSize).toBe("L");

    const mLow = predictSmartFit({
      heightCm: 170,
      weightKg: 65,
      chestCm: 93,
    });
    expect(mLow.recommendedSize).toBe("M");
    expect(mLow.alternateSize).toBe("S");
  });
});

describe("predictSmartFit fit preference shift", () => {
  it("shifts the recommended size down for slim and up for relaxed", () => {
    const base = {
      heightCm: 170,
      weightKg: 65,
      chestCm: 95,
      fabric: "cotton" as const,
    };

    expect(
      predictSmartFit({ ...base, fitPreference: "slim" }).recommendedSize
    ).toBe("S");
    expect(
      predictSmartFit({ ...base, fitPreference: "regular" }).recommendedSize
    ).toBe("M");
    expect(
      predictSmartFit({ ...base, fitPreference: "relaxed" }).recommendedSize
    ).toBe("L");
  });

  it("defaults to regular fit when fitPreference is omitted", () => {
    const explicit = predictSmartFit({
      heightCm: 170,
      weightKg: 65,
      chestCm: 95,
      fitPreference: "regular",
    });
    const implicit = predictSmartFit({
      heightCm: 170,
      weightKg: 65,
      chestCm: 95,
    });
    expect(implicit).toEqual(explicit);
  });
});

describe("predictSmartFit chest override", () => {
  it("uses the provided chest measurement instead of the height/weight estimate", () => {
    const estimated = predictSmartFit({
      heightCm: 170,
      weightKg: 65,
      fitPreference: "regular",
    });
    const overridden = predictSmartFit({
      heightCm: 170,
      weightKg: 65,
      chestCm: 107,
      fitPreference: "regular",
    });

    expect(estimated.chestEstimateCm).toBeLessThan(95);
    expect(overridden.chestEstimateCm).toBe(107);
    expect(overridden.recommendedSize).toBe("XL");
    expect(overridden.recommendedSize).not.toBe(estimated.recommendedSize);
    expect(overridden.confidence).toBeGreaterThanOrEqual(estimated.confidence);
    expect(overridden.reasonEn).toContain("chest measurement");
    expect(overridden.reasonBn).toContain("বুকের মাপ");
  });

  it("keeps confidence as a bounded whole-number percentage", () => {
    for (const chestCm of [65, 80, 95, 110, 150]) {
      const result = predictSmartFit({
        heightCm: 170,
        weightKg: 65,
        chestCm,
      });
      expect(Number.isInteger(result.confidence)).toBe(true);
      expect(result.confidence).toBeGreaterThanOrEqual(60);
      expect(result.confidence).toBeLessThanOrEqual(98);
    }
  });
});

describe("predictSmartFit Dhaka-summer fabric shrink tips", () => {
  const fabrics = [
    ["cotton", "Cotton", "কটন"],
    ["muslin", "Muslin", "মসলিন"],
    ["jamdani", "Jamdani", "জামদানি"],
    ["silk", "Silk", "সিল্ক"],
    ["linen", "Linen", "লিনেন"],
    ["jute", "Jute", "পাট"],
  ] as const;

  it("returns distinct EN and BN care tips for every fabric", () => {
    const seenEn = new Set<string>();
    const seenBn = new Set<string>();

    for (const [fabric, enKeyword, bnKeyword] of fabrics) {
      const result = predictSmartFit({
        heightCm: 170,
        weightKg: 65,
        fabric,
      });
      expect(result.shrinkTipEn).toContain(enKeyword);
      expect(result.shrinkTipBn).toContain(bnKeyword);
      expect(result.shrinkTipEn.length).toBeGreaterThan(30);
      expect(result.shrinkTipBn.length).toBeGreaterThan(20);
      seenEn.add(result.shrinkTipEn);
      seenBn.add(result.shrinkTipBn);
    }

    expect(seenEn.size).toBe(fabrics.length);
    expect(seenBn.size).toBe(fabrics.length);
  });

  it("defaults fabric to cotton without changing the predicted size", () => {
    const cotton = predictSmartFit({
      heightCm: 170,
      weightKg: 65,
      chestCm: 95,
      fabric: "cotton",
    });
    const implicit = predictSmartFit({
      heightCm: 170,
      weightKg: 65,
      chestCm: 95,
    });
    const jamdani = predictSmartFit({
      heightCm: 170,
      weightKg: 65,
      chestCm: 95,
      fabric: "jamdani",
    });

    expect(implicit).toEqual(cotton);
    expect(jamdani.recommendedSize).toBe(cotton.recommendedSize);
    expect(jamdani.alternateSize).toBe(cotton.alternateSize);
    expect(jamdani.confidence).toBe(cotton.confidence);
    expect(jamdani.shrinkTipEn).not.toBe(cotton.shrinkTipEn);
  });
});

describe("predictSmartFit determinism and reasons", () => {
  it("returns identical output for identical input and bilingual reasons", () => {
    const input = {
      heightCm: 162,
      weightKg: 54,
      fitPreference: "relaxed" as const,
      fabric: "jamdani" as const,
    };
    const first = predictSmartFit(input);
    const second = predictSmartFit(input);

    expect(first).toEqual(second);
    expect(first.reasonEn).toContain(first.recommendedSize);
    expect(first.reasonBn).toContain(first.recommendedSize);
    expect(first.reasonEn).toContain("relaxed fit");
    expect(first.reasonBn).toContain("রিল্যাক্সড");
  });

  it("throws on invalid measurements", () => {
    expect(() =>
      predictSmartFit({ heightCm: 100, weightKg: 65 })
    ).toThrow();
    expect(() =>
      predictSmartFit({ heightCm: 170, weightKg: 500 })
    ).toThrow();
  });
});
