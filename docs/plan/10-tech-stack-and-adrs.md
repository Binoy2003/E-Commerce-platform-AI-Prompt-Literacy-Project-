# 10 — Tech Stack & Architecture Decision Records (ADRs)

> **Pinned Phase 1 versions (locked in `app/pnpm-lock.yaml`, 2026-12-15):** Next.js `15.5.29`, React `19.1.0`, Tailwind CSS `4.3.5`, TypeScript `5.9.3`, Drizzle ORM `0.41.0`, `postgres` `3.4.11`, Auth.js (`next-auth`) `5.0.0-beta.25`, `next-intl` `4.17.3`, Zod `3.25.76`, `bcryptjs` `3.0.3`, `lucide-react` `0.487.0`, Vitest `3.2.7`, ESLint `9.39.5`, pnpm `12.28.0`, Node `22.x`.

## 1. Stack overview

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js** (App Router, React Server Components, server actions), **TypeScript strict** | SSR/ISR for performance and SEO, one codebase for front and back end, best Vercel support |
| Styling | **Tailwind CSS** + **shadcn/ui** (Radix) + CSS variables | Fast, consistent, accessible primitives we own and restyle |
| Motion | **Motion** (Framer Motion) + View Transitions API | Signature animations |
| Database | **Supabase Postgres** + `pgvector` + `pg_trgm` | Relational integrity for orders, vector search in the same database, free tier |
| ORM | **Drizzle ORM** + drizzle-kit migrations | Type-safe, SQL-close, lightweight, works with RLS |
| Auth | **Supabase Auth** (email/password with bcrypt, Google OAuth) | Satisfies password encryption; JWT role claims work with RLS |
| Realtime | **Supabase Realtime** (postgres_changes, broadcast, presence) | Messaging, typing indicators, live order status with no separate socket server |
| Storage | **Supabase Storage** + Next/Vercel image optimization | Product images and message attachments |
| Payments | **Stripe** (test mode, cards/USD) + **SSLCommerz** sandbox (bKash, Nagad, cards, BDT) + COD | Global and local payment methods |
| AI | **Gemini API** via the **Vercel AI SDK** (streaming, tool calling, generative UI); Gemini embeddings (text + multimodal) | Multimodal (photo search), tool calling, generous free tier; the AI SDK keeps the provider swappable |
| Search | Postgres FTS + trigram + pgvector, hybrid-ranked by `ranker.ts` | No extra infrastructure; the ranker is tunable by autoresearch |
| i18n | **next-intl** | Bangla/English routing and messages |
| Validation | **Zod** (+ `zod-openapi`) | Shared schemas and OpenAPI generation |
| Email | **Resend** + React Email | Transactional email |
| Analytics | **PostHog** (funnels, feature flags/A-B), **Vercel Speed Insights** (RUM) | Benchmark storytelling |
| Errors | **Sentry** | Reliability NFR |
| Testing | **Vitest** (unit), **Playwright** (e2e + visual), **axe-core** (a11y), **Lighthouse CI**, **k6** (load) | See [13](./13-testing-security-reliability.md) |
| CI/CD | **GitHub Actions** + **Vercel** previews | |
| Package manager | **pnpm** (installed locally: v12.x), Node 22 (installed) | |

## 2. ADRs

### ADR-001: Next.js modular monolith over microservices
- **Status:** Accepted (planning)
- **Context:** Single developer, semester timeline, serverless hosting, laptop with ~7 GB RAM.
- **Decision:** One Next.js app with domain modules under `src/modules`, with boundaries enforced by lint rules.
- **Consequences:** Simple deployment and fast iteration. Modules can be extracted later if needed. We must keep the boundaries disciplined.

### ADR-002: Custom commerce backend instead of Medusa, Saleor or Vendure
- **Status:** Accepted (planning). Revisit if Phase 2 slips by more than one week.
- **Context:** The brief rewards *building*, and judges want to see how it was built. Medusa v2 (MIT) would speed up the core but hides the domain logic and adds a second server (memory-heavy locally).
- **Decision:** Implement the commerce domain ourselves, borrowing Medusa's module boundaries and workflow (saga) pattern for checkout.
- **Fallback:** If behind schedule, adopt Medusa v2 for cart, order and inventory and keep our storefront, Concierge and agent API.

### ADR-003: Supabase Postgres as managed cloud database (Auth & Realtime decoupled per ADR-008)
- **Status:** Amended by ADR-008 (`DEC-001`, 2026-12-15)
- **Decision:** Use **Supabase Free Plan** in Singapore (`ap-southeast-1`) for managed **PostgreSQL 16 (`pgvector`, `pg_trgm`, `citext`)** and S3-compatible object storage in cloud deployment, while **decoupling Auth and Realtime from proprietary Supabase APIs** so Docker and Cloud execute 100% identical SQL, Auth, and RLS logic.
- **Consequences:** Eliminates dual-backend drift between local Docker and Vercel production. See **ADR-008** below.

