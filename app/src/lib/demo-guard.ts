import "server-only";

export interface RuntimeSafetyEnv {
  [key: string]: string | undefined;
  HAAT_DEMO_MODE?: string;
  VERCEL_ENV?: string;
  STRIPE_SECRET_KEY?: string;
  SSLCOMMERZ_SANDBOX?: string;
}

/**
 * ADR-008 / DEC-001 Fail-Closed Demo Guard:
 * Crashes hard if `HAAT_DEMO_MODE=isolated` is ever paired with production deployment
 * or live payment keys, preventing any chance of demo persona bypasses in production.
 */
export function evaluateRuntimeSafety(e: RuntimeSafetyEnv = process.env): {
  safe: boolean;
  isIsolatedDemo: boolean;
  violation: string | null;
} {
  const isIsolatedDemo = e.HAAT_DEMO_MODE === "isolated";
  if (!isIsolatedDemo) {
    return { safe: true, isIsolatedDemo: false, violation: null };
  }

  if (e.VERCEL_ENV === "production") {
    return {
      safe: false,
      isIsolatedDemo: true,
      violation: "FATAL: HAAT_DEMO_MODE=isolated is forbidden when VERCEL_ENV=production.",
    };
  }

  if (e.STRIPE_SECRET_KEY?.startsWith("sk_live_")) {
    return {
      safe: false,
      isIsolatedDemo: true,
      violation: "FATAL: HAAT_DEMO_MODE=isolated is forbidden with live Stripe keys (sk_live_*).",
    };
  }

  if (e.SSLCOMMERZ_SANDBOX === "false") {
    return {
      safe: false,
      isIsolatedDemo: true,
      violation: "FATAL: HAAT_DEMO_MODE=isolated is forbidden when SSLCOMMERZ_SANDBOX=false.",
    };
  }

  return { safe: true, isIsolatedDemo: true, violation: null };
}

export function assertSafeRuntimeMode(e: RuntimeSafetyEnv = process.env): boolean {
  const result = evaluateRuntimeSafety(e);
  if (!result.safe) {
    console.error(`[haat-security-guard] ${result.violation}`);
    if (process.env.NODE_ENV !== "test") {
      process.exit(1);
    }
    throw new Error(result.violation ?? "Unsafe runtime mode");
  }
  return result.isIsolatedDemo;
}
