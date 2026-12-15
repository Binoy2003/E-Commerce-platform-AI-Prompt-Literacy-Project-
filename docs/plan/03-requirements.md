# 03 — Requirements & Feature Backlog

Priorities use **MoSCoW**: **M**ust, **S**hould, **C**ould, **W**on't (this term).
IDs are referenced in commits, tests and PRs.

## 1. Required functional requirements (from the brief) → traceability

| Brief requirement | ID | Detailed acceptance criteria | Priority | Phase |
|---|---|---|---|---|
| **User Accounts**: register, log in, manage profiles (Customer and Admin/Seller roles) | FR-AUTH-01 | Email + password sign-up with email verification | M | 1 |
| | FR-AUTH-02 | Google OAuth sign-in | S | 1 |
| | FR-AUTH-03 | Roles: `customer`, `seller`, `admin`, enforced by RLS and middleware | M | 1 |
| | FR-AUTH-04 | Profile: name, avatar, phone, addresses (multiple, with a default) | M | 1 |
| | FR-AUTH-05 | "Become a seller" onboarding (store name, slug, logo, payout info) with admin approval | M | 3 |
| | FR-AUTH-06 | Password reset; session management | M | 1 |
| **Product Catalog**: browse, search, filter by category, price, rating | FR-CAT-01 | Category tree pages with SSR, pagination or infinite scroll | M | 2 |
| | FR-CAT-02 | Filters: category, price range, rating ≥ N, seller, in-stock; sort by relevance, price, newest, rating | M | 2 |
| | FR-CAT-03 | Keyword search with typo tolerance (Postgres FTS + trigram) | M | 2 |
| | FR-CAT-04 | Semantic search (pgvector embeddings) blended with keyword search (hybrid) | S | 4 |
| | FR-CAT-05 | Product page: gallery, variants (size/color), stock, seller card, reviews, JSON-LD | M | 2 |
| **Shopping Cart**: add/remove, update quantities, total cost | FR-CART-01 | Add/remove items, guest cart in a cookie merged into the user cart on login | M | 2 |
| | FR-CART-02 | Quantity stepper bounded by stock; optimistic UI | M | 2 |
| | FR-CART-03 | Totals: subtotal, shipping estimate, discount, tax/VAT, grand total, all shown **in the cart** | M | 2 |
| | FR-CART-04 | Multi-seller cart split into per-seller shipments | M | 2 |
| **Checkout & Payment**: shipping details, secure online payment | FR-PAY-01 | Address form with Bangladesh division/district/upazila picker; international address option | M | 2 |
| | FR-PAY-02 | Stripe Checkout or Payment Element (test mode), international/diaspora card fallback | S | 2 |
| | FR-PAY-03 | SSLCommerz sandbox (bKash, Nagad, Rocket, Upay, BD cards) in BDT (primary BD gateway; see [21](./21-bangladesh-market-spec.md)) | M | 2 |
| | FR-PAY-04 | Cash on Delivery (COD — primary BD checkout rail with Dhaka/Outside-Dhaka zone fees & open-box check) | M | 2 |
| | FR-PAY-05 | Webhook-verified payment confirmation; idempotent order creation | M | 2 |
| **Order Tracking**: past orders, delivery status | FR-ORD-01 | Order history list with filters | M | 2 |
| | FR-ORD-02 | Status timeline: `pending → paid → processing → shipped → out_for_delivery → delivered` (plus `cancelled`, `refunded`) | M | 2 |
| | FR-ORD-03 | Live status updates via Realtime; email on each change | S | 3 |
| | FR-ORD-04 | Cancel before shipping; request return after delivery | S | 3 |
| **Product Management**: admins/sellers add, update, remove products, manage stock | FR-PM-01 | Seller CRUD for products, variants and images (drag-and-drop upload) | M | 3 |
| | FR-PM-02 | Stock per variant, low-stock alerts, stock history | M | 3 |
| | FR-PM-03 | Seller order queue: accept, mark shipped (tracking number) | M | 3 |
| | FR-PM-04 | Admin: approve sellers, moderate products, feature products | M | 3 |
| | FR-PM-05 | AI-assisted listing: generate title, description and tags from a photo (seller reviews before publishing) | S | 4 |
| | FR-PM-06 | CSV bulk import | C | 5 |
| **Messaging Service**: real-time buyer ↔ seller/support | FR-MSG-01 | Conversation per (buyer, seller, optional product/order) | M | 3 |
| | FR-MSG-02 | Real-time delivery (Supabase Realtime), typing indicator, read receipts | M | 3 |
| | FR-MSG-03 | Attach a product or order card and images to messages | S | 3 |
| | FR-MSG-04 | Support inbox (admin) and escalation from the Concierge to a human | S | 4 |
| | FR-MSG-05 | Unread badges, email notification if unread after 10 minutes | S | 3 |

