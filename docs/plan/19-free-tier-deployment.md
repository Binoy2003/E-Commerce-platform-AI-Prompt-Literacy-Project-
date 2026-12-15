# 19 — Free-Tier-Only Deployment Guide (\$0 Architecture)

> **Hard Rule:** Haat is deployed using **100% free versions of every service** — zero paid tiers, zero credit-card surprise bills, and reproducible on any student account.

---

## 1. Complete \$0 Service Stack & Free-Tier Limits

| Layer | Service (Free Tier) | Key Free Limits | How Haat Stays Safely Within Free Limits |
|---|---|---|---|
| **Frontend & API Hosting** | **Vercel Hobby (Free)** | 100 GB bandwidth/mo, serverless functions, automatic preview deploys, free HTTPS + `*.vercel.app` domain | Aggressive ISR/CDN caching, optimized WebP/AVIF images, static generation for marketing pages |
| **Fallback Hosting** *(optional)* | **Render Free Web Service** ([`render.yaml`](../../app/render.yaml)) or **Docker** ([`Dockerfile`](../../app/Dockerfile)) | 750 free instance hours/mo on Render (sleeps on idle) | Included as zero-cost backup if Vercel Hobby limits are ever exceeded |
| **Database + Auth + Realtime + Storage** | **Supabase Free Plan** | 500 MB Postgres (with `pgvector`, `pg_trgm`), 50,000 MAU, 1 GB file storage, 200 concurrent Realtime connections, **pauses after 7 days of inactivity** | Compressed demo images (~300 products × ~80 KB ≈ ~75 MB total); **automated 5-day keep-alive ping** via GitHub Actions prevents auto-pause! |
| **AI (Concierge, Vision, Embeddings)** | **Google AI Studio — Gemini API Free Tier** | Rate-limited free RPM/RPD quota (no billing required) | Request caching, per-user daily cap, `concierge-prompt` token minimization, graceful fallback to free Postgres FTS search on HTTP 429 |
| **Payments (Cards & BD Wallets)** | **Stripe Test Mode** + **SSLCommerz Sandbox** + **COD** | 100% free forever (no real money moved) | Strict test/sandbox keys only; webhooks point to `https://<app>.vercel.app/api/webhooks/*` |
| **Transactional Email** | **Resend Free Tier** | 3,000 emails/mo (100/day) | Order confirmations & unread chat reminders only; disabled during automated Playwright E2E runs (`EMAIL_DRY_RUN=true`) |
| **Error Tracking** | **Sentry Developer Free** | 5,000 errors/mo, 1 user | `tracesSampleRate: 0.1` in production, ignore noisy bot 404s |
| **Product Analytics & A/B Flags** | **PostHog Free Tier** | 1,000,000 events/mo, 5,000 session replays | Captures funnel events & Concierge vs Classic A/B flag cleanly within free quota |
| **CI/CD, Security Scans & Crons** | **GitHub Actions (Public Repo)** | Unlimited free runner minutes for public repositories; free CodeQL, Dependabot, Gitleaks, OWASP ZAP | Runs CI, security suite, weekly DB backups, and 5-day Supabase keep-alive for \$0 |
| **Uptime Monitoring** | **UptimeRobot Free** (or GitHub Actions cron) | 50 monitors, 5-min checks | Monitors `/api/health` and emails on downtime |

---

## 2. Critical Free-Tier Engineering Gotchas (Already Solved)

1. **Vercel Hobby Cron Limit (Max 1×/day per cron):**
   - Vercel Hobby allows at most daily cron schedules (not every 15 minutes).
   - **Solution:** Stock-reservation expiry (15-min TTL) uses **lazy expiration on read/checkout** inside Postgres (`WHERE expires_at > now()`) plus a single daily cleanup cron in [`vercel.json`](../../app/vercel.json) (`/api/cron/daily-maintenance`). No paid Vercel Pro cron needed!
2. **Supabase Free Tier 7-Day Inactivity Pause:**
   - Free Supabase projects pause automatically if untouched for 7 days — disastrous right before faculty grading!
   - **Solution:** [`.github/workflows/keepalive-and-backup.yml`](../../.github/workflows/keepalive-and-backup.yml) runs automatically every **5 days** to ping `/api/health` (which runs `SELECT 1` against Postgres) so the database stays warm throughout the semester and grading period.
3. **Database Backups on Supabase Free Tier (`NFR-REL-02`):**
   - Point-in-time recovery is a paid add-on on Supabase.
   - **Solution:** [`.github/workflows/keepalive-and-backup.yml`](../../.github/workflows/keepalive-and-backup.yml) runs a weekly `pg_dump` (gzipped, schema + data) and uploads it as a private GitHub Actions artifact retained for 30 days — 100% free!
