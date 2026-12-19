import { describe, it, expect } from "vitest";
import { verifyCronBearer } from "../cron-auth";

const SECRET = "cron-test-secret-0123456789";

describe("verifyCronBearer (cron-auth.ts)", () => {
  it("accepts a valid Bearer token", () => {
    expect(verifyCronBearer(`Bearer ${SECRET}`, SECRET)).toBe(true);
  });

  it("rejects a missing Authorization header", () => {
    expect(verifyCronBearer(null, SECRET)).toBe(false);
  });

  it("rejects a wrong token of the same or different length", () => {
    expect(verifyCronBearer("Bearer cron-test-secret-0123456780", SECRET)).toBe(false);
    expect(verifyCronBearer("Bearer shorter", SECRET)).toBe(false);
    expect(verifyCronBearer(`Bearer ${SECRET}extra`, SECRET)).toBe(false);
  });

  it("rejects malformed or non-Bearer prefixes", () => {
    expect(verifyCronBearer(`Basic ${SECRET}`, SECRET)).toBe(false);
    expect(verifyCronBearer(`Token ${SECRET}`, SECRET)).toBe(false);
    expect(verifyCronBearer(`Bearer`, SECRET)).toBe(false);
    expect(verifyCronBearer(`Bearer ${SECRET}`, SECRET)).toBe(true);
    expect(verifyCronBearer(`bearer ${SECRET}`, SECRET)).toBe(false);
    expect(verifyCronBearer("Bearer ", SECRET)).toBe(false);
  });

  it("rejects when the expected secret is missing, empty, or shorter than 16 chars", () => {
    expect(verifyCronBearer(`Bearer ${SECRET}`, undefined)).toBe(false);
    expect(verifyCronBearer(`Bearer ${SECRET}`, "")).toBe(false);
    expect(verifyCronBearer("Bearer short", "short")).toBe(false);
    expect(verifyCronBearer("Bearer 123456789012345", "123456789012345")).toBe(false);
    expect(verifyCronBearer("Bearer 1234567890123456", "1234567890123456")).toBe(true);
  });
});
