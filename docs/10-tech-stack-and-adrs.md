# 10 — Tech Stack & Architecture Decision Records (ADRs)

> Pin exact versions at project initialization (Phase 1) with `pnpm create next-app@latest` and record them here. Versions move fast, so do not trust versions written in planning docs.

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

### ADR-003: Supabase as the backend platform
- **Status:** Accepted (planning)
- **Decision:** Supabase for Postgres, Auth, Realtime and Storage (Singapore region).
- **Alternatives:** Neon + Auth.js + Pusher (more moving parts); Firebase (NoSQL is a poor fit for orders and inventory).
- **Consequences:** RLS becomes our main authorization layer and must be tested.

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
