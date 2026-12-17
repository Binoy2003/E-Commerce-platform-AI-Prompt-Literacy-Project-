import { describe, it, expect } from "vitest";
import {
  toBengaliDigits,
  formatPaisaToBdt,
  normalizeBdPhone,
  isValidBdPhone,
  estimateBdShippingPaisa,
} from "../format";

describe("Bangladesh Formatting & Utilities (format.ts)", () => {
  describe("toBengaliDigits", () => {
    it("converts ASCII digits to Bengali digits", () => {
      expect(toBengaliDigits("0123456789")).toBe("০১২৩৪৫৬৭৮৯");
    });

    it("leaves non-digit characters unchanged", () => {
      expect(toBengaliDigits("৳1,250.50")).toBe("৳১,২৫০.৫০"); // digits converted, symbols unchanged
      expect(toBengaliDigits("abc def")).toBe("abc def");
    });

    it("handles empty string", () => {
      expect(toBengaliDigits("")).toBe("");
    });

    it("handles mixed content correctly", () => {
      expect(toBengaliDigits("Price: ৳2,900 for 5 items")).toBe(
        "Price: ৳২,৯০০ for ৫ items"
      ); // all digits converted
    });

    it("handles negative numbers correctly", () => {
      expect(toBengaliDigits("-12345")).toBe("-১২৩৪৫");
    });
  });

  describe("formatPaisaToBdt", () => {
    it("formats whole Taka correctly in English, omitting .00 and using South Asian grouping", () => {
      expect(formatPaisaToBdt(290000, "en")).toBe("৳2,900");
      expect(formatPaisaToBdt(12500000, "en")).toBe("৳1,25,000");
    });

    it("formats fractional paisa correctly", () => {
      expect(formatPaisaToBdt(290050, "en")).toBe("৳2,900.50");
    });

    it("formats in Bengali correctly when locale is 'bn'", () => {
      expect(formatPaisaToBdt(290000, "bn")).toBe("৳২,৯০০");
      expect(formatPaisaToBdt(12500000, "bn")).toBe("৳১,২৫,০০০");
    });

    it("handles zero", () => {
      expect(formatPaisaToBdt(0, "en")).toBe("৳0");
      expect(formatPaisaToBdt(0, "bn")).toBe("৳০");
    });

    it("handles negative amounts", () => {
      expect(formatPaisaToBdt(-1500, "en")).toBe("-৳15");
      expect(formatPaisaToBdt(-15050, "en")).toBe("-৳150.50");
    });

    it("handles fractional paisa input (rounding)", () => {
      expect(formatPaisaToBdt(1500.7, "en")).toBe("৳15.01"); // round(1500.7) = 1501 paisa
      expect(formatPaisaToBdt(1500.2, "en")).toBe("৳15");
    });

    it("throws on non-finite values", () => {
      expect(() => formatPaisaToBdt(NaN, "en")).toThrow(RangeError);
      expect(() => formatPaisaToBdt(Infinity, "en")).toThrow(RangeError);
      expect(() => formatPaisaToBdt(-Infinity, "en")).toThrow(RangeError);
    });

    it("handles large amounts correctly", () => {
      expect(formatPaisaToBdt(10000000000, "en")).toBe("৳10,00,00,000");
      expect(formatPaisaToBdt(10000000000, "bn")).toBe("৳১০,০০,০০,০০০");
    });
  });

  describe("Phone validation and normalization", () => {
    it("normalizes valid BD phone numbers", () => {
      expect(normalizeBdPhone("01712345678")).toBe("+8801712345678");
      expect(normalizeBdPhone("+8801812345678")).toBe("+8801812345678");
      expect(normalizeBdPhone(" 01912-345678 ")).toBe("+8801912345678");
    });

    it("validates valid BD phone numbers", () => {
      expect(isValidBdPhone("01712345678")).toBe(true);
      expect(isValidBdPhone("+8801812345678")).toBe(true);
    });

    it("rejects invalid BD phone numbers", () => {
      expect(isValidBdPhone("01212345678")).toBe(false); // 012 is invalid operator prefix
      expect(isValidBdPhone("0171234567")).toBe(false); // too short
      expect(isValidBdPhone("abc01712345678")).toBe(false);
      expect(normalizeBdPhone("01112345678")).toBe(null);
    });

    it("handles edge cases: empty, whitespace, special chars", () => {
      expect(normalizeBdPhone("")).toBe(null);
      expect(normalizeBdPhone("   ")).toBe(null);
      expect(normalizeBdPhone("(+880) 171-234-5678")).toBe("+8801712345678");
      expect(normalizeBdPhone("017.123.45678")).toBe(null); // dots not handled by regex
    });

    it("rejects numbers with wrong prefix lengths", () => {
      expect(isValidBdPhone("017123456789")).toBe(false); // too long
      expect(isValidBdPhone("0171234567")).toBe(false); // too short
    });

    it("rejects landline and non-mobile prefixes", () => {
      expect(isValidBdPhone("023123456")).toBe(false); // landline
      expect(isValidBdPhone("01012345678")).toBe(false); // 010 invalid
      expect(isValidBdPhone("01112345678")).toBe(false); // 011 invalid
    });
  });

  describe("estimateBdShippingPaisa", () => {
    it("estimates Dhaka Metro shipping correctly (৳60 / 6000 paisa)", () => {
      const result = estimateBdShippingPaisa("Dhaka", "Dhaka");
      expect(result.feePaisa).toBe(6000);
      expect(result.zone).toBe("dhaka_metro");
      expect(result.etaDays).toBe("1–2");
    });

    it("estimates Gazipur suburb shipping correctly (৳90 / 9000 paisa)", () => {
      const result = estimateBdShippingPaisa("Dhaka", "Gazipur");
      expect(result.feePaisa).toBe(9000);
      expect(result.zone).toBe("dhaka_suburb");
      expect(result.etaDays).toBe("2–3");
    });

    it("estimates outside Dhaka shipping correctly (৳120 / 12000 paisa)", () => {
      const result = estimateBdShippingPaisa("Sylhet", "Sylhet");
      expect(result.feePaisa).toBe(12000);
      expect(result.zone).toBe("outside_dhaka");
      expect(result.etaDays).toBe("3–5");
    });

    it("treats upazila savar/keraniganj as suburb within Dhaka district", () => {
      expect(estimateBdShippingPaisa("Dhaka", "Dhaka", "Savar").zone).toBe(
        "dhaka_suburb"
      );
      expect(estimateBdShippingPaisa("Dhaka", "Dhaka", "Keraniganj").zone).toBe(
        "dhaka_suburb"
      );
      expect(estimateBdShippingPaisa("Dhaka", "Dhaka", "SAVAR").zone).toBe(
        "dhaka_suburb"
      ); // case insensitive
    });

    it("treats Gazipur/Narayanganj/Munshiganj as Dhaka suburbs", () => {
      expect(estimateBdShippingPaisa("Dhaka", "Gazipur").zone).toBe(
        "dhaka_suburb"
      );
      expect(estimateBdShippingPaisa("Dhaka", "narayanganj").zone).toBe(
        "dhaka_suburb"
      );
      expect(estimateBdShippingPaisa("Dhaka", "MUNSHIGANJ").zone).toBe(
        "dhaka_suburb"
      );
    });

    it("handles whitespace and case insensitivity", () => {
      const result = estimateBdShippingPaisa("  dhaka  ", "  Dhaka  ");
      expect(result.feePaisa).toBe(6000);
      expect(result.zone).toBe("dhaka_metro");
    });

    it("falls back to outside_dhaka when zone not matched", () => {
      expect(estimateBdShippingPaisa("Rajshahi", "Rajshahi").zone).toBe(
        "outside_dhaka"
      );
    });

    it("handles empty upazila gracefully", () => {
      expect(estimateBdShippingPaisa("Dhaka", "Dhaka", "").zone).toBe(
        "dhaka_metro"
      );
      expect(estimateBdShippingPaisa("Dhaka", "Dhaka", undefined as any).zone).toBe(
        "dhaka_metro"
      );
    });
  });
});
