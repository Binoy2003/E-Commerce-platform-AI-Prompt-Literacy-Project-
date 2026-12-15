# 23 — Plan Evaluation Summary & Portable Docker / GHCR Guide

> **Origin:** Produced by the 4-seat Adversarial Decision Council (`DEC-001`, [`docs/decisions/DEC-001-plan-eval-and-docker-portability.md`](../decisions/DEC-001-plan-eval-and-docker-portability.md)) auditing all 22 planning docs, `BRAND_ASSETS.md`, security specs, and deployment files against one overarching bar: **effortless for Customers, Sellers, Admins, Maintainers, and Judges — and 100% runnable anywhere from a pulled Docker image.**

---

## 1. Gaps Found & Closed Across Every Persona

| Persona | Critical Gap Found in Original Plan | Permanent Fix Applied (`DEC-001`) |
|---|---|---|
| **Customers (BD Mobile & Guest)** | Guest checkout existed (`NFR-UX-04`), but order tracking was auth-gated (`/account/orders`); COD returns had no bKash/Nagad wallet collection; multi-seller shipping vs flat BD zone fees conflicted; Cart missing from mobile bottom nav | Added token-secured **`/track`** (signed `orders.guest_token_hash`) for guest tracking, pre-ship cancel & COD bKash/Nagad refund input; locked **transparent per-seller zone shipping (`৳70`/`৳100`/`৳130`) + 50% second-seller discount + Cart zone picker**; added **Cart** to mobile bottom bar |
| **BD Makers / Sellers** | Forced manual `en`+`bn` entry + 4 images while AI listing waited until Phase 4; no inline stock edit, no chat quick-replies, no COD settlement ledger | Pulled **single-photo `en↔bn` AI listing lite** into Phase 3; added inline stock/price quick-edit table, 3 one-tap Bangla/English chat quick-replies, and Seller Earnings & COD Settlement summary |
| **Admins** | 7 fragmented `/admin/*` pages, no bulk moderation queue, no audit-log table in `docs/06` | Consolidated **43 → ~24 routes** using tabbed `/account`, `/seller`, and `/admin` workspaces with bulk moderation queue + explicit `admin_audit_logs` table |
| **Judges & Evaluators** | Pulling `Dockerfile` without 6 cloud SaaS accounts crashed with `503`; manual 3-account login wasted the 5-minute demo; Resend 100/day email cap risked login lockout | Shipped **pull-and-run GHCR images** (`docker-compose.ghcr.yml` & single-command `ghcr.io/shtasin/haat-demo:latest`), zero-key local adapters (mock bKash/Nagad/Stripe webhook simulator, `/admin/dev-inbox`, FTS+vector Concierge fallback), and a **Floating Demo Persona Bar** (1-click Buyer / Seller / Admin switch — hard-blocked in production!) |
| **Maintainers (7 GB RAM Laptop)** | Supabase lock-in caused dual-backend drift vs Docker; build-baked `NEXT_PUBLIC_*` broke generic pulled images; `REMAINING.md` had stale hex colors & `docs/14` cut locked SSLCommerz | Adopted **Unified Postgres 16 (`ADR-008`)** across Docker & Supabase Free Postgres; runtime Server-Component config injection; fixed all color, currency (`*_paisa`), schema (`expires_at`, `vector(768)`), and cut-ladder contradictions; prebuilt GHCR images skip local `pnpm build` |
| **Security & Reliability** | Docker/Render missed `vercel.json` headers; Postgres RLS didn't lock columns (`profiles.role`, `sellers.status`); `pg_dump` artifacts were unencrypted; missing `RT-21` Markdown XSS | Moved headers to Next.js `next.config.ts`/`middleware.ts` (route-split CSP); added column `REVOKE UPDATE (role)`/triggers + `payments_public` view; fail-closed `process.exit(1)` demo boot guard; `openssl aes-256-cbc` encrypted CI backups; added `RT-21` |

---

## 2. Three Ways to Run Haat via Docker (Zero "Works on My Machine")

All container images are built and published **100% free** to GitHub Container Registry (**GHCR**) via [`.github/workflows/docker-publish.yml`](../../.github/workflows/docker-publish.yml) (public repo = unlimited free GHCR storage & pulls).

