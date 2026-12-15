import "server-only";

export interface RuntimeSafetyEnv {
  [key: string]: string | undefined;
  NODE_ENV?: string;
  HAAT_DEMO_MODE?: string;
  HAAT_ALLOW_LOCAL_DEMO?: string;
  NEXT_PUBLIC_APP_URL?: string;
  VERCEL_ENV?: string;
  STRIPE_SECRET_KEY?: string;
  SSLCOMMERZ_SANDBOX?: string;
  AUTH_SECRET?: string;
  SKIP_ENV_VALIDATION?: string;
}

const KNOWN_INSECURE_SECRETS = new Set([
  "change_me_32_byte_random_hex",
  "haat-local-dev-secret-change-in-prod",
  "haat-local-dev-secret-change-in-production-32b",
  "haat-isolated-demo-secret-do-not-use-in-prod",
]);

function isLoopbackUrl(raw?: string): boolean {
  if (!raw) return true;
  try {
    const parsed = new URL(raw);
    return parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

/**
 * ADR-008 / DEC-001 Fail-Closed Demo & Secret Guard:
 * 1. Forbids `HAAT_DEMO_MODE=isolated` on Vercel production/preview, live Stripe keys,
 *    non-sandbox SSLCommerz, non-loopback URLs, or NODE_ENV=production without explicit
 *    `HAAT_ALLOW_LOCAL_DEMO=true`.
 * 2. Forbids weak/missing/placeholder `AUTH_SECRET` in standard production mode.
 */
export function evaluateRuntimeSafety(e: RuntimeSafetyEnv = process.env): {
  safe: boolean;
  isIsolatedDemo: boolean;
  violation: string | null;
} {
  const isIsolatedDemo = e.HAAT_DEMO_MODE === "isolated";
  const skipBuildValidation =
    e.SKIP_ENV_VALIDATION === "1" || e.SKIP_ENV_VALIDATION === "true";

  if (!isIsolatedDemo) {
    if (!skipBuildValidation && e.NODE_ENV === "production") {
      const secret = (e.AUTH_SECRET ?? "").trim();
      if (secret.length < 32 || KNOWN_INSECURE_SECRETS.has(secret.toLowerCase())) {
        return {
          safe: false,
          isIsolatedDemo: false,
          violation:
            "FATAL: Production requires a strong non-placeholder AUTH_SECRET (>= 32 chars).",
        };
      }
    }
    return { safe: true, isIsolatedDemo: false, violation: null };
  }

  if (e.VERCEL_ENV === "production" || e.VERCEL_ENV === "preview") {
    return {
      safe: false,
      isIsolatedDemo: true,
      violation: `FATAL: HAAT_DEMO_MODE=isolated is forbidden when VERCEL_ENV=${e.VERCEL_ENV}.`,
    };
  }

  if (e.STRIPE_SECRET_KEY?.startsWith("sk_live_")) {
    return {
      safe: false,
      isIsolatedDemo: true,
      violation:
        "FATAL: HAAT_DEMO_MODE=isolated is forbidden with live Stripe keys (sk_live_*).",
    };
  }

  if (e.SSLCOMMERZ_SANDBOX === "false") {
    return {
      safe: false,
      isIsolatedDemo: true,
      violation:
        "FATAL: HAAT_DEMO_MODE=isolated is forbidden when SSLCOMMERZ_SANDBOX=false.",
    };
  }

  if (!skipBuildValidation && !isLoopbackUrl(e.NEXT_PUBLIC_APP_URL)) {
    return {
      safe: false,
      isIsolatedDemo: true,
      violation:
        "FATAL: HAAT_DEMO_MODE=isolated may only run on loopback URLs (localhost / 127.0.0.1).",
    };
  }

  if (
    !skipBuildValidation &&
    e.NODE_ENV === "production" &&
    e.HAAT_ALLOW_LOCAL_DEMO !== "true"
  ) {
    return {
      safe: false,
      isIsolatedDemo: true,
      violation:
        "FATAL: HAAT_DEMO_MODE=isolated in NODE_ENV=production requires explicit HAAT_ALLOW_LOCAL_DEMO=true.",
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

export function getValidatedAuthSecret(e: RuntimeSafetyEnv = process.env): string {
  const isIsolatedDemo = assertSafeRuntimeMode(e);
  const configured = (e.AUTH_SECRET ?? "").trim();

  if (configured.length >= 32) {
    if (
      !isIsolatedDemo &&
      e.NODE_ENV === "production" &&
      KNOWN_INSECURE_SECRETS.has(configured.toLowerCase())
    ) {
      throw new Error("FATAL: Refusing placeholder AUTH_SECRET in production.");
    }
    return configured;
  }

  if (
    isIsolatedDemo ||
    e.NODE_ENV !== "production" ||
    e.SKIP_ENV_VALIDATION === "1" ||
    e.SKIP_ENV_VALIDATION === "true"
  ) {
    return configured || "haat-isolated-demo-ephemeral-secret-32b-local";
  }

  throw new Error(
    "FATAL: AUTH_SECRET (>= 32 characters) must be configured in production."
  );
}