## 2. Required non-functional requirements → measurable targets

| Brief requirement | ID | Measurable target | Verified by |
|---|---|---|---|
| **Performance**: pages load in under 2 s with multiple active users | NFR-PERF-01 | LCP p75 < 2.0 s on mobile (simulated 4G) for home, PLP, PDP and cart | Lighthouse CI, Vercel Speed Insights |
| | NFR-PERF-02 | INP < 150 ms, CLS < 0.05 | Lighthouse CI, web-vitals RUM |
| | NFR-PERF-03 | Catalog API p95 < 300 ms at 100 concurrent virtual users, error rate < 1 % | k6 load test |
| **Security**: encrypted passwords, HTTPS | NFR-SEC-01 | Passwords hashed (bcrypt via Supabase Auth); never stored or logged in plaintext | Code review, auth configuration |
| | NFR-SEC-02 | HTTPS everywhere, HSTS, strict CSP, secure cookies | securityheaders.com grade A |
| | NFR-SEC-03 | RLS on all tables; OWASP Top 10 mitigations | Supabase advisor, OWASP ZAP baseline scan |
| | NFR-SEC-04 | Payment data never touches our servers (Stripe/SSLCommerz hosted fields); webhook signatures verified | Code review |
| | NFR-SEC-05 | Rate limiting on auth, search, Concierge and agent API | Tests |
| **Usability**: clean, intuitive, mobile-friendly | NFR-UX-01 | Mobile-first responsive layouts (360 px → 1440 px) | Playwright visual tests |
| | NFR-UX-02 | WCAG 2.2 AA; Lighthouse accessibility ≥ 95; 0 critical axe issues | axe, Lighthouse |
| | NFR-UX-03 | Bangla and English interface | i18n tests |
| | NFR-UX-04 | Checkout completable in ≤ 3 steps; guest checkout allowed | UX review |
| **Reliability**: high availability, error handling, backups | NFR-REL-01 | Error boundaries on every route; friendly error pages; Sentry alerts | Manual and Sentry |
| | NFR-REL-02 | Daily automated database backups plus a documented restore drill | Supabase backups, runbook |
| | NFR-REL-03 | Idempotent webhooks; retries with backoff for email and AI calls | Tests |
| | NFR-REL-04 | Health-check endpoint plus uptime monitor | UptimeRobot or Better Stack |
| **Scalability**: more products and users over time | NFR-SCALE-01 | Stateless app tier (serverless), CDN for static assets and images | Architecture review |
| | NFR-SCALE-02 | Indexed queries (no sequential scans on hot paths); cursor pagination | `EXPLAIN ANALYZE` checks |
| | NFR-SCALE-03 | Seed-scale test: 10,000 products and 1,000 users with targets still met | k6 at scale |

## 3. Extra features (beyond the brief)

