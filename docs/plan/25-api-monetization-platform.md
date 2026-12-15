# 25 — Commercial API Platform & Monetization Plan (Haat API-as-a-Service)

> **Strategic Pitch (`P-017`):** Haat isn't just a storefront — it is also a **monetized Bangladesh Headless & Agentic Commerce API Platform**. Local web agencies, Facebook-commerce (*F-commerce*) builders, mobile apps, and external AI shopping agents subscribe to Haat API plans (BDT/USD) to access curated Bangladeshi commerce, 64-district logistics quotes, agentic checkout, and zero-GPU AI tools via scoped API keys, real-time usage metering, and signed webhooks — running 100% on **\$0 free-tier infrastructure** and **test/sandbox billing**.

---

## 1. Productized API Suite (What Customers Pay For)

All public commercial endpoints are strictly versioned under `/api/v1/*` and `/api/agent/v1/*`, documented automatically via **OpenAPI 3.1 (`zod-openapi`) + Scalar interactive docs** at `/developers`, and return RFC 9457 (`application/problem+json`) errors.

| API Product | Endpoints | Target Buyers | Required Scope |
|---|---|---|---|
| **1. Headless Commerce & Search API** | `GET /api/v1/products`, `GET /api/v1/products/:id`, `GET /api/v1/categories`, `GET /api/v1/search` (English + Bangla + Banglish hybrid search) | BD agencies, mobile storefronts, affiliate/comparison apps | `catalog:read` |
| **2. Agentic Checkout API** | `GET /.well-known/ucp`, `POST/GET/PATCH /api/agent/v1/checkout-sessions`, `POST …/complete` (human-approved `awaiting_buyer`), `POST …/cancel` | AI shopping assistants, WhatsApp/Messenger commerce bots | `checkout:write` |
| **3. Bangladesh Geo & Logistics API** | `GET /api/v1/bd/geo` (8 Divisions / 64 Districts / 495 Upazilas), `POST /api/v1/bd/shipping-quote` (Inside Dhaka / Sub-urban / Nationwide fee & courier ETA) | Any Bangladeshi e-commerce site or delivery tool | `bd:geo` |
| **4. Commerce AI Micro-APIs** | `POST /api/v1/ai/fit-predict` (South Asian Smart Fit), `POST /api/v1/ai/concierge` (embeddable bilingual shopping assistant), `POST /api/v1/ai/bargain-quote` (floor-price-protected *Dor-Dam* engine) | Boutique BD fashion sites & SaaS startups | `ai:fit`, `ai:concierge` |
| **5. Outbound Event Webhooks** | `POST/GET/DELETE /api/v1/webhooks`, `POST /api/v1/webhooks/:id/test` — fires signed `order.created`, `order.paid`, `shipment.updated`, `inventory.low_stock` | ERPs, courier dashboards, inventory sync tools | `webhooks:manage` |

---

## 2. Pricing & Packaging Tiers (BDT-First + USD, Sandbox Billing Only)

| Tier | Price (BDT / USD) | Monthly Quota | Rate Limit | Keys & Webhooks | Included Products |
|---|---|---|---|---|---|
| **Sandbox (Free)** | **৳0 / \$0** | 1,000 req/mo (hard cap) | 10 req/min | 2 test keys (`hk_test_*`), 1 webhook | Catalog Read, BD Geo & Shipping Quote, Sandbox Checkout, Interactive Playground |
| **Starter (BD Dev / Agency)** | **৳1,499 / mo** (~\$12) | 50,000 req/mo | 60 req/min | 3 keys (`hk_live_*` + `hk_test_*`), 3 webhooks | Everything in Sandbox + Live Checkout, Smart Fit API, Outbound Webhooks |
| **Growth (Commerce + AI)** | **৳4,999 / mo** (~\$40) | 250,000 req/mo + overage `৳15 / 1k req` | 180 req/min | 10 keys, 10 webhooks | Everything in Starter + Agentic Checkout API, Bilingual Concierge & *Dor-Dam* API, Usage Alerts |
| **Enterprise** | Custom | Custom SLA | Custom | Unlimited + dedicated scopes | White-label `/.well-known/ucp`, dedicated rate limits, priority support |

### Billing Rails (\$0 Infrastructure, Test/Sandbox Money Only)
- **Bangladesh Local Billing (Primary):** **SSLCommerz Sandbox** (bKash / Nagad / BD Visa & Mastercard) for 30-day recurring/renewable BDT API plans.
- **Global / Metered Billing:** **Stripe Billing Test Mode** (subscriptions + metered overage reporting + hosted Customer Portal).
- **Offline Docker Mode (`HAAT_DEMO_MODE=isolated`):** Built-in `/api/sandbox/billing` simulator allows instant 1-click plan upgrade/downgrade and invoice generation with zero external keys!

---

## 3. Developer Portal UX (`/developers` & `/developers/dashboard`)

Built to match Stripe/Resend developer-experience polish inside our `BRAND_ASSETS.md` editorial palette (zero AI slop):

