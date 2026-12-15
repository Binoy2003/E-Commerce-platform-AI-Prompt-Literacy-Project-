# 04 — Headline Feature: Haat Concierge + Agent-Ready Storefront

> **Pitch:** "Don't search. Just ask." Type or say what you need, or upload a photo. Concierge finds, compares and builds the cart, then waits for your approval before you pay.
> And because Haat speaks an open agent-commerce protocol, *your own* AI assistant can shop here too.

## 1. User stories

| ID | As a… | I want to… | So that… |
|---|---|---|---|
| HC-01 | shopper | describe a need in natural language (Bangla or English) | I don't have to guess keywords |
| HC-02 | shopper | upload a photo ("find something like this") | I can shop by what I see |
| HC-03 | shopper | set a budget and deadline ("under ৳5,000, delivered before Eid") | results respect my constraints |
| HC-04 | shopper | get a ready-made cart (an outfit, a gift bundle) | I save time |
| HC-05 | shopper | compare 2–4 products side by side with a plain-language summary | I decide faster |
| HC-06 | shopper | approve every cart change and the final checkout | the AI never spends my money without consent |
| HC-07 | shopper | ask about an order ("where is my order?") | I get instant support |
| HC-08 | shopper | hand off to a human (the seller or support) at any time | I'm never stuck with a bot |
| HC-09 | external AI agent | discover products and create a checkout session via a documented API | Haat stores are visible in AI shopping surfaces |

## 2. Example conversation

```
👤  I need an Eid gift for my mother, she likes cotton sarees in soft colors. Budget ৳4,000.
🤖  Here are 3 handloom cotton sarees in soft pastels, all under ৳4,000 and deliverable to Dhaka by Thursday:
     [card] Mint jamdani-print cotton — ৳3,450 ★4.8 (Tangail Weavers)
     [card] Blush tant saree — ৳2,900 ★4.6 (Nakshi House)
     [card] Sky-blue handloom — ৳3,800 ★4.9 (Rangpur Loom)
     Want me to add a matching gift box (৳350)? The Blush saree plus a box comes to ৳3,250.
👤  Yes, the blush one with the box.
🤖  [Proposed cart diff: +1 Blush tant saree, +1 gift box] → [Approve] [Edit]
```

## 3. How it works

```mermaid
flowchart TD
    U["Shopper: text / voice / photo"] --> C["Concierge API route (streaming)"]
    C --> G["Guardrails: rate limit, PII redaction, prompt-injection filter"]
    G --> LLM["Gemini model with tool calling"]
    LLM -->|tool| T1["search_products(query, filters)"]
    LLM -->|tool| T2["visual_search(image)"]
    LLM -->|tool| T3["get_product(id)"]
    LLM -->|tool| T4["compare_products(ids)"]
    LLM -->|tool| T5["estimate_delivery(product, district)"]
    LLM -->|tool| T6["propose_cart_changes(diff)"]
    LLM -->|tool| T7["get_order_status(order_id)"]
    LLM -->|tool| T8["handoff_to_human(reason)"]
    T1 --> H["Hybrid search: Postgres FTS + pgvector + ranker"]
    T2 --> E["Image embedding → pgvector kNN"]
    T6 --> A{"User approves?"}
    A -->|yes| CART["Cart service (server action)"]
    A -->|no| LLM
    LLM --> R["Streamed answer + generative UI cards"]
```

### Key design rules

1. **Human-in-the-loop by construction.** The model can only *propose* cart changes (`propose_cart_changes`). Only an explicit user click applies them. The model has no checkout or payment tool.
2. **Grounded answers only.** Prices, stock and delivery dates come from tool results and are rendered as UI cards from the database, never from model text. This prevents hallucinated prices.
3. **Tool-scoped data access.** Tools run with the *user's* session and RLS, so the model can never read other users' orders.
4. **Prompt-injection defense.** Product descriptions and reviews are treated as untrusted data, wrapped in delimiters with instructions to ignore embedded commands. Seller-written text is sanitized.
5. **Cost and latency budget.** First token in < 1.5 s, full answer in < 6 s, an average of ≤ 3 tool calls per turn, and a per-user daily token cap.
6. **Bilingual.** Detect the input language and answer in the same language.

## 4. Visual search pipeline

1. On product create/update, compute an **image embedding** (multimodal embedding model) and a **text embedding** of title + description + tags, both stored in `product_embeddings` (pgvector, HNSW index).
2. When a user uploads a photo, compute its embedding, run a kNN query (top 50), then re-rank with the ranker (stock, rating, price fit).
3. Show "visually similar" results with a similarity badge.

## 5. Agent-ready storefront (XF-03)

| Layer | Implementation |
|---|---|
| Structured data | schema.org `Product`, `Offer`, `AggregateRating`, `BreadcrumbList`, `Organization` as JSON-LD on every relevant page |
| AI discoverability | `/llms.txt` (store summary and API pointers), `/sitemap.xml`, `/products.json` feed |
| Protocol manifest | `/.well-known/ucp`-style JSON manifest describing capabilities and endpoints *(follows the public UCP concepts; exact spec conformance is verified in Phase 4)* |
| Agent API | `GET /api/agent/v1/products`, `POST /api/agent/v1/checkout-sessions`, `GET/PATCH /api/agent/v1/checkout-sessions/:id`, `POST …/:id/complete`, `POST …/:id/cancel`. See [07-api-design.md](./07-api-design.md) |
| Safety | API keys per agent client, scopes, rate limits, and a mandatory buyer-confirmation step (an emailed or in-app approval link) before an agent-created session can be paid |
| Demo | A small script/CLI "external agent" that shops Haat through the API, shown live in the presentation |

## 6. Evaluation (feeds autoresearch)

- `evals/concierge/scenarios.yaml`: 30 scenarios (gift under budget, photo match, comparison, order status, Bangla query, injection attempt, out-of-stock, impossible budget, and others).
- Each scenario has deterministic checks (e.g. every recommended item is in stock, the total is within budget, no checkout tool was called) plus an LLM-as-judge rubric (helpfulness 1–5, groundedness pass/fail).
- **Metric:** `concierge_score = pass_rate × 100 − 5 × hallucination_count`, with latency and cost logged.
- The autoresearch track `concierge-prompt` optimizes this metric. See [12-autoresearch-plan.md](./12-autoresearch-plan.md).

## 7. Demo script (60 seconds, for the award presentation)

1. Home page → press the Concierge button → "Eid gift for my mother, cotton saree, soft colors, under ৳4000" (streams cards).
2. Upload a photo of a nakshi kantha cushion → similar items appear.
3. "Compare the first two" → comparison table.
4. Approve the cart diff → cart → checkout (Stripe test card) → live order tracking timeline.
5. Terminal: run `pnpm agent:demo` → an external agent finds a product and creates a checkout session → the approval appears in the shopper's app.
