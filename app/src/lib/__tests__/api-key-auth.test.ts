import { describe, expect, it } from "vitest";
import {
  extractBearerApiKey,
  hashApiKey,
  rfc9457Error,
  verifyApiKeyHash,
} from "../api-key-auth";

describe("api-key-auth", () => {
  describe("hashApiKey", () => {
    it("returns the deterministic SHA-256 hex digest", () => {
      expect(hashApiKey("")).toBe(
        "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
      );
      expect(hashApiKey("abc")).toBe(
        "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
      );
      expect(hashApiKey("haat_test_key_123")).toMatch(/^[0-9a-f]{64}$/);
      expect(hashApiKey("haat_test_key_123")).toBe(
        hashApiKey("haat_test_key_123")
      );
    });

    it("hashes different keys to different digests", () => {
      expect(hashApiKey("haat_test_a")).not.toBe(hashApiKey("haat_test_b"));
    });
  });

  describe("verifyApiKeyHash", () => {
    it("matches the correct raw key against its stored hash", () => {
      const rawKey = "haat_live_example_key_abcdef123456";
      const storedHash = hashApiKey(rawKey);

      expect(verifyApiKeyHash(rawKey, storedHash)).toBe(true);
      expect(verifyApiKeyHash(rawKey, storedHash.toUpperCase())).toBe(true);
    });

    it("rejects a mismatched raw key", () => {
      const storedHash = hashApiKey("haat_live_example_key_abcdef123456");

      expect(verifyApiKeyHash("haat_live_wrong_key", storedHash)).toBe(false);
      expect(verifyApiKeyHash("", storedHash)).toBe(false);
    });

    it("fails closed on malformed or wrong-length hashes", () => {
      const rawKey = "haat_test_key_123";

      expect(verifyApiKeyHash(rawKey, "")).toBe(false);
      expect(verifyApiKeyHash(rawKey, "not-a-hash")).toBe(false);
      expect(verifyApiKeyHash(rawKey, "z".repeat(64))).toBe(false);
      expect(verifyApiKeyHash(rawKey, "a".repeat(63))).toBe(false);
      expect(verifyApiKeyHash(rawKey, "a".repeat(65))).toBe(false);
      expect(verifyApiKeyHash(rawKey, hashApiKey(rawKey).slice(0, 62))).toBe(
        false
      );
    });
  });

  describe("extractBearerApiKey", () => {
    it("extracts a haat_ Bearer token", () => {
      expect(extractBearerApiKey("Bearer haat_test_abc123")).toBe(
        "haat_test_abc123"
      );
      expect(extractBearerApiKey("bearer haat_live_XYZ_789")).toBe(
        "haat_live_XYZ_789"
      );
      expect(extractBearerApiKey("  Bearer   haat_trimmed  ")).toBe(
        "haat_trimmed"
      );
    });

    it("returns null for missing or malformed headers", () => {
      expect(extractBearerApiKey(null)).toBeNull();
      expect(extractBearerApiKey("")).toBeNull();
      expect(extractBearerApiKey("Basic abc123")).toBeNull();
      expect(extractBearerApiKey("Bearer")).toBeNull();
      expect(extractBearerApiKey("Bearer ")).toBeNull();
      expect(extractBearerApiKey("Bearer one two")).toBeNull();
      expect(extractBearerApiKey("Token haat_test_abc")).toBeNull();
    });
  });

  describe("rfc9457Error", () => {
    it("returns a clean RFC 9457 Problem Details shape", () => {
      expect(rfc9457Error(400, "Bad Request", "district is required")).toEqual({
        type: "about:blank",
        title: "Bad Request",
        status: 400,
        detail: "district is required",
      });
    });

    it("omits detail when not provided or blank", () => {
      expect(rfc9457Error(404, "Not Found")).toEqual({
        type: "about:blank",
        title: "Not Found",
        status: 404,
      });
      expect(rfc9457Error(429, "Too Many Requests", "   ")).toEqual({
        type: "about:blank",
        title: "Too Many Requests",
        status: 429,
      });
    });
  });
});
