#!/usr/bin/env node
/**
 * SEC-04: Zero-dependency HTTP Security Headers & TLS Verification Script
 * Usage:
 *   node scripts/security/check-headers.mjs https://your-haat-app.vercel.app
 *
 * Exits 0 if all required security headers pass, non-zero otherwise.
 */

const target = process.argv[2];
if (!target) {
  console.error("Usage: node scripts/security/check-headers.mjs <https-url>");
  process.exit(2);
}

let url;
try {
  url = new URL(target);
} catch {
  console.error(`Invalid URL: ${target}`);
  process.exit(2);
}

const checks = [
  {
    name: "HTTPS scheme",
    test: () => url.protocol === "https:",
    detail: `scheme=${url.protocol}`,
  },
  {
    name: "Strict-Transport-Security (HSTS)",
    test: (h) => {
      const v = h.get("strict-transport-security") || "";
      return /max-age=\d{7,}/i.test(v);
    },
    detail: (h) => h.get("strict-transport-security") || "(missing)",
  },
  {
    name: "Content-Security-Policy (CSP present & no unsafe-eval)",
    test: (h) => {
      const v = h.get("content-security-policy") || "";
      return v.length > 0 && !v.includes("unsafe-eval") && v.includes("default-src");
    },
    detail: (h) => (h.get("content-security-policy") || "(missing)").slice(0, 120),
  },
  {
    name: "X-Content-Type-Options: nosniff",
    test: (h) => (h.get("x-content-type-options") || "").toLowerCase() === "nosniff",
    detail: (h) => h.get("x-content-type-options") || "(missing)",
  },
  {
    name: "X-Frame-Options: DENY or SAMEORIGIN",
    test: (h) => /^(deny|sameorigin)$/i.test((h.get("x-frame-options") || "").trim()),
    detail: (h) => h.get("x-frame-options") || "(missing)",
  },
  {
    name: "Referrer-Policy",
    test: (h) => /strict-origin|no-referrer/i.test(h.get("referrer-policy") || ""),
    detail: (h) => h.get("referrer-policy") || "(missing)",
  },
  {
    name: "Permissions-Policy",
    test: (h) => Boolean(h.get("permissions-policy")),
    detail: (h) => h.get("permissions-policy") || "(missing)",
  },
  {
    name: "No X-Powered-By leakage",
    test: (h) => !h.get("x-powered-by"),
    detail: (h) => h.get("x-powered-by") || "(absent - good)",
  },
];

async function main() {
  const res = await fetch(url, { redirect: "follow" });
  console.log(`Checked ${res.url} -> HTTP ${res.status}\n`);

  let failed = 0;
  for (const c of checks) {
    const ok = c.test(res.headers);
    const info = typeof c.detail === "function" ? c.detail(res.headers) : c.detail;
    console.log(`${ok ? "PASS" : "FAIL"} | ${c.name} -> ${info}`);
    if (!ok) failed++;
  }

  console.log(`\nSummary: ${checks.length - failed}/${checks.length} security header checks passed.`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error("Header check error:", err.message);
  process.exit(1);
});