| ID | Feature | Why (industry or award value) | Priority | Phase |
|---|---|---|---|---|
| XF-01 | **Haat Concierge** (agentic AI shopping assistant) | Headline. See [04](./04-headline-feature.md) | M | 4 |
| XF-02 | **Visual search** (upload a photo, find similar items) | Strong industry demand | M | 4 |
| XF-03 | **Agent-ready storefront** (UCP-style API, `llms.txt`, JSON-LD) | Agentic commerce readiness | M | 4 |
| XF-04 | Reviews and ratings with photos, plus an AI review summary | Social proof | M | 2–4 |
| XF-05 | Wishlist and "notify me when back in stock" | Retention | S | 2 |
| XF-06 | Coupons and promo codes, seller discounts | Conversion | S | 3 |
| XF-07 | Recommendations: "similar items", "complete the look", recently viewed | Personalization | S | 4 |
| XF-08 | Seller analytics dashboard (revenue, conversion, top products) | Seller value, looks impressive | S | 3 |
| XF-09 | Admin analytics (GMV, funnel vs the industry benchmark of ~2–3 % conversion) | Benchmark storytelling | S | 5 |
| XF-10 | Dark mode, Bangla/English, BDT/USD currency switch | Beauty and reach | S | 1–2 |
| XF-11 | PWA: installable, offline shell, push notifications for order updates | Mobile-first | C | 5 |
| XF-12 | Abandoned-cart reminder email | Industry-standard recovery | C | 5 |
| XF-13 | 3D/AR product viewer (`<model-viewer>`) for a few décor items | "Wow" factor | C | 5 |
| XF-14 | Delivery-date estimator by district | Fulfillment transparency | C | 4 |
| XF-15 | Command palette (⌘K) for search and navigation | Delight | C | 5 |
| XF-16 | Live shopping, BNPL, loyalty points | Future work | W | — |
| XF-17 | **AI Virtual Dress Trial** ("Try On This Outfit" — free HF ZeroGPU `CatVTON` + `<canvas>` resize + 4 BD model presets + offline 2D drape fallback; see [24](./24-mind-bending-features-research.md)) | Mind-bending fashion wow factor; 0 local GPU, \$0 cloud | M | 4 |
| XF-18 | **AI *Dor-Dam* (BD *Haat* Bargain & Bundle Negotiator)** with server-enforced seller floor price & single-use 15-min coupon (`RT-22`) | Authentic Bangladeshi market magic + gamified conversion; 0 GPU, \$0 Gemini Flash Free | M | 4 |
| XF-19 | **Voice-First Bangla / Banglish / English Shopping** ("বলে কিনুন" via browser Web Speech API `bn-BD` + Concierge) | Effortless hands-free mobile BD shopping; 0 KB ML weight, 0 GPU, \$0 | M | 4 |
| XF-20 | **"See It in Your Dhaka Room" 2D Visualizer + Gemini Vision Stylist** (HTML5 60fps canvas + shadow blend + room palette check) | Solves home/craft return hesitation on budget phones (replaces heavy 3D WebGL!) | S | 4 |
| XF-21 | **South Asian Smart Fit & Size Predictor** ("My Exact Fit" — deterministic TS sizing + Dhaka-summer fabric shrink tip) | Cuts fashion returns; < 1ms CPU, \$0 | S | 4 |
| XF-22 | **Commercial API Gateway & Scoped Key Lifecycle** (`/api/v1/*`: Catalog, BD Geo/Shipping Quote, Smart Fit, AI Micro-APIs; SHA-256 hashed `hk_test_`/`hk_live_` keys, 24h rotation, instant revoke; see [25](./25-api-monetization-platform.md)) | Turns Haat into a monetizable BD Commerce-as-a-Service platform | M | 4 |
| XF-23 | **Self-Serve Developer Portal & Interactive Scalar OpenAPI Docs** (`/developers`, `/developers/dashboard` — keys, live usage metering, BDT/USD calculator, copy-paste SDK snippets) | Stripe-grade developer experience & judge wow factor | M | 4 |
| XF-24 | **API Subscriptions, Metering & Quota Enforcement** (Sandbox ৳0 / Starter ৳1,499 / Growth ৳4,999 via SSLCommerz Sandbox, Stripe Billing Test & Docker simulator; Postgres `UNLOGGED` RPM + monthly quota + `RateLimit-*` headers) | Complete SaaS API monetization on \$0 infra | S | 4 |
| XF-25 | **Signed Outbound Webhooks with Anti-SSRF Guard** (`order.*`, `shipment.updated`, `inventory.low_stock` with HMAC-SHA256 signing, delivery inspector, test-event button, private-IP SSRF block) | Essential B2B/ERP integration feature | S | 4 |

## 4. Out of scope (explicit)

Real money movement (everything runs in test/sandbox mode), real courier integrations (simulated status progression), tax compliance beyond a flat VAT model, native mobile apps.
