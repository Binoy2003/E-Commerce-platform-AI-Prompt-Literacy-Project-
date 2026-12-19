# 28 — Enriched Role Dashboards & Haat Ad Market ("Sponsored Listings")

> **Status:** Phase 4.5 specification (2026-12-19). Extends the 6-role RBAC matrix (`DEC-002`, `docs/plan/17-multi-agent-orchestration.md`) with an Ads Manager / Advertiser portal and a first-party retail-media marketplace.
> **Related:** [`21-bangladesh-market-spec.md`](./21-bangladesh-market-spec.md) · [`25-api-monetization-platform.md`](./25-api-monetization-platform.md) · [`27-colab-qwen4-worker.md`](./27-colab-qwen4-worker.md) · [`BRAND_ASSETS.md`](../trackers/BRAND_ASSETS.md)

---

## 1. Role Dashboard Matrix

**Shared rules for every role dashboard:** role-scoped landing route from `ROLE_PANEL_ROUTES`, ≤ 6 first-screen KPI cards, mobile-first BDT (`৳` / integer `*_paisa`) with EN/BN parity, one clear primary action per module, and every query executed through `asUser()` PostgreSQL RLS — never UI-only hiding.

| Role | Primary job-to-be-done | Must-have first-screen modules | Key actions / endpoints | Scope & guardrails |
|---|---|---|---|---|
| **Customer** | Track purchases, reorder, manage delivery & trust | Active order timeline, bag & wishlist, saved BD address book, verified reviews pending, Concierge/messages, support tickets | Track order, cancel/return, submit verified review, manage addresses, message seller (`/api/account/addresses`, `/api/reviews`, `/api/wishlist`) | Own rows only (`user_id = auth.uid()`); no seller/catalog access |
| **Seller** | Run the workshop: sell, stock, fulfil, grow | GMV & order KPIs, order queue (accept → packed → shipped), low-stock alerts, listing/moderation status, earnings & payout schedule, Sponsored Listings shortcut (spend / CPC / ROAS) | Create/edit product & variants, adjust inventory, accept/ship with courier tracking, launch/pause own ad campaigns (`/api/seller/*`, `/api/ads/campaigns`) | Own `seller_id` via RLS; ads require moderation; cannot approve ads or change roles |
| **Vendor Staff** | Fulfil the assigned workshop's stock & packing | Assigned workshop header, in-hand / reserved / available stock table, low-stock filter, quick stock edit, recent `stock_movements`, pack-to-ship queue | Update `on_hand` / threshold (`/api/rbac/staff-stock`), mark packed | Strictly assigned `seller_id` (`vendor_staff_members` + `haat_is_vendor_staff_for()`); no pricing, payouts, ads or staffing |
| **Manager** | Keep catalog, orders & ads healthy | Pending product moderation queue, pending ad approval queue, order ops board, seller approval requests, ad revenue KPIs + placement breakdown | Approve/reject/pause products, approve/reject (with reason)/pause ad campaigns (`/api/rbac/moderate-product`, `/api/ads/moderate`) | All products/orders/ads; no user role elevation or API key management |
| **Support** | Resolve buyer issues fast | Order lookup (all orders), customer contact inbox, return/refund queue, canned bilingual replies, escalation handoff | Read orders, reply & escalate, create refund request | Read-only orders + inbox; cannot mutate catalog, prices, ads or roles |
| **Super Admin** | Govern people, money, security & platform health | Users & roles, staff assignments, audit timeline, platform revenue (Ads + API MRR), abuse/rate-limit spikes, health checks | Change roles, suspend accounts/keys/campaigns, review audit log (`/api/admin/users/role`, `/api/admin/staff-assignments`) | Full access, every mutation written to `admin_audit_logs`; last-admin and self-demotion guards |
| **Advertiser / Ads Manager** | Buy measurable visibility for a shop or product | KPI row (**Active Campaigns, Total Budget, Spend, Impressions, Clicks, CTR**), Launch Campaign form, campaign table with status badges, pause/resume controls, placement pitch + moderation SLA | Launch campaign (`POST /api/ads/campaigns`), pause/resume (`PATCH /api/ads/campaigns/:id`), review rejection reasons | Own campaigns only (seller = own `seller_id`; admin = all); **never self-approves**; spend debited only via atomic server-side click billing |

