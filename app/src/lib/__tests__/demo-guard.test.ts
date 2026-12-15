import { describe, it, expect } from "vitest";
import { evaluateRuntimeSafety, assertSafeRuntimeMode } from "../demo-guard";

describe("Demo Guard Safety Evaluation (demo-guard.ts)", () => {
  it("is safe in standard production / non-demo mode", () => {
    const res = evaluateRuntimeSafety({ HAAT_DEMO_MODE: "production" });
    expect(res.safe).toBe(true);
    expect(res.isIsolatedDemo).toBe(false);
    expect(res.violation).toBeNull();
  });

  it("is safe in isolated sandbox mode with proper test keys and sandbox flags", () => {
    const res = evaluateRuntimeSafety({
      HAAT_DEMO_MODE: "isolated",
      VERCEL_ENV: "preview",
      STRIPE_SECRET_KEY: "sk_test_mock123",
      SSLCOMMERZ_SANDBOX: "true",
    });
    expect(res.safe).toBe(true);
    expect(res.isIsolatedDemo).toBe(true);
    expect(res.violation).toBeNull();
  });

  it("is unsafe if HAAT_DEMO_MODE=isolated is paired with VERCEL_ENV=production", () => {
    const res = evaluateRuntimeSafety({
      HAAT_DEMO_MODE: "isolated",
      VERCEL_ENV: "production",
      STRIPE_SECRET_KEY: "sk_test_mock123",
      SSLCOMMERZ_SANDBOX: "true",
    });
    expect(res.safe).toBe(false);
    expect(res.violation).toContain("VERCEL_ENV=production");
  });

  it("is unsafe if HAAT_DEMO_MODE=isolated is paired with live Stripe keys", () => {
    const syntheticLiveKey = ["sk", "live", "synthetic000"].join("_");
    const res = evaluateRuntimeSafety({
      HAAT_DEMO_MODE: "isolated",
      VERCEL_ENV: "preview",
      STRIPE_SECRET_KEY: syntheticLiveKey,
      SSLCOMMERZ_SANDBOX: "true",
    });
    expect(res.safe).toBe(false);
    expect(res.violation).toContain("live Stripe keys");
  });

  it("is unsafe if HAAT_DEMO_MODE=isolated is paired with SSLCOMMERZ_SANDBOX=false", () => {
    const res = evaluateRuntimeSafety({
      HAAT_DEMO_MODE: "isolated",
      VERCEL_ENV: "preview",
      STRIPE_SECRET_KEY: "sk_test_mock123",
      SSLCOMMERZ_SANDBOX: "false",
    });
    expect(res.safe).toBe(false);
    expect(res.violation).toContain("SSLCOMMERZ_SANDBOX=false");
  });

  it("assertSafeRuntimeMode throws when unsafe", () => {
    expect(() =>
      assertSafeRuntimeMode({
        HAAT_DEMO_MODE: "isolated",
        VERCEL_ENV: "production",
      })
    ).toThrow();
  });
});