### Mode A — Pull & Run Single-Command Demo Image (Fastest for Judges / Faculty)
Zero clone, zero `.env`, zero external keys, zero `docker-compose` needed:
```bash
docker pull ghcr.io/shtasin/haat-demo:latest
docker run --rm -p 3000:3000 ghcr.io/shtasin/haat-demo:latest
```
- Open **`http://localhost:3000`** once logs print `Haat ready on http://0.0.0.0:3000` (takes ~15–25s on first boot as embedded Postgres 16 + `pgvector` initializes, runs Drizzle migrations, and loads curated BD seed data).
- Use the bottom-right **Demo Persona Switcher** to test as **Nusrat (BD Buyer)**, **Shathi (Tangail Handloom Seller)**, or **Admin**, pay via the built-in **bKash/Nagad/Stripe webhook simulator**, inspect emails at **`/admin/dev-inbox`**, and test **Haat Concierge** offline (or pass `-e GOOGLE_GENERATIVE_AI_API_KEY=...` to enable live Gemini streaming!).

### Mode B — Pull & Run Production-Parity 2-Container Stack (Recommended for Maintainers & 7 GB RAM Laptops)
Zero local build (`pnpm build` skipped — pulls prebuilt GHCR image + official `pgvector/pgvector:pg16`, ~320 MB total RAM):
```bash
docker compose -f docker-compose.ghcr.yml up
```
- Data persists cleanly across restarts in the `haat_pgdata` & `haat_uploads` named Docker volumes.
- Stop cleanly with `Ctrl+C`, or wipe and re-seed fresh with `docker compose -f docker-compose.ghcr.yml down -v`.

### Mode C — Build & Run Locally From Source (Active Development)
```bash
docker compose up --build
```
- Builds [`Dockerfile`](../../app/Dockerfile) (pinned `node:22-alpine`, pinned `pnpm`, non-root `nextjs` user) and boots alongside `pgvector/pgvector:pg16`.
- To connect real free-tier external keys (Gemini, SSLCommerz Sandbox, Stripe Test, Resend), copy `.env.example` → `.env.local` and run `docker compose --env-file .env.local up`.

---

## 3. Fail-Closed Demo Safety Guarantee

Any container running with `HAAT_DEMO_MODE=isolated` enforces a **hard startup assertion** (`src/lib/demo-guard.ts`):
- If `VERCEL_ENV === "production"`, OR `STRIPE_SECRET_KEY` starts with `sk_live_`, OR `SSLCOMMERZ_SANDBOX === "false"`, the server **immediately logs a fatal error and exits with code `1`**.
- Demo persona quick-login, local payment simulator routes, and `/admin/dev-inbox` are physically unreachable in production deployments.

---

## 4. Docker Files Inventory

| File | Purpose |
|---|---|
| [`Dockerfile`](../../app/Dockerfile) | Hardened, non-root, pinned multi-stage Next.js standalone image for `docker-compose` & cloud containers |
| [`Dockerfile.allinone`](../../app/Dockerfile.allinone) | Single-command self-contained `:demo` showcase image (embedded Postgres 16 + `pgvector` + auto-migrate/seed + Next.js) |
| [`docker-compose.yml`](../../docker-compose.yml) | Zero-config 2-container local build stack (`postgres` + `app`, ~320 MB RAM) |
| [`docker-compose.ghcr.yml`](../../docker-compose.ghcr.yml) | Zero-build pull-and-run Compose stack using prebuilt `ghcr.io/shtasin/haat:latest` |
| [`scripts/docker-entrypoint.sh`](../../app/scripts/docker-entrypoint.sh) | Container entrypoint: waits for Postgres, runs idempotent Drizzle migrations + demo seed, boots Next.js |
| [`scripts/docker-allinone-entrypoint.sh`](../../app/scripts/docker-allinone-entrypoint.sh) | Single-image entrypoint: boots embedded Postgres 16 as `postgres` user, creates extensions (`vector`, `pg_trgm`, `citext`), runs migrations/seed, launches Next.js as non-root `nextjs` user |
| [`.github/workflows/docker-publish.yml`](../../.github/workflows/docker-publish.yml) | Free GitHub Actions workflow publishing `:latest` and `:demo` multi-arch images to GHCR |
