# 01 — Vision & Concept

## 1. One-liner

**Haat is a multi-vendor marketplace for Bangladeshi makers and independent brands. You tell its AI concierge what you need, and it builds the cart for you.**

## 2. Problem

| Who | Pain today |
|---|---|
| Shoppers (in Bangladesh and the diaspora) | Big marketplaces (e.g. Daraz) are noisy and discount-driven, and authentic handmade or local-brand products are hard to find. Search is keyword-only: "something for my mother's Eid, under ৳3000" returns nothing useful. |
| Small makers and brands | Running a Facebook/Instagram shop means DMs, manual order tracking and no proper storefront. Big marketplaces bury small sellers. |
| The industry in 2026 | Shoppers increasingly start in AI assistants (Gemini, ChatGPT) instead of search engines. Stores that AI agents cannot read or transact with become invisible (see [02-market-research.md](./02-market-research.md)). |

## 3. Solution

1. A **beautiful, fast, multi-vendor storefront** with every required workflow: accounts, catalog, cart, checkout, order tracking, product management and real-time messaging.
2. **Haat Concierge** (headline): a conversational, multimodal shopping agent. It understands intent, budget and photos, searches semantically, compares products, builds a cart, and asks for your approval before checkout.
3. **Agent-ready storefront**: structured data, `llms.txt`, and a protocol-style commerce API, so *outside* AI agents can discover and buy from Haat stores.

## 4. Niche & catalog

Curated lifestyle marketplace with five launch categories:

| Category | Examples |
|---|---|
| Fashion | Saree, panjabi, kurti, fusion wear |
| Home & décor | Nakshi kantha, jute rugs, terracotta |
| Handicrafts & gifts | Brass, bamboo, pottery |
| Beauty & wellness | Local skincare, natural soaps |
| Food & specialty | Tea, honey, spices (non-perishable) |

Seed data: about 300 products across 12 demo sellers, with generated images and descriptions (labeled as demo data).

> [!NOTE]
> The niche is a recommendation, not a fixed choice. See [16-risks-and-open-decisions.md](./16-risks-and-open-decisions.md). The architecture is niche-agnostic.

## 5. Personas

| Persona | Goals | Key features |
|---|---|---|
| **Nusrat, 24, Dhaka, student**, mobile-first | Find gifts quickly on a budget, pay with bKash | Concierge, mobile UI, bKash, wishlist |
| **Rafiq, 38, Toronto, diaspora** | Buy authentic Bangladeshi products for family events | Bangla/English, USD pricing, Stripe, order tracking |
| **Shathi, 31, seller** (handloom brand) | Sell without DM chaos, manage stock, answer questions | Seller dashboard, messaging, analytics |
| **Admin** (platform operator) | Moderate sellers and products, resolve disputes | Admin console, moderation queue, audit log |
| **External AI agent** (e.g. Gemini shopping) | Query the catalog and complete a checkout for its user | Agent commerce API, structured data |

## 6. Positioning

Illustrative positioning on two axes: **catalog** (generic vs curated/authentic) and **shopping experience** (keyword search vs AI-native).

| | Keyword search | AI-native shopping |
|---|---|---|
| **Curated / authentic** | Aarong, Etsy (boutique and handmade) | **Haat (target position)** |
| **Generic catalog** | Daraz (mass marketplace) | Amazon (AI generalist, e.g. Rufus) |

## 7. Success metrics (for the project demo)

| Area | Metric | Target |
|---|---|---|
| Quality | Required functional requirements implemented and tested | 7 / 7 |
| Performance | LCP (p75, mobile, 4G throttled) | < 2.0 s (the brief requires < 2 s page load) |
| Accessibility | Lighthouse a11y / axe critical issues | ≥ 95 / 0 |
| Concierge | Task success on the 30-scenario eval set | ≥ 85 % |
| Search | NDCG@10 on the labeled query set | Beat the keyword-only baseline by ≥ 20 % |
| Process | Prompts logged, sessions exported | 100 % of sessions |
| Demo | End-to-end demo without errors | Under 5 minutes |