1. **Public Docs & Interactive Playground (`/developers`):**
   - Rendered OpenAPI 3.1 spec via **Scalar** (`@scalar/nextjs-api-reference`, MIT/free).
   - Ready-to-copy code tabs (**cURL**, **TypeScript/Fetch**, **Python**, **Next.js**) with live test-key injection.
   - Interactive **BDT/USD Pricing & Quota Estimator** ("Estimate your monthly API cost").
2. **Self-Serve Developer Console (`/developers/dashboard`, tabbed workspace):**
   - **Tab 1 — API Keys:** Create scoped keys (`catalog:read`, `checkout:write`, `bd:geo`, `ai:fit`, `ai:concierge`, `webhooks:manage`), raw key revealed **strictly once** with 1-click copy, prefix preview (`hk_test_8a2f…`), zero-downtime key rotation (24h dual-key overlap), and instant revocation.
   - **Tab 2 — Usage & Metering:** Live monthly quota bar (`14,320 / 50,000 req`), daily call chart, p95 latency, HTTP `2xx`/`4xx`/`429` breakdown, and per-endpoint consumption.
   - **Tab 3 — Webhooks & Logs:** Register HTTPS endpoint, reveal/roll HMAC-SHA256 signing secret (`whsec_haat_…`), click **"Send Test Event"**, inspect payload/response logs, and 1-click replay failed deliveries.
   - **Tab 4 — Plan & Billing:** Switch Sandbox / Starter / Growth tiers, view BDT/USD invoices, manage payment method.
3. **Admin API Revenue Tab (inside `/admin`):**
   - Tracks API MRR (BDT), active API subscribers, top API consumers, `429` abuse spikes, and 1-click key suspension (logged in `admin_audit_logs`).

---

## 4. Technical Architecture, Metering & Security Guardrails (`SEC-12`)

```mermaid
flowchart LR
    Dev["External App / AI Agent"] -->|"Authorization: Bearer hk_live_..."| GW["API Gateway Middleware<br/>(src/modules/api-platform/)"]
    GW --> AUTH["Prefix Lookup + Timing-Safe SHA-256 Hash Check<br/>+ Scope & Status Check"]
    AUTH --> RL["Rate Limiter (UNLOGGED Postgres sliding window)<br/>+ Monthly Quota Check"]
    RL -->|"429 + RateLimit-* headers"| Dev
    RL -->|"Allowed"| H["Versioned Route Handler (/api/v1/*)"]
    H --> METER["Async Usage Event Log + Atomic Monthly Counter"]
    H -->|"JSON + RateLimit-* + X-Request-Id"| Dev
```

### Non-Negotiable Security & \$0 Free-Tier Guardrails
1. **Cryptographic Key Storage:** Keys follow `hk_<env>_<32_random_base62>`. Only `key_prefix` (first 12 chars) and `key_hash = SHA-256(raw_key)` are stored in Postgres, verified via `crypto.timingSafeEqual`. A database leak NEVER exposes active API keys.
2. **Zero Paid Infrastructure for Metering:** Both RPM rate-limiting (`UNLOGGED` Postgres table `api_rate_limits`) and atomic monthly quota counters (`api_usage_monthly`) run inside our unified PostgreSQL 16 database (**\$0 cost**, 100% identical in Docker and Supabase Free Postgres!).
3. **Standard IETF Rate-Limit Headers:** Every API response emits `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`, `X-API-Version: 2026-12-01`, and `X-Request-Id`. Exceeding RPM or monthly quota returns HTTP `429` (`application/problem+json`) with `Retry-After`.
4. **Hard AI Cost Ceiling:** AI endpoints (`/api/v1/ai/concierge`, `/api/v1/ai/bargain-quote`) count as **10 weighted units** per call (and enforce strict daily free-tier circuit breakers) so no API tenant can exhaust our Gemini Free Tier quota.
5. **Outbound Webhook HMAC + Anti-SSRF Guard (`G-SEC-05`):**
   - Every outbound webhook includes `X-Haat-Signature: t=<unix>,v1=<hmac_sha256(secret, t + "." + body)>` and `X-Haat-Event-Id` for receiver idempotency.
   - Before every HTTP POST, Haat resolves the hostname via DNS and **hard-blocks** non-HTTPS schemes, `localhost`, loopback (`127.0.0.0/8`, `::1`), RFC 1918 private subnets (`10/8`, `172.16/12`, `192.168/16`), and cloud metadata IPs (`169.254.169.254`), with a strict 5-second timeout and max 3 exponential-backoff retries.
6. **Human-in-the-Loop Preserved (`ADR-006`):** Paid API keys NEVER bypass buyer payment approval on `/api/agent/v1/checkout-sessions/:id/complete` — orders still move to `awaiting_buyer`.

---

## 5. 30-Second Judge Demo Flow (API Monetization Showcase)
1. Open `/developers` → browse interactive Scalar OpenAPI docs & BDT pricing tiers.
2. Open `/developers/dashboard` → upgrade from Sandbox to **Starter (৳1,499/mo)** via SSLCommerz/Stripe test flow → generate a scoped key (`catalog:read`, `bd:geo`, `ai:fit`).
3. Run 1 curl command in terminal against `/api/v1/bd/shipping-quote` + `/api/v1/products?q=jamdani` → watch `RateLimit-Remaining` decrement live and appear immediately on the **Usage & Metering** dashboard + `/admin` API revenue chart!
