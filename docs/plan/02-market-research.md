# 02 — Market & Industry Research

> Research date: 2026-12-15 (primary sources re-verified in Phase 1 `P1-11`). Method: AI-assisted web research (web search + primary reports from Baymard Institute, Worldpay Global Payments Report, Adobe Analytics / Digital Insights, and web.dev). See [15-ai-workflow-and-skills.md](./15-ai-workflow-and-skills.md).

## 1. The big shift: agentic commerce

In 2026, e-commerce is moving from "human searches, filters, clicks" to **delegation**: AI agents search, compare and transact for the shopper.

- **Assistant → actor.** Shopping agents take a brief ("lightweight road bike under \$2,000, delivered by Friday"), search across merchants and complete checkout within user-set limits.
- **In-chat checkout.** Gemini/Google AI Mode, ChatGPT and Perplexity have become commerce channels.
- **Open protocols** let agents transact safely:
  - **UCP (Universal Commerce Protocol)**, led by Google with Shopify, Etsy, Walmart, Target and Wayfair. Merchant-hosted, discovered via a `/.well-known/ucp` manifest, with REST checkout-session lifecycle endpoints (create, get, update, complete, cancel).
  - **ACP (Agentic Commerce Protocol)**, led by OpenAI and Stripe. Product feeds plus agentic checkout endpoints and delegated payment tokens (Stripe Shared Payment Tokens).
- **Trust controls matter.** Shoppers want human approval for purchases, clear returns and instant human handoff.
- **Data over design.** Catalogs must be machine-readable (JSON-LD, clean feeds, APIs) or they are invisible to agents.

**Implication for Haat:** the headline feature combines an *on-site* agent (Concierge) with an *off-site* agent interface (agent-ready API). This is current industry direction, not a gimmick.

## 2. Features the industry is converging on

| Feature | Evidence (⚠️ = vendor-reported, verify) | Haat decision |
|---|---|---|
| Conversational / agentic shopping | **Verified (Adobe Analytics 2026):** AI-referred retail traffic converted **42% better** in Q1 2026 (rising to **54%–60% higher** by May–July 2026), with **45%–48% longer on-site duration** and **37%–83% higher RPV** | **Headline** (Concierge) |
| Visual (photo) search | ~85 % of consumers expect it ⚠️ (vendor surveys); up to 30 % higher conversion ⚠️ | **Must** (part of Concierge) |
| Hyper-personalization | ~63–65 % of consumers expect personalized recommendations ⚠️ (vendor surveys) | **Should** (recommendations, "complete the look") |
| Flexible payments, wallets, BNPL | **Verified (Worldpay Global Payments Report 2025):** Digital wallets account for **56% of global e-commerce transaction value** (\$13.8T total online + POS volume) | **Must**: bKash/Nagad via SSLCommerz, Stripe cards; BNPL is *Won't (this term)* |
| AR try-on / 3D | Reduces returns in fashion and furniture ⚠️ | **Could**: 3D/AR viewer for selected décor items via `<model-viewer>` |
| Live shopping | Fast growth in social commerce ⚠️ | **Won't (this term)**, listed as future work |
| Machine-readable catalog | JSON-LD, AI sitemaps, real-time APIs | **Must** (schema.org Product/Offer, `llms.txt`, agent API) |
| Real-time fulfillment answers | Agents ask "can SKU X reach postcode Y by Thursday?" | **Should**: delivery estimate API per district |

## 3. Industry benchmarks to design against

