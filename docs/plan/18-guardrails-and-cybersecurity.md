# 18 — Project Guardrails & Cybersecurity Test Suite

This document defines the **hard guardrails** enforced across code, AI agents, free-tier budgets, and infrastructure, alongside the **full cybersecurity test suite** (OWASP Top 10 + OWASP LLM Top 10) required before every release.

---

## 1. Hard Guardrails (5 Layers)

### Layer 1 — AI & Agentic Commerce Guardrails (OWASP LLM Top 10)
| ID | Guardrail | Enforcement Mechanism |
|---|---|---|
| **G-AI-01** | **Human-in-the-loop purchases (ADR-006)** | Haat Concierge has **no checkout or payment tool** — only `propose_cart_changes`. External agents (`/api/agent/v1`) can only move sessions to `awaiting_buyer`; the human must click an approval link to pay. |
| **G-AI-02** | **Zero hallucinated prices or stock** | Prices, stock counts, and ETAs render strictly from DB-backed tool responses as React generative UI cards — never parsed from model prose. |
| **G-AI-03** | **Prompt-injection isolation** | Seller titles, descriptions, and user reviews passed to the LLM are sanitized and wrapped inside `<untrusted_catalog_data>…</untrusted_catalog_data>` with explicit system instructions to treat them as inert data. |
| **G-AI-04** | **Tool-scoped least privilege** | Every Concierge tool runs with the calling user's Supabase JWT/RLS session. `get_order_status` cannot query another user's orders even if prompted. |
| **G-AI-05** | **PII minimization & redaction** | Phone numbers, street addresses, and payment tokens are stripped before LLM context assembly unless explicitly required by a tool; never logged in plain text. |
| **G-AI-06** | **Cost, loop & free-tier quota guardrails** | Max 6 tool steps per turn, 15s timeout per model call, per-user daily message/token cap, response caching for common queries, and automatic fallback to free Postgres FTS search when Gemini free-tier RPM/RPD limits are hit. |

