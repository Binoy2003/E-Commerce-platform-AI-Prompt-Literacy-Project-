# DEC-001: Full Plan Evaluation, Stakeholder UX Fixes & Pull-and-Run Docker Architecture

- **Date:** 2026-12-15
- **Triggered by:** User prompt `P-013` explicitly delegating full plan gap-audit, multi-stakeholder UX review, and 100% portable Docker architecture to the Adversarial Decision Council.
- **Council Seats (4 Brand-New Clean Sessions, `pro` model tier):**
  - **Seat 1 (Proposal A) — Systems Architect** (`3d441766`)
  - **Seat 2 (Proposal B) — Devil's Advocate / Hostile Skeptic** (`376cc69e`)
  - **Seat 3 (Proposal C) — Pragmatist / Product & UX Lead** (`405d5a45`)
  - **Seat 4 (Proposal D) — Security & Reliability Critic** (`fb94d6cc`)
- **Orchestrator & Synthesizer:** Gemini 4 Neon (XHigh)

---

## 1. Questions Evaluated

1. **Zero "Works on My Machine" Docker Portability:** How do we make Haat 100% runnable immediately upon pulling a Docker image (`docker pull` + run / `docker compose up`) with zero external SaaS setup, while ALSO running on \$0 free-tier cloud (Vercel Hobby + Supabase Free Postgres) and a 7 GB RAM laptop?
2. **Cross-Doc Gaps & Contradictions:** What real technical, schema, security, and scope contradictions exist across `docs/01`–`22`, `BRAND_ASSETS.md`, `Dockerfile`, `vercel.json`, and `REMAINING.md`?
3. **Stakeholder Ease of Use:** What friction breaks Customers (Bangladesh mobile/COD/guest), BD Makers/Sellers, Admins, Maintainers, and Faculty Judges?

---

## 2. Round 1 — Blind Independent Proposals (Summary)