4. **Vercel Hobby Commercial/Team Constraint:**
   - Hobby is strictly for personal/non-commercial student projects (exact fit for this university course) and deploys directly from a personal GitHub repository (`SHTasin/E-Commerce-platform-AI-Prompt-Literacy-Project-`).

---

## 3. Step-by-Step Zero-Cost Deployment Checklist (Phase 1+)

### Step 1 — Create Free Accounts (No Credit Card Required for Core Stack)
1. **Supabase** (https://supabase.com) → Create project `haat-prod` in **Singapore (`ap-southeast-1`)** (closest to Bangladesh). Enable extensions: `vector`, `pg_trgm`, `citext`. Copy `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `DATABASE_URL` (Session Pooler for Drizzle migrations + Transaction Pooler for serverless app).
2. **Google AI Studio** (https://aistudio.google.com) → Create free API key → `GOOGLE_GENERATIVE_AI_API_KEY`.
3. **Stripe** (https://dashboard.stripe.com) → Toggle **Test Mode ON** → Copy `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (`pk_test_...`) and `STRIPE_SECRET_KEY` (`sk_test_...`).
4. **SSLCommerz Sandbox** (https://developer.sslcommerz.com/registration/) → Register free sandbox store → Copy `SSLCOMMERZ_STORE_ID` and `SSLCOMMERZ_STORE_PASSWORD`.
5. **Resend** (https://resend.com) → Free tier API key → `RESEND_API_KEY`.
6. **Sentry** (https://sentry.io) & **PostHog** (https://posthog.com) → Free keys → `SENTRY_DSN`, `NEXT_PUBLIC_POSTHOG_KEY`.
7. **Vercel** (https://vercel.com) → Sign in with GitHub (`SHTasin`), import `E-Commerce-platform-AI-Prompt-Literacy-Project-` on the **Hobby (Free)** plan.

### Step 2 — Configure Environment Variables
1. Copy [`.env.example`](../../app/.env.example) → `.env.local` for local dev (never committed; blocked by `.githooks/pre-commit`).
2. Paste all keys into **Vercel → Project Settings → Environment Variables** (Preview & Production).
3. Generate a random 32-byte `CRON_SECRET` (`openssl rand -hex 32`) and set it in both Vercel and GitHub Repo Secrets.
4. Set GitHub Repository Secrets for free scheduled workflows:
   - `DEPLOY_URL` (e.g. `https://haat-store.vercel.app`)
   - `DATABASE_URL` (for weekly free `pg_dump` backup artifact)

### Step 3 — Wire Webhooks (Test / Sandbox Mode)
1. In **Stripe Test Dashboard → Developers → Webhooks**, add endpoint:
   `https://<your-vercel-domain>/api/webhooks/stripe`
   Subscribe to: `checkout.session.completed`, `checkout.session.expired`, `charge.refunded`. Copy `STRIPE_WEBHOOK_SECRET` (`whsec_...`) into Vercel env vars.
2. In **SSLCommerz Sandbox**, set IPN URL to `https://<your-vercel-domain>/api/webhooks/sslcommerz`.

### Step 4 — Verify Production Deployment & Security Headers
```bash
# 1. Verify health endpoint
curl -fsS https://<your-vercel-domain>/api/health

# 2. Verify HTTP security headers (SEC-04)
node scripts/security/check-headers.mjs https://<your-vercel-domain>

# 3. Trigger GitHub Actions Security & ZAP Baseline scan (manual dispatch)
```

---

## 4. Deployment Files Included in This Repository

| File | Purpose |
|---|---|
| [`.env.example`](../../app/.env.example) | Complete free-tier environment template (zero secrets) |
| [`vercel.json`](../../app/vercel.json) | Vercel Hobby security headers, clean URLs, and daily free cron |
| [`render.yaml`](../../app/render.yaml) | Render Free Tier fallback deployment blueprint |
| [`Dockerfile`](../../app/Dockerfile) & [`.dockerignore`](../../app/.dockerignore) | Multi-stage standalone Next.js container for free self-hosting or local prod parity |
| [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) | Free GitHub Actions CI (lint, typecheck, tests, build, Playwright/axe, Lighthouse CI) |
| [`.github/workflows/security.yml`](../../.github/workflows/security.yml) | Free cybersecurity CI (Gitleaks, `pnpm audit`, CodeQL, header verifier, OWASP ZAP Baseline) |
| [`.github/workflows/keepalive-and-backup.yml`](../../.github/workflows/keepalive-and-backup.yml) | Free 5-day Supabase keep-alive ping + weekly `pg_dump` backup artifact |
| [`.github/dependabot.yml`](../../.github/dependabot.yml) | Free weekly dependency & GitHub Actions security updates |