### Why these modules (research grounding)

- **Role-specific homes beat one generic dashboard.** Separate task-oriented workspaces with progressive disclosure reduce time-to-task and cognitive load; dashboards should show the few decisions a role actually makes, not every table ([Nielsen Norman Group — Dashboard UX](https://www.nngroup.com/articles/dashboard-design/)).
- **Marketplace sellers expect self-serve promotion inside the seller center.** Daraz's Seller Center and Daraz Marketing Solutions expose Sponsored Search, display placements and real-time bidding directly to sellers; Daraz ranks promoted products by a combination of **bid price and quality score** ([Daraz Marketing Solutions](https://cdn2.f-cdn.com/files/download/216914332/Daraz%20Marketing%20Solutions.pdf), [Daraz Seller Center](https://sellercenter.daraz.com.bd/)).
- **Bangladesh is mobile-first and price-sensitive.** ~82.8M internet users and ~64M social-media ad reach at end-2025; e-commerce is still only ~2–3% of retail, so seller tools must be lightweight, BDT-first and Bangla-capable ([BBF Digital](https://bbf.digital/from-presence-to-dominance-de-risking-bangladeshs-next-digital-advertising-growth-curve), [The Business Standard — Ben Yi interview, Jan 2026](https://www.tbsnews.net/economy/bangladesh-can-easily-reach-double-digit-e-commerce-penetration-coming-years-ben-yi-1342921)).
- **Least privilege + visible status builds trust.** Support/Manager/Admin separation, rejection reasons and an immutable audit trail follow RBAC least-privilege practice and Baymard-style transparency expectations for marketplace trust ([OWASP Access Control Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Access_Control_Cheat_Sheet.html), [Baymard — Trust & Credibility](https://baymard.com/blog)).

---

## 2. Haat Ad Market — "Sponsored Listings"

A first-party, self-serve **retail-media** marketplace where approved sellers (and future brand advertisers) bid CPC to promote products/shops on Haat. Revenue is BDT, settled by one of two rails: (a) prepaid campaign wallet via SSLCommerz sandbox (bKash/Nagad/card) or (b) deduction from the seller's pending payout ledger (lower fees, default). All amounts are integer **paisa** (`*_paisa`).

### 2.1 Placements

| Placement ID | Surface | Format & slot capacity | Serving logic | Guardrails |
|---|---|---|---|---|
| `home_hero` | Homepage top hero carousel | 1–2 sponsored slides (after organic hero slide); 1440×720 / 720×900 mobile art | CPC auction among active, approved campaigns targeting this placement; category relevance boost | Max 1 sponsored slide per 3 organic slides; pause during checkout/trust flows |
| `shop_top` | `/shop` catalog header | 1 banner (970×250 desktop, 720×180 mobile) | CPC auction; categories matched to active shop filters first | Never push organic results below the fold; brand-safe creative scan |
| `search_sponsored` | `/shop` & `/products` search results | Max 2 sponsored cards per results page (positions 1 & 6) | CPC auction blended with query relevance (EN/BN/Banglish normalized), mirrors Daraz Sponsored Search slots | Clearly labeled "Sponsored" / "স্পনসরড"; excluded from organic ranker evals |
| `pdp_related` | Product detail page related rail | 1 sponsored card in related products | Same-category/ complementary-category auction; excludes the viewed product and same-seller hijack of own PDP | Never shown for out-of-stock products; no competing counterfeit claims |

### 2.2 Data model (Phase 4.5 migrations `0015_ads.sql`)

- `ad_campaigns`: `id`, `seller_id`, `created_by`, `name`, `placement` (enum above), `headline_en/bn`, `target_url`, `bid_cpc_paisa`, `daily_budget_paisa`, `total_budget_paisa`, `spent_paisa`, `spent_today_paisa`, `daily_window_start` (Asia/Dhaka date), `status` (`pending_approval | active | paused | rejected | exhausted`), `rejection_reason`, `approved_by`, `approved_at`, timestamps; ENABLE + FORCE RLS.
- `ad_events` (append-only, partitioned-ready): `id`, `campaign_id`, `placement`, `event_type` (`impression | click | conversion`), `occurred_at`, `ip_hash` (never raw IP), `ua_hash`, `dedupe_key`, `billed_paisa`, `order_id`. UNLOGGED rate-limit table reused for request throttling.
- `ad_moderation_log`: `id`, `campaign_id`, `actor_id`, `action`, `reason`, `previous_status`, `created_at` — mirrored into `admin_audit_logs`.
- RLS: sellers read/write own campaigns (`seller_id` owned by `auth.uid()` or assigned via admin); managers/admins read all and write status via `POST /api/ads/moderate`; buyers/public have no direct table access.

### 2.3 CPC auction ranking

**Eligibility gate (server-only):** campaign `status = 'active'`, moderation approved, seller approved, product in stock, `spent_today_paisa < daily_budget_paisa`, `spent_paisa < total_budget_paisa`, placement matches, advertiser not frequency-capped for this user.

**Ad Rank (higher wins):**

```
qualityScore ∈ [1, 10] =
    0.30 × creative/query-page relevance (normalized EN/BN/Banglish match)
  + 0.30 × predicted CTR (historical placement/category CTR, Bayesian-smoothed)
  + 0.20 × landing quality (PDP completeness, stock, delivery ETA, price sanity)
  + 0.20 × seller trust (verified, rating, low cancellation, clean moderation)

adRankPaisa = qualityScore × bid_cpc_paisa
```

**Billing (generalized second-price, GSP):** winner pays the minimum CPC needed to beat the next advertiser's ad rank, floored at the placement minimum (৳1 = 100 paisa) and capped at its own bid:

```
clearingCpcPaisa = min(winner.bidCpcPaisa,
                       max(placementFloorPaisa, ceil(next.adRankPaisa / winner.qualityScore) + 1))
```

Example: Seller A bids ৳12 CPC with quality 8 → adRank 96; Seller B bids ৳15 with quality 5 → adRank 75. A wins and pays `ceil(75/8) + 0.01 ≈ ৳9.39` (rounded to paisa), not ৳12 — incentivizing honest bids while quality score prevents deep-pocketed low-relevance ads from dominating.

### 2.4 Daily & total budget caps

- **Atomic server-side billing:** on a valid click, a single Postgres transaction locks the campaign row (`FOR UPDATE`), re-checks `status`, daily + total remaining, and deducts `clearingCpcPaisa`; if remaining < clearing CPC, mark `exhausted` and stop serving. Balance can never go negative.
- **Daily reset:** `daily_window_start` compared against `current_date` in `Asia/Dhaka`; crossing midnight resets `spent_today_paisa = 0`.
- **Even pacing:** remaining daily budget is spread across the day (`daily_budget / 24` hourly soft cap, ±20% drift) to avoid morning burn-out and improve advertiser ROI.
- **Frequency caps:** max 3 impressions/session and 20 impressions/day per campaign per user; 1 billable click per campaign per `ip_hash` per 24h.
- **Campaign ceiling:** max 20 active/pending campaigns per seller and configurable budget bounds (`daily ≥ ৳100`, `total ≥ daily`, `bid ≥ ৳1`, `total ≤ ৳500,000`) enforced Zod + DB `CHECK` constraints.

### 2.5 Moderation workflow

```
Seller submits  ──▶  pending_approval
                     │  automated pre-checks: Zod schema, Haat-relative or allowlisted HTTPS URL,
                     │  banned-claims & Bangla/English profanity scan, image ratio/size, stock check
                     ▼
Manager / Super Admin queue (SLA: ≤ 4 business hours)
   ├─ approve ──▶ active       (logged: actor, timestamp, previous_status)
   ├─ reject  ──▶ rejected     (reason 5–300 chars shown to advertiser; editable & resubmittable)
   └─ pause   ──▶ paused       (1-click emergency brake, also available on active campaigns)
```

- Only `manager` and `admin` can call `POST /api/ads/moderate`; sellers can never transition their own campaign to `active`.
- Rejected campaigns keep `rejection_reason`; resubmission creates a fresh revision and resets status to `pending_approval`.
- Every decision writes `ad_moderation_log` and `admin_audit_logs`; UI lists pending queue, reason input on Reject, and live campaign pause control.

### 2.6 Fraud, abuse & rate-limit guardrails

1. **Server-authoritative pricing:** auction, clearing CPC, and spend are computed only server-side; client payloads cannot set `spent_paisa` or status `active`.
2. **Click validity:** ignore clicks with missing session cookie, `< 500 ms` since impression, bot user-agent signatures, or same-`ip_hash`+campaign within 24h; invalid clicks never bill and auto-credit disputed charges.
3. **Self-click exclusion:** seller/staff sessions of the owning `seller_id` are never billed; `ip_hash` + `user_id` velocity > 30 clicks/hour quarantines the source.
4. **Anomaly circuit breaker:** campaign CTR > 15% or click-to-order conversion collapse triggers auto-pause (`paused` + moderation flag) for review.
5. **API throttles (`consumeRateLimit`, Postgres UNLOGGED):** campaign create 10/hour/account, campaign list 120/min/user, click/event ingest 120/min/IP, moderation 120/hour/manager, plus same-origin JSON check (`assertSameOriginJson`) on every mutating route, strict Zod schemas, `Cache-Control: no-store`, and `auth()` + live profile role checks inside the DB transaction (pattern proven in `P-071`).
6. **Content & redirect safety:** target URLs limited to Haat internal paths or manually allowlisted HTTPS domains; block `javascript:`, `data:`, open redirects, and raw HTML creatives; render text/asset-only creatives through tokenized components.
7. **Privacy:** store hashed IP/UA only; no PII in `ad_events`; RLS denies buyers direct reads; aggregated reporting only.

### 2.7 API contracts used by the Phase 4.5 UI

| Method & route | Auth | Request body | Success response |
|---|---|---|---|
| `GET /api/ads/campaigns` | `auth()` (seller/admin) | — | `200 { campaigns: AdCampaign[] }` (own scope; `401` if guest) |
| `POST /api/ads/campaigns` | `auth()` seller/admin + same-origin + rate limit | `{ name, placement, headline, targetUrl, bidCpcPaisa, dailyBudgetPaisa, totalBudgetPaisa }` | `201 { campaign }` with `status: "pending_approval"` |
| `PATCH /api/ads/campaigns/:id` | owner seller/admin | `{ status: "active" \| "paused" }` (only pause/resume own; never approve) | `200 { campaign }` |
| `POST /api/ads/moderate` | `manager` / `admin` | `{ campaignId, action: "approve" \| "reject" \| "pause", reason? }` (`reason` required on reject, 5–300 chars) | `200 { campaign }` |
| `GET /api/ads/admin/summary` | `manager` / `admin` | — | `200 { campaigns: AdminAdCampaign[] }` (client derives KPIs & placement breakdown; `401`/`403` handled gracefully) |

UI components still render gracefully when an endpoint returns `401`, an empty list, or a non-JSON error: zero-valued KPIs, empty states, and a localized sign-in/error banner instead of a crash.

### 2.8 Revenue projections — Bangladesh market

**Market context (for planning, not a revenue guarantee):**
- Bangladesh digital ad spend is estimated at **US$3.80B in 2026** (+10.1% YoY, ~8.3% CAGR 2020–2025, forecast **11.8% CAGR to US$5.31B by 2029**) — Research and Markets / PayNXT360, Feb 2026.
- Traditional agency estimates put the **local BD advertising market near ৳40B/year**, with digital growing 15–20% annually and digital projected at ~78% of ad spend by 2029 (The Financial Express, Feb 2025; Statista). Definitions differ across sources, so use ranges.
- BD benchmark CPCs: **৳5–20** typically (fashion/fb ৳5–15, electronics ৳10–25); CTR **~1.0–2.5%** for social/display fashion (KuiperZ via MediaBD 2026; Agent Wise X 2025; Ngital 2025). Haat's on-site high-intent placements sit in this range.

**Model:** `Monthly revenue = MAU × PV/MAU (8) × eligible slots/page (1.5) × fill rate × CTR × CPC`. Seasonality (Ramadan/Eid, 9.9/10.10/11.11) can add **1.5–2.0×** in peak months.

| Scenario | MAU | Filled monthly ad impressions | CTR | Avg CPC (৳) | Monthly revenue (৳) | Annualized (৳) |
|---|---:|---:|---:|---:|---:|---:|
| Conservative (Y1) | 25,000 | 60,000 | 1.0% | 6 | 3,600 | 43,200 |
| **Base (Y1)** | 50,000 | 210,000 | 1.5% | 9 | **28,350** | **340,200** |
| **Base (Y2)** | 150,000 | 630,000 | 1.5% | 9 | **85,050** | **1,020,600** |
| Optimistic (Y2–Y3) | 400,000 | 2,640,000 | 2.2% | 12 | **696,960** | **8,363,520** |

- **Budget-side sanity check:** Base Y1 corresponds to ~35–70 active sellers averaging ৳400–800/month in ad spend (or ~12 brand campaigns at ৳2,500/month), matching early-stage marketplace supply. Optimistic Y2–Y3 assumes ~1,500–3,000 active advertisers or larger brand budgets.
- **Take-rate & fees:** Haat keeps 100% of CPC spend as ad revenue (minus ~1.5–2.5% SSLCommerz wallet/card fee on prepaid top-ups; payout-deduction settlement avoids gateway fees). At Base Y2 this is ~৳1.0M/year pure platform ad revenue; adding the Commercial API plans in [`25-api-monetization-platform.md`](./25-api-monetization-platform.md) gives a diversified, dollar-cost-free revenue stack.
- **Guardrails on monetization:** cap ads per page (never more sponsored than organic above the fold), keep organic ranking independent, and report CTR/fill/ROAS monthly so aggressive ad load cannot erode buyer trust.

---

## 3. Phase 4.5 UI Delivery Map

| Deliverable | Route / file |
|---|---|
| Advertiser / Seller Ad Market dashboard | `app/src/app/[locale]/ads/page.tsx` + `app/src/components/AdsManagerClient.tsx` |
| Manager / Admin Moderation & Revenue dashboard | `app/src/app/[locale]/ads/admin/page.tsx` + `app/src/components/AdsAdminClient.tsx` |
| Dedicated Advertiser login portal | `app/src/app/[locale]/login/advertiser/page.tsx` (uses `RoleLoginView`, redirects to `/${locale}/ads`) |
| API routes + migration `0015_ads.sql` | Backend follow-up tracked in [`TODO.md`](../trackers/TODO.md) Phase 4.5 |

## Sources
- Research and Markets / PayNXT360, *Bangladesh Digital Ad Spend Market Databook Q1 2026* (Feb 2026): https://www.researchandmarkets.com/reports/6217908/bangladesh-digital-ad-spend-market-size-and
- The Financial Express, *Local ad market shifting to digital media* (Feb 2025): https://thefinancialexpress.com.bd/trade/local-ad-market-shifting-to-digital-media-traditional-media-getting-marginalised
- Daraz Marketing Solutions deck (Sponsored Search slots & product-rank bidding): https://cdn2.f-cdn.com/files/download/216914332/Daraz%20Marketing%20Solutions.pdf
- MediaBD Agency, *Bangladesh Advertising Cost Report 2026* (CPC ৳5–20): https://mediabdagency.com/bangladesh-advertising-cost-report-2026
- Agent Wise X, *Bangladesh Digital Marketing Statistics 2025* (benchmark CTR/CPC): https://agentwisex.com/bangladesh-digital-marketing-statistics
- BBF Digital, *Bangladesh digital advertising growth curve* (82.8M internet users, 64M social ad reach, end-2025): https://bbf.digital/from-presence-to-dominance-de-risking-bangladeshs-next-digital-advertising-growth-curve
- The Business Standard, *Ben Yi interview* (e-commerce ~2–3% of BD retail, Jan 2026): https://www.tbsnews.net/economy/bangladesh-can-easily-reach-double-digit-e-commerce-penetration-coming-years-ben-yi-1342921
- Nielsen Norman Group, *Dashboard Design*: https://www.nngroup.com/articles/dashboard-design/
- OWASP, *Access Control Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Access_Control_Cheat_Sheet.html
