import { describe, it, expect } from "vitest";
import {
  evaluateRuntimeSafety,
  assertSafeRuntimeMode,
  getValidatedAuthSecret,
} from "../demo-guard";

describe("Demo Guard & Production Secret Enforcement (demo-guard.ts)", () => {
  it("is safe in standard production mode with strong >= 32 char AUTH_SECRET", () => {
    const res = evaluateRuntimeSafety({
      NODE_ENV: "production",
      HAAT_DEMO_MODE: "standard",
      AUTH_SECRET: "a9f8e7d6c5b4a3928172635445362718a9f8e7d6c5b4",
    });
    expect(res.safe).toBe(true);
    expect(res.isIsolatedDemo).toBe(false);
    expect(res.violation).toBeNull();
  });

  it("blocks standard production mode when AUTH_SECRET is missing or placeholder (P0-1)", () => {
    const missing = evaluateRuntimeSafety({
      NODE_ENV: "production",
      HAAT_DEMO_MODE: "standard",
    });
    expect(missing.safe).toBe(false);
    expect(missing.violation).toContain("AUTH_SECRET");

    expect(() =>
      getValidatedAuthSecret({
        NODE_ENV: "production",
        HAAT_DEMO_MODE: "standard",
        AUTH_SECRET: "haat-local-dev-secret-change-in-production-32b",
      })
    ).toThrow(/AUTH_SECRET/i);
  });

  it("is safe in isolated local Docker mode when loopback + HAAT_ALLOW_LOCAL_DEMO=true", () => {
    const res = evaluateRuntimeSafety({
      NODE_ENV: "production",
      HAAT_DEMO_MODE: "isolated",
      HAAT_ALLOW_LOCAL_DEMO: "true",
      NEXT_PUBLIC_APP_URL: "http://localhost:3005",
      STRIPE_SECRET_KEY: "sk_test_mock123",
      SSLCOMMERZ_SANDBOX: "true",
    });
    expect(res.safe).toBe(true);
    expect(res.isIsolatedDemo).toBe(true);
  });

  it("blocks isolated mode on VERCEL_ENV=production or VERCEL_ENV=preview (P0-2)", () => {
    expect(
      evaluateRuntimeSafety({
        HAAT_DEMO_MODE: "isolated",
        VERCEL_ENV: "production",
      }).safe
    ).toBe(false);

    expect(
      evaluateRuntimeSafety({
        HAAT_DEMO_MODE: "isolated",
        VERCEL_ENV: "preview",
      }).safe
    ).toBe(false);
  });

  it("blocks isolated mode on non-loopback public URL or NODE_ENV=production without opt-in (P0-2)", () => {
    expect(
      evaluateRuntimeSafety({
        HAAT_DEMO_MODE: "isolated",
        HAAT_ALLOW_LOCAL_DEMO: "true",
        NEXT_PUBLIC_APP_URL: "https://haat.example.com",
      }).safe
    ).toBe(false);

    expect(
      evaluateRuntimeSafety({
        NODE_ENV: "production",
        HAAT_DEMO_MODE: "isolated",
        NEXT_PUBLIC_APP_URL: "http://localhost:3000",
      }).safe
    ).toBe(false);
  });

  it("blocks isolated mode with live Stripe keys or SSLCOMMERZ_SANDBOX=false", () => {
    const syntheticLiveKey = ["sk", "live", "synthetic000"].join("_");
    expect(
      evaluateRuntimeSafety({
        HAAT_DEMO_MODE: "isolated",
        STRIPE_SECRET_KEY: syntheticLiveKey,
        SSLCOMMERZ_SANDBOX: "true",
      }).safe
    ).toBe(false);

    expect(
      evaluateRuntimeSafety({
        HAAT_DEMO_MODE: "isolated",
        SSLCOMMERZ_SANDBOX: "false",
      }).safe
    ).toBe(false);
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
