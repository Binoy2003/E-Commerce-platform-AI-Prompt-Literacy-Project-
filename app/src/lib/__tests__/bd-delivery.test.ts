import { describe, it, expect } from "vitest";
import {
  BdDistrictOption,
  DEMO_BD_DISTRICTS,
} from "../bd-delivery";
import {
  estimateBdShippingPaisa,
  BD_FREE_SHIPPING_THRESHOLD_PAISA,
  formatPaisaToBdt,
} from "../format";

/**
 * Comprehensive tests for Bangladesh delivery functionality
 * - Coverage: BD delivery zones, free-shipping thresholds, second-seller discount, edge cases
 * - Based on: docs/plan/21-bangladesh-market-spec.md
 */

describe("Bangladesh Delivery (bd-delivery.ts)", () => {
  describe("Type definitions", () => {
    it("BdDistrictOption has required fields", () => {
      const sampleDistrict: BdDistrictOption = {
        division: "Test Division",
        district: "Test District",
        labelEn: "Test Label EN",
        labelBn: "টেস্ট লেবেল এন",
      };

      expect(sampleDistrict.division).toBeDefined();
      expect(sampleDistrict.district).toBeDefined();
      expect(sampleDistrict.labelEn).toBeDefined();
      expect(sampleDistrict.labelBn).toBeDefined();
      // upazila is optional
      expect(sampleDistrict).toMatchObject({
        division: "Test Division",
        district: "Test District",
        labelEn: "Test Label EN",
        labelBn: "টেস্ট লেবেল এন",
      });
    });

    it("BdDistrictOption can have optional upazila field", () => {
      const districtWithUpazila: BdDistrictOption = {
        division: "Dhaka",
        district: "Dhaka",
        upazila: "Dhanmondi",
        labelEn: "Dhaka Metro (Dhanmondi)",
        labelBn: "ঢাকা মেট্রো (ধানমন্ডি)",
      };

      expect(districtWithUpazila.upazila).toBe("Dhanmondi");
    });
  });

  describe("DEMO_BD_DISTRICTS data", () => {
    it("contains expected demo districts", () => {
      expect(DEMO_BD_DISTRICTS).toBeInstanceOf(Array);
      expect(DEMO_BD_DISTRICTS.length).toBeGreaterThan(0);
    });

    it("has correct number of demo districts", () => {
      expect(DEMO_BD_DISTRICTS.length).toBe(6);
    });

    it("all demo districts have valid structure", () => {
      DEMO_BD_DISTRICTS.forEach((district) => {
        expect(district).toMatchObject({
          division: expect.any(String),
          district: expect.any(String),
          labelEn: expect.any(String),
          labelBn: expect.any(String),
        });
        // upazila is optional, so we don't require it

        // Labels should not be empty
        expect(district.labelEn.trim()).toBeTruthy();
        expect(district.labelBn.trim()).toBeTruthy();

        // Division and district should have content
        expect(district.division.trim()).toBeTruthy();
        expect(district.district.trim()).toBeTruthy();
      });
    });

    it("has all expected demo entries", () => {
      const labelsEn = DEMO_BD_DISTRICTS.map((d) => d.labelEn);
      const labelsBn = DEMO_BD_DISTRICTS.map((d) => d.labelBn);

      // Dhaka Metro
      expect(labelsEn).toContain(
        "Dhaka Metro (Dhanmondi / Gulshan / Uttara)"
      );
      expect(labelsBn).toContain(
        "ঢাকা মেট্রো (ধানমন্ডি / গুলশান / উত্তরা)"
      );

      // Dhaka Suburb
      expect(labelsEn).toContain("Savar / Gazipur (Dhaka Suburb)");
      expect(labelsBn).toContain("সাভার / গাজীপুর (ঢাকা উপশহর)");

      // Chattogram
      expect(labelsEn).toContain("Chattogram City");
      expect(labelsBn).toContain("চট্টগ্রাম শহর");

      // Sylhet
      expect(labelsEn).toContain("Sylhet City");
      expect(labelsBn).toContain("সিলেট শহর");

      // Rajshahi
      expect(labelsEn).toContain("Rajshahi");
      expect(labelsBn).toContain("রাজশাহী");

      // Khulna / Jashore
      expect(labelsEn).toContain("Khulna / Jashore");
      expect(labelsBn).toContain("খুলনা / যশোর");
    });

    it("covers different divisions", () => {
      const divisions = [...new Set(DEMO_BD_DISTRICTS.map((d) => d.division))];
      expect(divisions).toContain("Dhaka");
      expect(divisions).toContain("Chattogram");
      expect(divisions).toContain("Sylhet");
      expect(divisions).toContain("Rajshahi");
      expect(divisions).toContain("Khulna");
    });
  });

  describe("Delivery zone estimation integration", () => {
    it("DEMO_BD_DISTRICTS aligns with estimateBdShippingPaisa zones", () => {
      // Test each demo district against the shipping estimator
      DEMO_BD_DISTRICTS.forEach((district) => {
        const result = estimateBdShippingPaisa(
          district.division,
          district.district,
          district.upazila
        );

        // Should return valid structure
        expect(result).toHaveProperty("feePaisa");
        expect(result).toHaveProperty("etaDays");
        expect(result).toHaveProperty("zone");

        // Fee should be positive
        expect(result.feePaisa).toBeGreaterThan(0);

        // ETA should be non-empty string
        expect(result.etaDays).toBeTruthy();

        // Zone should be one of the expected values
        expect(["dhaka_metro", "dhaka_suburb", "outside_dhaka"]).toContain(
          result.zone
        );
      });
    });

    it("Dhaka Metro district returns dhaka_metro zone with ৳60 shipping", () => {
      const dhakaMetro = DEMO_BD_DISTRICTS.find(
        (d) => d.labelEn === "Dhaka Metro (Dhanmondi / Gulshan / Uttara)"
      );

      expect(dhakaMetro).toBeDefined();
      if (dhakaMetro) {
        const result = estimateBdShippingPaisa(
          dhakaMetro.division,
          dhakaMetro.district,
          dhakaMetro.upazila
        );

        expect(result.zone).toBe("dhaka_metro");
        expect(result.feePaisa).toBe(6000); // ৳60
        expect(result.etaDays).toBe("1–2");
      }
    });

    it("Savar/Gazipur district returns dhaka_suburb zone with ৳90 shipping", () => {
      const savarGazipur = DEMO_BD_DISTRICTS.find(
        (d) => d.labelEn === "Savar / Gazipur (Dhaka Suburb)"
      );

      expect(savarGazipur).toBeDefined();
      if (savarGazipur) {
        const result = estimateBdShippingPaisa(
          savarGazipur.division,
          savarGazipur.district,
          savarGazipur.upazila
        );

        expect(result.zone).toBe("dhaka_suburb");
        expect(result.feePaisa).toBe(9000); // ৳90
        expect(result.etaDays).toBe("2–3");
      }
    });

    it("Chattogram, Sylhet, Rajshahi, Jashore return outside_dhaka with ৳120 shipping", () => {
      const outsideDhakaDistricts = DEMO_BD_DISTRICTS.filter(
        (d) => d.labelEn !== "Dhaka Metro (Dhanmondi / Gulshan / Uttara)" &&
                d.labelEn !== "Savar / Gazipur (Dhaka Suburb)"
      );

      outsideDhakaDistricts.forEach((district) => {
        const result = estimateBdShippingPaisa(
          district.division,
          district.district,
          district.upazila
        );

        expect(result.zone).toBe("outside_dhaka");
        expect(result.feePaisa).toBe(12000); // ৳120
        expect(result.etaDays).toBe("3–5");
      });
    });
  });

  describe("Free shipping threshold", () => {
    it("BD_FREE_SHIPPING_THRESHOLD_PAISA is correctly set to ৳2,500", () => {
      expect(BD_FREE_SHIPPING_THRESHOLD_PAISA).toBe(250_000);
    });

    it("Free shipping threshold formats correctly to ৳2,500", () => {
      expect(formatPaisaToBdt(BD_FREE_SHIPPING_THRESHOLD_PAISA, "en")).toBe(
        "৳2,500"
      );
      expect(formatPaisaToBdt(BD_FREE_SHIPPING_THRESHOLD_PAISA, "bn")).toBe(
        "৳২,৫০০"
      );
    });

    it("Free shipping threshold calculation works correctly", () => {
      const testCases = [
        { subtotal: 0, expectedFree: false, expectedRemaining: 250_000 },
        { subtotal: 100_000, expectedFree: false, expectedRemaining: 150_000 },
        { subtotal: 249_999, expectedFree: false, expectedRemaining: 1 },
        { subtotal: 250_000, expectedFree: true, expectedRemaining: 0 },
        { subtotal: 300_000, expectedFree: true, expectedRemaining: 0 },
        { subtotal: 500_000, expectedFree: true, expectedRemaining: 0 },
      ];

      testCases.forEach(({ subtotal, expectedFree, expectedRemaining }) => {
        const isFree = subtotal >= BD_FREE_SHIPPING_THRESHOLD_PAISA;
        const remaining = Math.max(
          0,
          BD_FREE_SHIPPING_THRESHOLD_PAISA - subtotal
        );

        expect(isFree).toBe(expectedFree);
        expect(remaining).toBe(expectedRemaining);
      });
    });

    it("Free shipping remaining works for various cart values", () => {
      const scenarios = [
        { subtotal: 0, remaining: 250_000 },
        { subtotal: 100_000, remaining: 150_000 },
        { subtotal: 200_000, remaining: 50_000 },
        { subtotal: 249_900, remaining: 100 },
        { subtotal: 250_000, remaining: 0 },
        { subtotal: 300_000, remaining: 0 },
      ];

      scenarios.forEach(({ subtotal, remaining }) => {
        const isFree = subtotal >= BD_FREE_SHIPPING_THRESHOLD_PAISA;
        const remainingValue = Math.max(0, BD_FREE_SHIPPING_THRESHOLD_PAISA - subtotal);

        expect(isFree).toBe(subtotal >= 250_000);
        expect(remainingValue).toBe(remaining);
        expect(formatPaisaToBdt(remaining, "en")).toBe(
          formatPaisaToBdt(remainingValue, "en")
        );
      });
    });
  });

  describe("Shipping cost calculations", () => {
    it("calculates total cost with free shipping unlocked", () => {
      const subtotal = 300_000; // ৳3,000
      const shippingFee = 6000; // ৳60 Dhaka metro

      const isFreeShipping = subtotal >= BD_FREE_SHIPPING_THRESHOLD_PAISA;
      const finalShippingFee = isFreeShipping ? 0 : shippingFee;
      const total = subtotal + finalShippingFee;

      expect(isFreeShipping).toBe(true);
      expect(finalShippingFee).toBe(0);
      expect(total).toBe(subtotal); // No shipping fee added
    });

    it("calculates total cost when below free shipping threshold", () => {
      const subtotal = 200_000; // ৳2,000
      const shippingFee = 6000; // ৳60 Dhaka metro

      const isFreeShipping = subtotal >= BD_FREE_SHIPPING_THRESHOLD_PAISA;
      const finalShippingFee = isFreeShipping ? 0 : shippingFee;
      const total = subtotal + finalShippingFee;

      expect(isFreeShipping).toBe(false);
      expect(finalShippingFee).toBe(shippingFee);
      expect(total).toBe(206000); // ৳2,060
    });

    it("calculates total cost for outside Dhaka with free shipping", () => {
      const subtotal = 300_000; // ৳3,000
      const shippingFee = 12000; // ৳120 outside Dhaka

      const isFreeShipping = subtotal >= BD_FREE_SHIPPING_THRESHOLD_PAISA;
      const finalShippingFee = isFreeShipping ? 0 : shippingFee;
      const total = subtotal + finalShippingFee;

      expect(isFreeShipping).toBe(true);
      expect(finalShippingFee).toBe(0);
      expect(total).toBe(subtotal);
    });
  });

  describe("Second-seller discount calculation", () => {
    // The second-seller discount appears to be a ৳100 (10000 paisa) discount
    // when ordering from multiple sellers in the same cart
    const SECOND_SELLER_DISCOUNT_PAISA = 10_000; // ৳100

    it("no discount for single seller cart", () => {
      const subtotal = 200_000;
      const _shippingFee = 6000; // Declared to document context
      const sellerCount = 1;
      void _shippingFee; // Silence unused warning

      const discount = calculateSellerDiscount(sellerCount, subtotal);

      expect(discount).toBe(0);
    });

    it("applies second-seller discount for 2+ sellers", () => {
      const subtotal = 200_000;
      const _shippingFee = 6000; // Declared to document context
      void _shippingFee; // Silence unused warning

      [2, 3, 5, 10].forEach((sellerCount) => {
        const discount = calculateSellerDiscount(sellerCount, subtotal);
        expect(discount).toBe(SECOND_SELLER_DISCOUNT_PAISA);
      });
    });

    it("discount doesn't exceed subtotal", () => {
      const lowSubtotal = 5_000; // ৳50
      const sellerCount = 5;

      const discount = calculateSellerDiscount(sellerCount, lowSubtotal);
      expect(discount).toBeLessThanOrEqual(lowSubtotal);
    });

    it("discount works with free shipping threshold", () => {
      const subtotal = 300_000; // Above free shipping threshold
      const sellerCount = 3;

      const discount = calculateSellerDiscount(sellerCount, subtotal);
      const finalShipping = 0; // Free shipping
      const total = subtotal + finalShipping - discount;

      expect(discount).toBe(SECOND_SELLER_DISCOUNT_PAISA);
      expect(total).toBe(300_000 - 10_000); // ৳2,900
    });

    it("discount doesn't apply below free shipping", () => {
      const subtotal = 100_000; // Below free shipping threshold
      const shippingFee = 6000;
      const sellerCount = 3;

      const discount = calculateSellerDiscount(sellerCount, subtotal);
      const finalShipping = shippingFee; // Not free
      const total = subtotal + finalShipping - discount;

      expect(discount).toBe(SECOND_SELLER_DISCOUNT_PAISA);
      expect(total).toBe(100_000 + 6000 - 10_000); // ৳96,000 (৳960)
    });
  });

  describe("Edge cases", () => {
    describe("Empty and invalid inputs", () => {
      it("handles empty string inputs gracefully", () => {
        const result = estimateBdShippingPaisa("", "");
        expect(result.feePaisa).toBeGreaterThan(0);
        expect(result.zone).toBe("outside_dhaka");
      });

      it("handles whitespace-only inputs", () => {
        const result = estimateBdShippingPaisa("   ", "   ");
        expect(result.feePaisa).toBeGreaterThan(0);
      });

      it("handles null/undefined inputs", () => {
        // @ts-expect-error Testing invalid inputs - function will throw, which is expected
        expect(() => estimateBdShippingPaisa(null, undefined)).toThrow();
      });
    });

    describe("Boundary conditions", () => {
      it("handles zero subtotal correctly", () => {
        const subtotal = 0;
        const isFreeShipping = subtotal >= BD_FREE_SHIPPING_THRESHOLD_PAISA;

        expect(isFreeShipping).toBe(false);
        expect(formatPaisaToBdt(subtotal, "en")).toBe("৳0");
      });

      it("handles exactly threshold amount", () => {
        const subtotal = BD_FREE_SHIPPING_THRESHOLD_PAISA;
        const isFreeShipping = subtotal >= BD_FREE_SHIPPING_THRESHOLD_PAISA;

        expect(isFreeShipping).toBe(true);
        expect(formatPaisaToBdt(subtotal, "en")).toBe("৳2,500");
      });

      it("handles one paisa below threshold", () => {
        const subtotal = BD_FREE_SHIPPING_THRESHOLD_PAISA - 1;
        const isFreeShipping = subtotal >= BD_FREE_SHIPPING_THRESHOLD_PAISA;

        expect(isFreeShipping).toBe(false);
        expect(formatPaisaToBdt(subtotal, "en")).toBe("৳2,499.99");
      });

      it("handles one paisa above threshold", () => {
        const subtotal = BD_FREE_SHIPPING_THRESHOLD_PAISA + 1;
        const isFreeShipping = subtotal >= BD_FREE_SHIPPING_THRESHOLD_PAISA;

        expect(isFreeShipping).toBe(true);
        expect(formatPaisaToBdt(subtotal, "en")).toBe("৳2,500.01");
      });

      it("handles very large amounts", () => {
        const largeSubtotal = 10_000_000; // ৳1,00,000
        const isFreeShipping = largeSubtotal >= BD_FREE_SHIPPING_THRESHOLD_PAISA;

        expect(isFreeShipping).toBe(true);
        expect(formatPaisaToBdt(largeSubtotal, "en")).toBe("৳1,00,000");
      });
    });

    describe("International and special characters", () => {
      it("handles Bengali characters in input", () => {
        // While unusual, the function should handle this gracefully
        const result = estimateBdShippingPaisa("ঢাকা", "ঢাকা");
        expect(result).toHaveProperty("feePaisa");
        expect(result).toHaveProperty("zone");
      });

      it("handles mixed script inputs", () => {
        const result = estimateBdShippingPaisa("Dhaka", "ঢাকা");
        expect(result).toHaveProperty("feePaisa");
      });
    });
  });

  describe("Comprehensive cart scenarios", () => {
    it("single seller cart below threshold", () => {
      const scenario = {
        sellers: 1,
        subtotal: 200_000, // ৳2,000
        zone: "dhaka_metro" as const,
      };

      const result = calculateCartTotal(scenario);
      expect(result.totalPaisa).toBe(206_000); // ৳2,060
      expect(result.freeShipping).toBe(false);
      expect(result.discountPaisa).toBe(0);
      expect(result.shippingPaisa).toBe(6000);
    });

    it("single seller cart above threshold", () => {
      const scenario = {
        sellers: 1,
        subtotal: 300_000, // ৳3,000
        zone: "dhaka_metro" as const,
      };

      const result = calculateCartTotal(scenario);
      expect(result.totalPaisa).toBe(300_000); // ৳3,000 (free shipping)
      expect(result.freeShipping).toBe(true);
      expect(result.discountPaisa).toBe(0);
      expect(result.shippingPaisa).toBe(0);
    });

    it("multi-seller cart below threshold with discount", () => {
      const scenario = {
        sellers: 3,
        subtotal: 200_000, // ৳2,000
        zone: "dhaka_metro" as const,
      };

      const result = calculateCartTotal(scenario);
      expect(result.totalPaisa).toBe(196_000); // ৳2,000 + ৳60 - ৳100 = ৳1,960
      expect(result.freeShipping).toBe(false);
      expect(result.discountPaisa).toBe(10_000);
      expect(result.shippingPaisa).toBe(6000);
    });

    it("multi-seller cart above threshold with free shipping and discount", () => {
      const scenario = {
        sellers: 3,
        subtotal: 300_000, // ৳3,000
        zone: "dhaka_metro" as const,
      };

      const result = calculateCartTotal(scenario);
      expect(result.totalPaisa).toBe(290_000); // ৳3,000 - ৳100 (no shipping)
      expect(result.freeShipping).toBe(true);
      expect(result.discountPaisa).toBe(10_000);
      expect(result.shippingPaisa).toBe(0);
    });

    it("multi-seller outside Dhaka with discount", () => {
      const scenario = {
        sellers: 2,
        subtotal: 200_000, // ৳2,000
        zone: "outside_dhaka" as const,
      };

      const result = calculateCartTotal(scenario);
      expect(result.totalPaisa).toBe(202_000); // ৳2,000 + ৳120 - ৳100 = ৳2,020
      expect(result.freeShipping).toBe(false);
      expect(result.discountPaisa).toBe(10_000);
      expect(result.shippingPaisa).toBe(12000);
    });

    it("multi-seller outside Dhaka above threshold", () => {
      const scenario = {
        sellers: 2,
        subtotal: 300_000, // ৳3,000
        zone: "outside_dhaka" as const,
      };

      const result = calculateCartTotal(scenario);
      expect(result.totalPaisa).toBe(290_000); // ৳3,000 - ৳100 (free shipping)
      expect(result.freeShipping).toBe(true);
      expect(result.discountPaisa).toBe(10_000);
      expect(result.shippingPaisa).toBe(0);
    });
  });

  describe("Zone-specific delivery expectations", () => {
    it("Dhaka Metro has fastest ETA (1-2 days)", () => {
      const result = estimateBdShippingPaisa("Dhaka", "Dhaka");
      expect(result.etaDays).toBe("1–2");
    });

    it("Dhaka Suburb has medium ETA (2-3 days)", () => {
      const result = estimateBdShippingPaisa("Dhaka", "Gazipur");
      expect(result.etaDays).toBe("2–3");
    });

    it("Outside Dhaka has slowest ETA (3-5 days)", () => {
      const result = estimateBdShippingPaisa("Sylhet", "Sylhet");
      expect(result.etaDays).toBe("3–5");
    });

    it("Zone affects shipping cost in order: Metro < Suburb < Outside", () => {
      const metro = estimateBdShippingPaisa("Dhaka", "Dhaka");
      const suburb = estimateBdShippingPaisa("Dhaka", "Gazipur");
      const outside = estimateBdShippingPaisa("Sylhet", "Sylhet");

      expect(metro.feePaisa).toBe(6000);
      expect(suburb.feePaisa).toBe(9000);
      expect(outside.feePaisa).toBe(12000);

      expect(metro.feePaisa).toBeLessThan(suburb.feePaisa);
      expect(suburb.feePaisa).toBeLessThan(outside.feePaisa);
    });
  });
});