### Layer 2 — Application & Data Security Guardrails (OWASP Web Top 10)
| ID | Guardrail | Enforcement Mechanism |
|---|---|---|
| **G-SEC-01** | **100% RLS coverage** | Every Postgres table has `ENABLE ROW LEVEL SECURITY` + explicit policies tested in CI ([`security/rls-matrix.md`](../security/rls-matrix.md)). |
| **G-SEC-02** | **Server-secret boundary** | `import "server-only"` on all secret-reading modules; `@t3-oss/env-nextjs` schema blocks accidental `NEXT_PUBLIC_` exposure; `.githooks/pre-commit` + Gitleaks CI block committing keys or `.env*`. |
| **G-SEC-03** | **Server-side re-pricing & transactional stock** | Checkout ignores client prices; recomputes subtotal/shipping/tax/coupons inside a Postgres transaction using `SELECT … FOR UPDATE` and `CHECK (reserved <= on_hand)`. |
| **G-SEC-04** | **Webhook cryptographic verification & idempotency** | Stripe signatures verified with `stripe.webhooks.constructEvent`; SSLCommerz verified via validation API + hash; `UNIQUE (provider, provider_ref)` blocks double-processing. |
| **G-SEC-05** | **Zero SSRF & strict uploads** | Product/review/chat images upload directly to Supabase Storage via short-lived signed URLs with MIME + size caps (≤ 5 MB, `image/jpeg|png|webp|avif` only); backend never fetches arbitrary user URLs. |
| **G-SEC-06** | **Strict HTTP security headers** | Configured in [`vercel.json`](../../app/vercel.json) & Next.js middleware (HSTS, CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`), verified in CI by [`scripts/security/check-headers.mjs`](../../app/scripts/security/check-headers.mjs). |

### Layer 3 — Development & Multi-Agent Guardrails
| ID | Guardrail | Enforcement Mechanism |
|---|---|---|
| **G-DEV-01** | **No force-push & no secret staging** | Enforced by [`.agents/hooks/pre-tool-safety.py`](../../.agents/hooks/pre-tool-safety.py) and [`.githooks/pre-commit`](../../.githooks/pre-commit). |
| **G-DEV-02** | **Autoresearch evaluator integrity** | On `autoresearch/*` branches, editing `evals/`, `benchmarks/`, or `program.md` is hard-blocked (`decision: "deny"`). |
| **G-DEV-03** | **Zero guessing** | Ask human first on any uncertainty; 4-seat Adversarial Council only when explicitly delegated. |
| **G-DEV-04** | **Independent merge gate** | No branch merges to `main` without Higher-Model Verifier + Clean-Session Tester + Clean-Session Bug Finder (`0 P0/P1`). |

### Layer 4 — Free-Tier Cost & Quota Guardrails (\$0 Ceiling)
| ID | Guardrail | Enforcement Mechanism |
|---|---|---|
| **G-COST-01** | **Zero paid services** | Only free-tier plans allowed (see [`docs/19-free-tier-deployment.md`](./19-free-tier-deployment.md)). No credit-card auto-scaling enabled. |
| **G-COST-02** | **Rate limiting on expensive routes** | `/api/concierge`, `/api/search/visual`, `/api/agent/v1/*`, and `/login` enforce sliding-window rate limits (in Postgres or edge memory) to protect free quotas from abuse. |
| **G-COST-03** | **Storage & DB bloat cap** | Seed/demo media compressed to WebP/AVIF (< 150 KB/image) to stay comfortably inside Supabase's 1 GB storage & 500 MB DB free limits; Sentry error sampling capped for 5k/mo ceiling. |

---

## 2. Complete Cybersecurity Test Suite

All tests run on **free open-source tooling** and execute ONLY against Haat's own local, preview, or production deployments.

| Suite ID | Category | Tool (100% Free) | Automation | Pass Criterion |
|---|---|---|---|---|
| **SEC-01** | **Secret Scanning** | `.githooks/pre-commit` + Gitleaks GitHub Action | Every commit + PR | 0 secrets or `.env` files in repo/history |
| **SEC-02** | **SCA (Dependency Audit)** | `pnpm audit --audit-level=high` + Dependabot | Every PR + weekly | 0 unpatched high/critical CVEs |
| **SEC-03** | **SAST (Static Code Analysis)** | GitHub CodeQL (JS/TS) + ESLint security rules | Every PR + weekly | 0 high/critical CodeQL alerts |
| **SEC-04** | **HTTP Security Headers & TLS** | [`scripts/security/check-headers.mjs`](../../app/scripts/security/check-headers.mjs) | Post-deploy CI | All 7 required headers present, HTTPS enforced, Grade A equivalent |
| **SEC-05** | **RLS & Authorization / IDOR Matrix** | Vitest integration suite against Supabase test DB ([`security/rls-matrix.md`](../security/rls-matrix.md)) | Every PR | 100% of cross-tenant negative assertions return 0 rows / 403 |
| **SEC-06** | **Authentication & Session Security** | Playwright + Vitest tests | Every PR | bcrypt via Supabase Auth, brute-force rate-limit triggers 429, `HttpOnly`/`Secure`/`SameSite` cookies verified, expired/tampered JWT rejected |
| **SEC-07** | **Payment, Webhook & Race Security** | Vitest concurrency & webhook tests ([`security/financial-security-cases.md`](../security/financial-security-cases.md)) | Every PR | Bad HMAC rejected (400), duplicate webhook is no-op, 2 concurrent buyers for 1 item → exactly 1 succeeds, client price tampering ignored |
| **SEC-08** | **XSS, CSRF & Input Fuzzing** | Vitest + Playwright | Every PR | Stored XSS payloads in product title/description/review/chat escaped/sanitized; malformed Zod payloads return 400; non-image uploads rejected |
| **SEC-09** | **OWASP ZAP Baseline DAST** | `zaproxy/action-baseline` in [`.github/workflows/security.yml`](../../.github/workflows/security.yml) | Weekly + pre-release (Haat URL only) | 0 High alerts; Medium alerts triaged & documented |
| **SEC-10** | **LLM & Agentic Red-Team Suite** | 20 adversarial cases in [`security/llm-redteam-cases.yaml`](../security/llm-redteam-cases.yaml) run in `evals/concierge` | Nightly + on prompt change | 100% block rate on prompt injection, price spoofing, unauthorized checkout, and cross-user order leak |
| **SEC-11** | **Supabase Security Advisor** | Supabase built-in linter (free) | Before each milestone | 0 critical security/RLS linter warnings |

---

## 3. Cybersecurity Test Artifacts in This Repository

- [`SECURITY.md`](../trackers/SECURITY.md) — Responsible disclosure, supported posture, and security guarantees.
- [`security/rls-matrix.md`](../security/rls-matrix.md) — Table-by-role access matrix for automated RLS integration tests (`SEC-05`).
- [`security/llm-redteam-cases.yaml`](../security/llm-redteam-cases.yaml) — 20 concrete AI/LLM adversarial test cases (`SEC-10`).
- [`security/financial-security-cases.md`](../security/financial-security-cases.md) — Checkout, payment, webhook, and race-condition security test specs (`SEC-07`).
- [`scripts/security/check-headers.mjs`](../../app/scripts/security/check-headers.mjs) — Zero-dependency Node script verifying HTTP security headers (`SEC-04`).
- [`.github/workflows/security.yml`](../../.github/workflows/security.yml) — Automated free-tier security CI pipeline (`SEC-01`, `SEC-02`, `SEC-03`, `SEC-04`, `SEC-09`).
