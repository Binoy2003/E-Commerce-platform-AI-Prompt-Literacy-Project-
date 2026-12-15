# 05 — System Architecture

Style: a **modular monolith** on Next.js (App Router), backed by managed Supabase services. It is deployed serverless on Vercel. Modules mirror commerce domains (borrowed from Medusa's module boundaries) so any of them can be extracted later.

## 1. System context (C4 level 1)

```mermaid
flowchart LR
    Shopper(["Shopper<br/>(web / PWA)"])
    Seller(["Seller"])
    Admin(["Admin"])
    ExtAgent(["External AI agent<br/>(Gemini, ChatGPT, …)"])

    Haat["Haat Platform"]

    Stripe["Stripe<br/>(cards, test mode)"]
    SSL["SSLCommerz<br/>(bKash, Nagad, sandbox)"]
    Gemini["Gemini API<br/>(chat, vision, embeddings)"]
    Email["Resend<br/>(transactional email)"]
    Sentry["Sentry / PostHog<br/>(errors, analytics)"]

    Shopper --> Haat
    Seller --> Haat
    Admin --> Haat
    ExtAgent -->|"Agent API + /.well-known manifest"| Haat
    Haat --> Stripe
    Haat --> SSL
    Haat --> Gemini
    Haat --> Email
    Haat --> Sentry
    Stripe -->|webhooks| Haat
    SSL -->|IPN| Haat
```

## 2. Containers (C4 level 2)

```mermaid
flowchart TB
    subgraph Client["Browser / PWA"]
        RSC["React Server Components<br/>(HTML streamed)"]
        CC["Client components<br/>(cart, chat, concierge)"]
    end

    subgraph Vercel["Vercel (edge + serverless)"]
        MW["Middleware<br/>(auth session, i18n, rate limit)"]
        APP["Next.js app<br/>(pages, server actions)"]
        API["Route handlers<br/>/api/* (webhooks, concierge, agent API)"]
        CRON["Vercel Cron<br/>(abandoned carts, order sim, re-embed)"]
    end

    subgraph Supabase["Supabase"]
        PG[("Postgres<br/>+ pgvector + pg_trgm")]
        AUTH["Auth<br/>(bcrypt, OAuth, JWT)"]
        RT["Realtime<br/>(messages, order status)"]
        ST["Storage<br/>(product images)"]
    end

    CDN["Vercel CDN / Image Optimization"]

    Client --> MW --> APP
    CC --> API
    CC <-->|websocket| RT
    APP --> PG
    API --> PG
    APP --> AUTH
    ST --> CDN --> Client
    CRON --> API
```

## 3. Code modules (C4 level 3)

```
src/
├── app/                      # routes (see 08-sitemap-and-ia.md)
│   ├── [locale]/(store)/     # public storefront
│   ├── [locale]/(account)/   # customer area
│   ├── [locale]/seller/      # seller dashboard
│   ├── [locale]/admin/       # admin console
│   └── api/                  # webhooks, concierge, agent/v1
├── modules/                  # domain logic, framework-agnostic where possible
│   ├── catalog/              # products, variants, categories, search, ranker
│   ├── cart/
│   ├── checkout/             # checkout workflow (saga-style steps with compensation)
│   ├── payments/             # stripe.ts, sslcommerz.ts, cod.ts behind a PaymentProvider interface
│   ├── orders/               # state machine
│   ├── inventory/
│   ├── messaging/
│   ├── reviews/
│   ├── concierge/            # agent loop, tools, prompts, guardrails
│   ├── agent-commerce/       # external agent API, manifest, API keys
│   ├── notifications/        # email, push
│   └── analytics/
├── db/                       # Drizzle schema, migrations, seed
├── components/               # design-system UI (shadcn-based)
├── lib/                      # supabase clients, auth helpers, i18n, utils
└── evals/                    # search + concierge evaluation harnesses (fixed; used by autoresearch)
```

**Dependency rule:** `app → modules → db/lib`. Modules never import from `app`. Modules communicate through exported service functions, never another module's tables directly (enforced with `eslint-plugin-boundaries`).

## 4. Key flows

### 4.1 Checkout and payment (Stripe)

```mermaid
sequenceDiagram
    autonumber
    actor U as Shopper
    participant W as Next.js (server action)
    participant DB as Postgres
    participant S as Stripe
    participant WH as /api/webhooks/stripe

    U->>W: Place order (cart, address, method)
    W->>DB: BEGIN; re-price cart; reserve stock; create order (pending)
    W->>S: Create Checkout Session (idempotency key = order id)
    S-->>W: session URL
    W-->>U: redirect to Stripe
    U->>S: Pay (test card)
    S->>WH: checkout.session.completed (signed)
    WH->>WH: verify signature
    WH->>DB: mark order paid (idempotent); commit stock; emit event
    DB-->>U: Realtime: order status = paid
    WH->>WH: queue confirmation email
```

Stock reservations expire after 15 minutes (cron releases them) to avoid overselling.

### 4.2 Real-time messaging

```mermaid
sequenceDiagram
    actor B as Buyer
    participant A as Server action
    participant DB as Postgres (messages, RLS)
    participant RT as Supabase Realtime
    actor S as Seller

    B->>A: sendMessage(conversationId, body)
    A->>DB: insert message (RLS: sender is a participant)
    DB-->>RT: postgres_changes
    RT-->>S: new message (subscribed to the conversation channel)
    S-->>RT: presence/typing (broadcast)
    RT-->>B: typing indicator
```

### 4.3 Order state machine

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> paid: payment webhook
    pending --> cancelled: timeout / user cancel
    paid --> processing: seller accepts
    processing --> shipped: tracking added
    shipped --> out_for_delivery
    out_for_delivery --> delivered
    paid --> cancelled: seller rejects (auto refund)
    delivered --> return_requested
    return_requested --> refunded
    cancelled --> [*]
    refunded --> [*]
    delivered --> [*]
```

### 4.4 Concierge request

See the flowchart in [04-headline-feature.md](./04-headline-feature.md#3-how-it-works). Responses stream with the Vercel AI SDK, and tool results render as React components (generative UI).

## 5. Deployment

```mermaid
flowchart LR
    Dev["Laptop<br/>(pnpm dev)"] -->|git push| GH["GitHub"]
    GH -->|"Actions: lint, typecheck, unit, e2e, Lighthouse CI"| CI{"Checks pass?"}
    CI -->|PR| Prev["Vercel preview deployment<br/>+ Supabase branch DB"]
    CI -->|merge to main| Prod["Vercel production<br/>haat.vercel.app"]
    Prod --> SB[("Supabase project<br/>(Singapore region, closest to BD)")]
```

| Environment | Purpose | Data |
|---|---|---|
| Local | Development (cloud dev database, because the laptop has ~7 GB RAM; local Docker Supabase is optional) | Seed |
| Preview | One per PR | Seed |
| Production | Demo and judging | Curated demo data |

## 6. Caching and performance strategy

- Static and ISR for category and product pages (revalidated on product update via `revalidateTag`).
- Streaming with Suspense for personalized sections (recommendations, cart count).
- `next/image` with AVIF/WebP and correctly sized `sizes`; LQIP blur placeholders.
- Fonts self-hosted through `next/font` with `display: swap`.
- Database: indexes on every filter column, HNSW for vectors, trigram GIN for search.
- Islands of interactivity: the cart drawer, Concierge and chat are lazy-loaded client components.

## 7. Cross-cutting concerns

| Concern | Approach |
|---|---|
| AuthN/AuthZ | Supabase Auth plus RLS; role claim in the JWT; middleware route guards |
| Validation | Zod schemas shared between client and server |
| Errors | `error.tsx` per segment, typed `Result` returns from services, Sentry |
| Observability | Sentry (errors, traces), PostHog (product analytics, funnels, A/B flags), Vercel Speed Insights (RUM web vitals) |
| i18n | `next-intl`, `bn` and `en` locales, locale-prefixed URLs |
| Config and secrets | `.env.local` (git-ignored), Vercel environment variables, validated with `@t3-oss/env-nextjs` |
