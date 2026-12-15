# 21 — Bangladesh Market Specification (Locked Product Localization)

> **Status:** Locked by product owner (`P-010`). Haat is designed **first and foremost for the Bangladesh market** — from currency, mobile wallets, COD, 64-district logistics, and Banglish search to local craft provenance and mobile-network performance.

---

## 1. Currency, Timezone & Locale Standards

| Dimension | Bangladesh Standard in Haat |
|---|---|
| **Primary Currency** | **BDT (`৳` / Taka)** — all prices stored in integer minor units (`paisa`, `price_bdt * 100`) and displayed cleanly as `৳1,250` (BD/South-Asian grouping supported in Bangla locale: `৳১,২৫০`) |
| **Secondary Currency** | Optional USD display toggle (for diaspora gifting to BD addresses), defaulting strictly to **BDT** |
| **Languages** | **Bangla (`bn`)** and **English (`en`)** with natural Bangladeshi phrasing (never robotic literal translations) |
| **Banglish Support** | Search normalizer (`src/modules/catalog/ranker.ts`) and Haat Concierge natively understand Romanized Bengali (*"eid er panjabi"*, *"jamdani shari"*, *"nakshi katha"*, *"deshi modhu"*, *"maayer jonno gift 3000 takar moddhe"*) |
| **Typography** | Latin: **Fraunces** + **Inter** · Bengali: **Noto Serif Bengali** + **Hind Siliguri** (`line-height: 1.65` for crisp matras/ascenders) |
| **Timezone** | `Asia/Dhaka` (`UTC+06:00`) for order timestamps, courier cutoff notices ("Order within 2h for Dhaka same-day dispatch"), and seller/admin daily sales rollups |
| **Hosting Latency** | Vercel `sin1` (Singapore) + Supabase `ap-southeast-1` (Singapore) — lowest free-tier RTT to Dhaka (~45–60 ms) |

---

## 2. Bangladesh Payment Architecture (100% Free-Tier Testable)

| Method | Priority | Mode | Why Essential in Bangladesh |
|---|---|---|---|
| **Cash on Delivery (COD)** | **Must** (`FR-PAY-04`) | Native workflow | Accounts for the majority of BD e-commerce orders; builds first-time buyer trust; supports optional partial delivery-fee advance rule for high-ticket orders (> ৳10,000) |
| **SSLCommerz Sandbox** (bKash, Nagad, Rocket, Upay, BD Visa/Mastercard/Amex) | **Must** (`FR-PAY-03`) | Free Sandbox (`SSLCOMMERZ_SANDBOX=true`) | Standard BD payment gateway covering all major Bangladeshi MFS wallets and local bank cards in BDT |
| **Stripe Test Mode** | **Should** (`FR-PAY-02`) | Free Test Mode (`sk_test_*`) | International/diaspora card fallback and deterministic CI E2E payment rail |

---

## 3. Bangladesh Geography, Phone & Delivery Logistics (`XF-14`)

- **Zero-Cost Static BD Geo Dataset (`src/lib/bd-geo.json`):** Complete **8 Divisions → 64 Districts → 495 Upazilas / Dhaka Metro Thanas** cascading selector — zero external Maps API cost.
- **Phone Validation:** Strict Bangladesh mobile regex `^(\+88)?01[3-9]\d{8}$` (covering GP `017`/`013`, Robi `018`, Banglalink `019`/`014`, Airtel `016`, Teletalk `015`) normalized to `+8801XXXXXXXXX`.
- **Delivery Zone Rates & ETA Estimator:**

| Zone | Coverage | Fee (BDT) | Free-Shipping Threshold | Simulated Courier ETA |
|---|---|---|---|---|
| **Inside Dhaka Metro** | Dhaka North & South City Corp. thanas | `৳70` | Free over `৳2,500` | 1–2 business days |
| **Dhaka Sub-urban** | Savar, Gazipur, Narayanganj, Keraniganj, Tongi | `৳100` | Free over `৳3,000` | 2–3 business days |
| **Outside Dhaka** | Remaining 60+ districts nationwide | `৳130` | Free over `৳4,000` | 3–5 business days |

- **Simulated BD Courier Tracking:** Order tracking timeline supports realistic BD courier partners (**Pathao Courier**, **Steadfast**, **RedX**, **Sundarban Courier**) with realistic tracking number formats and hub milestones (`Dhaka Central Hub → Chattogram Hub → Out for Delivery`).

---

## 4. Curated Catalog, Provenance & Bangladesh Retail Calendar

- **Launch Categories (12 demo BD makers/brands, ~300 products):**
  1. **Fashion (`ফ্যাশন`):** Dhakai Jamdani, Tangail Tant/Cotton Saree, Rajshahi Silk, Eid Panjabi, Kurti, Monipuri Saree
  2. **Home & Décor (`ঘর ও সাজসজ্জা`):** Jessore Nakshi Kantha, Jute Rugs & Baskets, Dhamrai Brassware, Terracotta & Pottery
  3. **Handicrafts & Gifts (`হস্তশিল্প ও উপহার`):** Cane/Bamboo Craft, Hand-painted Rickshaw Art, Curated Gift Boxes
  4. **Beauty & Wellness (`সৌন্দর্য ও যত্ন`):** Local Natural Skincare, Herbal Hair Oil, Handmade Soaps
  5. **Deshi Specialty Food (`দেশি খাবার`):** Sylhet Loose-Leaf Tea, Sundarbans Natural Honey, Bogura/Regional Spices & Ghee (non-perishable)
- **Provenance & Trust Badges (Curing BD Shoppers' #1 Fear of Fakes):**
  - `Verified BD Maker` badge (admin-vetted sellers)
  - `Open-Box COD Check` indicator on eligible items
  - `7-Day Easy Return & Exchange` guarantee
  - Direct buyer ↔ seller Realtime chat (replaces messy Facebook Page inbox DMs!)
- **Seasonal Merchandising Campaigns:**
  - **Eid-ul-Fitr Edit** (primary demo hero campaign), **Pohela Boishakh (`পহেলা বৈশাখ`)**, **Eid-ul-Adha**, **Durga Puja**, **Falgun / Bosonto (`ফাল্গুন`)**, and **Winter Shawl & Kantha Edit**.

---

## 5. Bangladesh Competitor Benchmark Lineup (Updated)

In [`docs/11-benchmarking-plan.md`](./11-benchmarking-plan.md), public-page Lighthouse / PageSpeed comparisons benchmark **Haat** directly against Bangladesh's top local players plus global references:
- **Daraz Bangladesh** (`daraz.com.bd`) — BD mass marketplace leader
- **Aarong** (`aarong.com`) — BD premier lifestyle & craft retailer
- **Chaldal / Othoba / Pickaboo** *(optional local reference)*
- **Etsy** (`etsy.com`) & **Shopify Dawn Demo** — global craft & UX performance benchmarks

---

## 6. Mobile-First BD Network Budget

Because most Bangladeshi shoppers browse on mid-range Android phones over 4G/3G mobile data:
- Mobile LCP **< 2.0 s** (simulated 4G)
- First-load JS **< 150 KB gzip**
- All product photos served as compressed **AVIF/WebP** via `next/image`
- Bottom mobile thumb bar (`Home`, `Shop`, `Concierge ✨`, `Messages`, `Account`) with `≥ 44 × 44 px` touch targets