- **Proposal A (Systems Architect):** Exposed 4-layer Supabase lock-in (`auth.users`, `auth.uid()`, Realtime WS, Storage), build-time `NEXT_PUBLIC_*` baking in `Dockerfile`, `vercel.json`-only security headers, and schema mismatches (`*_paisa`, missing `expires_at`, undefined `image_vec` dim). Proposed making **PostgreSQL 16 (`pgvector`, `pg_trgm`, `citext`)** the **sole shared dependency** across Docker & Cloud via Auth.js v5 + `db.asUser()` (`SET LOCAL ROLE`) + SSE + unified uploads + `compose.yaml` & `Dockerfile.allinone`.
- **Proposal B (Devil's Advocate):** Exposed cross-doc contradictions (`REMAINING.md` old hex colors vs `BRAND_ASSETS.md`, SSLCommerz marked Must in `docs/21` yet on `docs/14` cut ladder, `/cart` upfront shipping vs district fees, 15-min cron vs Vercel Hobby daily cron), 43-route / 200-image solo scope bloat, Resend 100/day lockout, and mobile bottom nav omitting Cart. Proposed `DEMO_LOCAL_MODE=true`, brutal scope cuts (18 routes, dropping Flow video & Track C), and collapsing trackers.
- **Proposal C (Pragmatist):** Exposed **guest checkout tracking deadlock** (`NFR-UX-04` vs auth-gated `/account/orders`), multi-seller shipping ambiguity, missing **COD bKash/Nagad return-refund wallet** flow, seller friction (no inline stock quick-edit, no chat quick-replies, no earnings summary, AI listing delayed to Phase 4), and 7 fragmented admin routes. Proposed prebuilt GHCR images, floating 1-click Judge Switcher, public `/track`, flat shipping, and 43 → ~24 tabbed routes.
- **Proposal D (Security Critic):** Exposed missing security headers in Docker/Render, `vercel.json` `script-src 'unsafe-inline'` contradicting `docs/13`, unencrypted `pg_dump` artifacts violating `docs/13`, missing Postgres **column-level `REVOKE UPDATE (role)`** (RLS is row-level only!), missing `payments_public` view, missing `orders.guest_token_hash` & `admin_audit_logs`, broken serverless in-memory rate limits, and missing `javascript:` Markdown XSS test (`RT-21`). Proposed fail-closed `process.exit(1)` boot guard if demo mode touches production, middleware security headers, pinned Docker digests, `age`/symmetric encrypted backups, and `UNLOGGED` Postgres rate limits.

---

## 3. Round 2 — Cross-Grilling Highlights & Evidence-Based Concessions

| Attack Raised in Grilling | Target | Outcome |
|---|---|---|
| `DEMO_LOCAL_MODE` dual backends (Supabase in Cloud vs plain Postgres in Docker) guarantee silent RLS/Auth drift until production | B, C, D | **Conceded by B, C, D.** Single unified Postgres 16 + Drizzle + RLS architecture wins. |
| `SET LOCAL ROLE` outside an explicit transaction leaks user identity across Supabase `:6543` PgBouncer Transaction Pooler (P0 IDOR) | A | **Conceded & hardened by A.** Mandatory lint-enforced `db.asUser(session, tx)` transaction wrapper + separate read-only `haat_anon` pool for public SSR/ISR. |
| Long-lived SSE streams time out on Vercel Hobby serverless; local-disk uploads break serverless statelessness | A | **Conceded.** Replace long-lived SSE with lightweight cursor polling (`/api/realtime/events?since=`, 2s active-tab) + S3-compatible / local-volume `StorageProvider` adapter. |
| Public `/track` using only `(orderNo + BD phone)` creates a PII enumeration & cancel hijack oracle; 1-click Judge Switcher & public Seed Reset are P0 backdoors if leaked | C | **Conceded by C.** `/track` requires signed `orders.guest_token_hash` + rate limiting; Judge Switcher physically blocked in production via hard `process.exit(1)` boot guard; seed reset restricted to CLI/admin token. |
| Flat `৳70` shipping across 3-seller carts causes negative courier margins contradicting `FR-CART-04` | C | **Conceded by C.** Transparent per-seller zone shipping in Cart + per-seller `৳2,500` free-shipping progress bar + 50% second-seller shipping discount. |
| Dropping Google Flow videos, SSLCommerz, and `REMAINING.md` violates explicit user directives (`P-010`, `P-012`) | B | **Conceded by B.** Retain all explicit mandates, but cap Phase 1.5 Flow media cleanly to 1 Hero + 2 Maker loops + 12–18 flagship Gemini photo sets. |
| Nonce CSP in middleware breaks public ISR caching; `age` private-key custody & `read_only` rootFS add solo-dev failure risk; Cloudflare Turnstile breaks offline Docker | D | **Conceded by D.** Route-split CSP (strict nonce on `/checkout`, `/account`, `/seller`, `/admin`; ISR-safe CSP on public pages), symmetric `openssl enc -aes-256-cbc` with 1 GitHub Secret (`BACKUP_PASSPHRASE`), and env-driven `BotGuard` (no-op in isolated offline Docker). |
| `Dockerfile.allinone` mixes DB + app state in one container (lower blast-radius isolation & larger pull) | A | **Refined.** Primary stack = 2-container `docker-compose.yml` / `docker-compose.ghcr.yml` (~320 MB RAM). Single-command `Dockerfile.allinone` (`ghcr.io/shtasin/haat-demo:latest`) shipped explicitly as `:demo` evaluation image ONLY (never prod). |

---

## 4. Final Verdict (Synthesized from Surviving Arguments)

1. **Unified Portable Architecture (`ADR-008`, superseding `ADR-003`):** **PostgreSQL 16 (`pgvector`, `pg_trgm`, `citext`)** is the single shared data & RLS layer across Docker AND Cloud (Supabase Free Postgres). Auth moves to **Auth.js v5 (`bcryptjs` + `HttpOnly` JWT + Google OAuth)** with `db.asUser()` transaction-scoped RLS + `haat_anon` read pool. Realtime uses **RLS-guarded cursor polling** (`/api/realtime/events`) for 100% Docker + Vercel Hobby parity.
2. **True One-Command Pull & Run Docker (Zero "Works on My Machine"):**
   - **`docker-compose.yml`** (build locally) & **`docker-compose.ghcr.yml`** (pull prebuilt `ghcr.io/shtasin/haat:latest` + `pgvector/pgvector:pg16`, ~320 MB RAM, auto-migrate + auto-seed).
   - **`Dockerfile.allinone`** (`ghcr.io/shtasin/haat-demo:latest`) so `docker run -p 3000:3000 ghcr.io/shtasin/haat-demo:latest` runs the **entire website standalone with zero external accounts or keys**.
   - **Zero-Key Demo Adapters** (local SSLCommerz/Stripe webhook simulator, `/admin/dev-inbox` email viewer, FTS+vector deterministic Concierge fallback) strictly gated by `HAAT_DEMO_MODE=isolated` with a **hard `process.exit(1)` boot crash** if ever paired with production/live keys.
   - **Runtime Config Injection** (Server Components pass public config at runtime — zero build-baked `NEXT_PUBLIC_*` lock-in).
3. **Hardened Security & Schema Parity:** Move security headers to Next.js `next.config.ts`/`middleware.ts` (Docker/Render/Vercel parity); add column `REVOKE UPDATE (role)` / triggers, `payments_public` view, `orders.guest_token_hash`, `stock_reservations.expires_at`, `agent_checkout_sessions.approval_token_hash` & `idempotency_key`, `admin_audit_logs`, integer `*_paisa`, `RT-21` Markdown XSS test, and encrypted CI DB backups (`openssl aes-256-cbc`).
4. **Effortless UX for Every Stakeholder:**
   - **Customers:** Public token-secured `/track` for guest tracking/cancel + **COD bKash/Nagad refund wallet input**; Cart interactive BD zone estimator with transparent per-seller shipping + 50% second-seller discount; Cart added to mobile bottom nav.
   - **Sellers:** Pull single-photo `en↔bn` AI listing lite into Phase 3; add inline stock/price quick-edit, 3 Bangla/English chat quick-replies, and a Seller Earnings & COD Settlement summary.
   - **Admins & Judges:** Consolidate **43 → ~24 routes** via tabbed `/account`, `/seller`, and `/admin` workspaces (with bulk moderation queue); add non-prod **Floating Demo Persona Switcher** (`HAAT_DEMO_MODE=isolated` only).
   - **Maintainers:** Fix all cross-doc color/cut-ladder/schema drift immediately; keep `REMAINING.md` as live remaining backlog; cap Phase 1.5 Flow media cleanly (1 Hero + 2 Maker loops + 12–18 Gemini sets); fix `stop-checkpoint.py` `fullyIdle` check.

---

## 5. Recorded Dissent & Revisit Triggers

- **Seat 4 Dissent (Single-Container All-in-One Image):** Maintains that combining PostgreSQL and Next.js in `Dockerfile.allinone` violates strict container process isolation. **Condition accepted:** `Dockerfile.allinone` (`:demo`) is strictly labeled for local judge evaluation (`HAAT_DEMO_MODE=isolated`) and NEVER deployed to cloud/staging; `Dockerfile` + `docker-compose.yml` remains the strict 2-container standard.
- **Seat 2 Dissent (Solo Timeline Risk):** Warns that keeping 3 autoresearch tracks + 10k scale tests + Flow loops remains aggressive if the submission deadline (`H-02`) is < 5 weeks. **Revisit trigger:** As soon as human confirms `H-02` deadline, apply the updated scope-cut ladder in `docs/14-roadmap.md` (cutting stretch items first while preserving all 7 FRs, BD COD/SSLCommerz, Concierge, Flow hero demo, and Docker portability).
- **Seat 1 Dissent (Realtime Polling vs SSE/WebSockets):** Notes 2-second active-tab cursor polling uses slightly more DB reads than true WebSockets under high concurrent chat load. **Revisit trigger:** If Phase 5 k6 chat benchmarks exceed p95 > 300 ms, add optional Redis/Upstash pub-sub or Supabase Realtime behind the same `RealtimeProvider` interface.