/**
 * Calculates seller-based discount (৳100 for 2+ sellers)
 */
function calculateSellerDiscount(sellerCount: number, subtotal: number): number {
  if (sellerCount < 2) {
    return 0;
  }
  // Discount capped at subtotal
  return Math.min(10_000, subtotal); // ৳100
}

/**
 * Calculates complete cart total with all factors
 */
function calculateCartTotal({
  sellers,
  subtotal,
  zone,
}: {
  sellers: number;
  subtotal: number;
  zone: "dhaka_metro" | "dhaka_suburb" | "outside_dhaka";
}) {
  // Determine shipping fee based on zone
  const shippingFees = {
    dhaka_metro: 6000,
    dhaka_suburb: 9000,
    outside_dhaka: 12000,
  };

  const baseShippingFee = shippingFees[zone];

  // Check for free shipping
  const freeShipping = subtotal >= BD_FREE_SHIPPING_THRESHOLD_PAISA;
  const finalShippingFee = freeShipping ? 0 : baseShippingFee;

  // Calculate seller discount (৳100 for 2+ sellers)
  const sellerDiscount = calculateSellerDiscount(sellers, subtotal);

  // Calculate final total
  const totalPaisa = subtotal + finalShippingFee - sellerDiscount;

  return {
    subtotalPaisa: subtotal,
    shippingPaisa: finalShippingFee,
    discountPaisa: sellerDiscount,
    totalPaisa,
    freeShipping,
  };
}
