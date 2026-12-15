import { describe, it, expect } from "vitest";
import {
  formatPaisaToBdt,
  normalizeBdPhone,
  isValidBdPhone,
  estimateBdShippingPaisa,
} from "../format";

describe("Bangladesh Formatting & Utilities (format.ts)", () => {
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
  });
});