### ADR-004: Gemini via the Vercel AI SDK for Concierge
- **Status:** Accepted (planning)
- **Decision:** Use the AI SDK's provider abstraction with Gemini as the default model. Model IDs live in config so autoresearch and A/B tests can switch them.
- **Consequences:** Swapping in another provider (OpenAI, Anthropic) is a configuration change. The eval harness guards against regressions.

### ADR-005: Hybrid search in Postgres (no Algolia or Elasticsearch)
- **Status:** Accepted (planning)
- **Decision:** `score = w1·fts_rank + w2·trigram_sim + w3·vector_sim + w4·popularity + w5·rating + w6·stock_boost`, with weights in `src/modules/catalog/ranker.config.ts`.
- **Consequences:** Zero extra cost, and relevance is tunable with the autoresearch `search-relevance` track.

### ADR-006: Human-in-the-loop for all AI-initiated purchases
- **Status:** Accepted (planning)
- **Decision:** Neither Concierge nor external agents can complete payment without an explicit buyer action.
- **Consequences:** Some friction, but it is safe, explainable and in line with industry trust findings.

### ADR-007: Adapt Karpathy's autoresearch pattern instead of running the original
- **Status:** Accepted (planning)
- **Context:** The original requires a single NVIDIA GPU (tested on H100). The dev laptop has an AMD Ryzen 5 PRO 4650U with integrated graphics.
- **Decision:** Reuse the *method* (one editable file, fixed evaluator, fixed budget, one metric, keep/discard, `results.tsv`, `program.md`) for three CPU-friendly tracks. Optionally run the original on a free cloud GPU (Kaggle/Colab) as an appendix showcase.
- See [12-autoresearch-plan.md](./12-autoresearch-plan.md).

### ADR-008: Portable Unified Postgres 16 + Auth.js v5 + Cursor Realtime + Fail-Closed Docker Demo Mode
- **Status:** Accepted (`DEC-001`, 4-seat Adversarial Decision Council verdict, 2026-12-15)
- **Context:** Requirement `P-013` mandates that pulling a Docker image and running it makes the entire website fully runnable on any machine with zero external SaaS accounts or "works on my machine" issues, while staying on \$0 free-tier cloud (Vercel Hobby + Supabase Free Postgres) and a 7 GB RAM laptop.
- **Decision:**
  1. **Single shared dependency = PostgreSQL 16 (`pgvector`, `pg_trgm`, `citext`)** across `pgvector/pgvector:pg16` (Docker) and Supabase Free Postgres (Cloud).
  2. **Auth & Portable RLS:** **Auth.js v5** (`bcryptjs` + `HttpOnly`/`Secure`/`SameSite=Lax` JWT cookies + Google OAuth) over `public.users`. Real Postgres RLS runs identically in Docker & Cloud via two separated pools: read-only `haat_anon` (preserves public ISR & `< 2.0s` LCP) and lint-enforced transactional `db.asUser(session, tx)` (`SET LOCAL ROLE haat_app` + `set_config('app.current_user_id', ...)` — preventing PgBouncer `:6543` cross-tenant leakage).
  3. **Portable Realtime & Storage:** RLS-guarded incremental cursor polling (`/api/realtime/events?since=`, 2s active-tab) replaces proprietary Realtime WebSockets (works identically in Docker and Vercel Hobby without serverless timeouts). `StorageProvider` writes to `/data/uploads` in Docker or S3-compatible Supabase Storage in Cloud (seed media baked into `public/assets/`).
  4. **Zero-Key Offline Sandbox + Fail-Closed Guard:** Under `HAAT_DEMO_MODE=isolated`, local mock payment simulators (firing real HMAC-signed webhooks), `/admin/dev-inbox`, FTS+vector Concierge fallback, and a floating Demo Persona Bar activate automatically. Boot crashes immediately (`process.exit(1)`) if `HAAT_DEMO_MODE=isolated` is paired with `VERCEL_ENV=production`, `sk_live_*`, or `SSLCOMMERZ_SANDBOX=false`.
  5. **Packaging:** Ship both 2-container `docker-compose.yml` / `docker-compose.ghcr.yml` (`ghcr.io/shtasin/haat:latest`, ~320 MB RAM) and single-command demo `Dockerfile.allinone` (`ghcr.io/shtasin/haat-demo:latest`). Runtime public config is passed by Server Components (no build-baked `NEXT_PUBLIC_*` lock-in); HTTP security headers live in Next.js `next.config.ts`/`middleware.ts` (route-split CSP).
- **Full debate & recorded dissent:** [`docs/decisions/DEC-001-plan-eval-and-docker-portability.md`](../decisions/DEC-001-plan-eval-and-docker-portability.md).

## 3. Environment variables (planned)

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=          # server only
DATABASE_URL=                        # Drizzle migrations
STRIPE_SECRET_KEY=                   # sk_test_…
STRIPE_WEBHOOK_SECRET=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
SSLCOMMERZ_STORE_ID=
SSLCOMMERZ_STORE_PASSWORD=
SSLCOMMERZ_SANDBOX=true
GOOGLE_GENERATIVE_AI_API_KEY=
RESEND_API_KEY=
SENTRY_DSN=
NEXT_PUBLIC_POSTHOG_KEY=
CRON_SECRET=
```
