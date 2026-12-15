# Security Policy — Haat E-Commerce Platform

## Security Posture & Guardrails

Haat enforces defense-in-depth security tailored for multi-vendor e-commerce and agentic AI (full details in [`docs/18-guardrails-and-cybersecurity.md`](../plan/18-guardrails-and-cybersecurity.md)):

- **Authentication & Passwords:** Managed by Supabase Auth (`bcrypt` password hashing, email verification, secure `HttpOnly`/`SameSite=Lax` cookies, HTTPS/HSTS everywhere).
- **Authorization:** Row-Level Security (RLS) enabled on **100% of Postgres tables** with automated cross-tenant negative integration tests ([`security/rls-matrix.md`](../security/rls-matrix.md)).
- **Payments:** Zero raw card data touches Haat servers (Stripe hosted Checkout/Elements in test mode + SSLCommerz sandbox). All webhooks verify cryptographic signatures and enforce idempotency.
- **AI Safety (OWASP LLM Top 10):** Strict human-in-the-loop (AI Concierge and external agents cannot trigger payment without explicit user approval), untrusted-content prompt-injection delimiters, DB-backed price cards (zero hallucinated pricing), and 20 automated LLM red-team test cases ([`security/llm-redteam-cases.yaml`](../security/llm-redteam-cases.yaml)).
- **Automated Scanning:** Pre-commit secret scanning (`.githooks/pre-commit`), Gitleaks, `pnpm audit`, GitHub CodeQL, Dependabot, HTTP header verification (`scripts/security/check-headers.mjs`), and OWASP ZAP Baseline scans strictly against Haat's own deployments.

## Reporting a Vulnerability

If you discover a security issue in this academic repository:
1. **Do not** open a public issue with exploit details or leaked credentials.
2. Report privately via GitHub Security Advisories on this repository or email `shahriarhasantasin85@gmail.com` with reproduction steps.
3. All payment keys in this project are **test/sandbox mode only** — real payment credentials must never be added to this repository.