| Benchmark | Value | Source | Use in Haat |
|---|---|---|---|
| Average e-commerce conversion rate | ~2–3 % (often ~2.2–2.5 %) | Industry aggregates ⚠️ | Funnel KPI baseline in the analytics dashboard |
| Cart abandonment rate | **70.22%** (Baymard long-term average — verified) | Baymard Institute (primary) | Checkout UX targets: guest checkout, no surprise fees |
| Top abandonment reason | **39%–40%** cite extra costs too high (shipping, tax, fees); **12%** couldn't calculate total upfront (verified) | Baymard Institute (primary) | Show shipping and fees **in the cart**, before checkout |
| Core Web Vitals: LCP | Good ≤ 2.5 s (p75) | web.dev (Google) | Haat target: < 2.0 s |
| Core Web Vitals: INP | Good ≤ 200 ms | web.dev | Haat target: < 150 ms |
| Core Web Vitals: CLS | Good ≤ 0.1 | web.dev | Haat target: < 0.05 |
| Mobile vs desktop | Mobile converts at about half the desktop rate and abandons more | Industry aggregates ⚠️ | Mobile-first design, one-hand checkout |

## 4. Competitor scan

| Competitor | Type | Strengths | Gaps Haat exploits |
|---|---|---|---|
| **Daraz** (BD market leader) | Mass marketplace | Reach, logistics, bKash | Noisy UX, weak curation, keyword search |
| **Aarong** | Single-brand lifestyle retailer | Authentic, strong brand | Single vendor, basic search, no AI |
| **Etsy** | Global handmade marketplace | Curation, maker stories | Few Bangladeshi sellers, USD only, no local payments |
| **Shopify stores** (Dawn theme as reference) | Single-merchant SaaS | Polished checkout, apps | Not a marketplace; AI features are add-ons |
| **Amazon (Rufus)** | AI shopping assistant | Mature conversational shopping | Generic catalog, not local |

Phase 1 action: run the `firecrawl-competitive-intel` and `firecrawl-website-design-clone` skills on Daraz, Aarong and Etsy to capture design patterns, then run the Lighthouse benchmark protocol from [11-benchmarking-plan.md](./11-benchmarking-plan.md).

## 5. Open-source reference platforms (studied, not necessarily used)

| Platform | Stack | Licence | Take-away |
|---|---|---|---|
| Medusa v2 | TypeScript/Node, Postgres, modules + workflows | MIT (core) | Module boundaries (cart, order, inventory, pricing), workflow pattern for checkout |
| Saleor | Python/Django, GraphQL | BSD-3 | Multi-channel and multi-currency modeling |
| Vendure | TypeScript/NestJS, GraphQL | GPLv3 / commercial | Plugin architecture, B2B permissions |
| Next.js Commerce (Vercel) | Next.js reference storefront | MIT | Storefront performance patterns (RSC, caching, image optimization) |

Why we build our own backend instead of adopting one is recorded in ADR-002 in [10-tech-stack-and-adrs.md](./10-tech-stack-and-adrs.md).

## 6. Karpathy's `autoresearch` (methodology research)

- Repo: https://github.com/karpathy/autoresearch (MIT, March 2026)
- Idea: an AI agent edits **one file**, runs a **fixed-budget** experiment, measures **one metric** against a **fixed evaluator**, keeps the change if it improved (git advance) or discards it (git reset), logs to `results.tsv`, and repeats. The human programs `program.md`, not the code.
- The original targets single-GPU LLM training (metric `val_bpb`, 5-minute budget, NVIDIA GPU required).
- **Our machine has no NVIDIA GPU** (AMD Ryzen 5 PRO 4650U, ~7 GB RAM), so we adapt the *pattern* to CPU-friendly web problems. See [12-autoresearch-plan.md](./12-autoresearch-plan.md).

## 7. Sources

- karpathy/autoresearch README and `program.md`: https://github.com/karpathy/autoresearch
- Core Web Vitals thresholds: https://web.dev/articles/vitals
- Baymard Institute cart abandonment: https://baymard.com/lists/cart-abandonment-rate
- UCP and ACP overviews: Google and Stripe developer documentation (verify current spec versions in Phase 4)
- Trend articles (vendor/agency blogs, used for direction only): commercetools, Digital Commerce 360, Forbes, Productsup, nShift, Worldpay. Full redirect links are in the session transcript under [`prompts/sessions/`](../prompts/sessions/).
