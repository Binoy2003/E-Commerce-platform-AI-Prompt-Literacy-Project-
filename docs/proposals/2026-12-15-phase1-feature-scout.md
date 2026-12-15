# Phase 1 Feature Scout Proposal — Bangladesh Craft & Trust Differentiators

- **Date:** 2026-12-15
- **Scout Agent:** `09-feature-finder` (Clean Session, Independent Model — `flash`)
- **Status:** **PROPOSED — Awaiting Human Approval** (Zero-Guessing Rule; not added to `docs/plan/03-requirements.md`)
- **Scope:** 4 non-overlapping, zero-GPU / \$0 free-tier features **not** already in `FR-*` or `XF-01..25`, tailored to Bangladeshi craft buyers/makers and the Fall 2026 AI Prompt Literacy *"most beautiful & smashable"* award.

---

## 1. Live 2026 Web Research Synthesis (BD & Craft Marketplaces)

Three live web searches (2026-12-15) surfaced four acute market realities in Bangladesh and South Asian artisan commerce:

1. **Trust & Counterfeit Deficit:** Post-Evaly skepticism and rampant counterfeiting (e.g., machine-made imitations sold as handloom Jamdani or Nakshi Kantha) remain buyers' top barrier, compounded by unverified social sellers disappearing before/after Eid (*The Daily Star*, *New Age BD*, DNCRP complaint data).
2. **The COD Paradox (~75% Share):** Cash on Delivery still dominates (~75% of BD retail transactions per PaymentsCMI / local reports) as buyers' "last line of defense," yet exposes small craft sellers to massive Return-to-Origin (RTO) losses, prank/fake orders, and cash-flow bottlenecks. Partial-COD (digital MFS advance on delivery fee only) is emerging as the highest-converting compromise.
3. **Informal F-Commerce & Low-Tech Artisans:** Hundreds of thousands of BD micro-sellers operate informally on Facebook Pages and WhatsApp because traditional seller portals demand English forms and manual SKU entry; platforms unlocking voice-assisted listing and shareable chat-to-checkout cards capture supply without friction.
4. **Craft Provenance & Gifting Anxiety:** Baymard gifting UX benchmarks show buyers abandon handmade orders when gift options appear too late or when price-revealing invoices risk shipping to recipients, whereas "Meet the Maker" provenance stories and gift-card previews materially boost craft conversion.

---

## 2. Proposed Features (`XF-26` – `XF-29`)

### Proposal 1: Karigor Provenance Passport & QR Authenticity Card (`XF-26`)
> *"কারু-পাসপোর্ট" — Every authentic Bangladeshi craft ships with a scannable Geographical Indication (GI) origin passport, maker lineage, and AI care coach.*

- **Problem Solved & Industry Evidence:** Counterfeit crafts (power-loom synthetics sold as Dhakai Jamdani, factory prints sold as Jessore Nakshi Kantha) erode buyer willingness to pay artisan prices (*The Daily Star*, DNCRP).
- **Why It Wins Judges on Beauty + Practicality:** Renders as an archival terracotta-and-indigo **"Karigor Passport"** card inside the PDP (`BRAND_ASSETS.md` `#FBF8F3` paper palette, `Fraunces` / `Noto Serif Bengali`), plus a downloadable/printable SVG QR certificate (`/verify/[certId]`) with zero price leakage for gifts.
- **Zero-GPU / \$0 Implementation:** Lightweight SVG QR generator + HMAC-SHA256 verification slug in `orders`/`craft_passports` JSONB; optional Gemini Flash Free care coach with deterministic offline Docker JSON care rules.
- **Effort & Target Phase:** **`S`** (1–2 days) · **Phase 2** (optional AI care coach in Phase 4).

### Proposal 2: COD-Smart Trust Shield & Partial-Prepay Nudge (`XF-28`)
> *"বিশ্বাস-কবচ" — Cuts fake COD returns for small BD artisans while letting cautious buyers keep product payment as Open-Box Cash on Delivery.*

- **Problem Solved & Industry Evidence:** ~75% of BD e-commerce relies on COD (PaymentsCMI), causing high RTO shipping losses for small makers while buyers fear full upfront prepayment.
- **Why It Wins Judges on Beauty + Practicality:** Calm two-card checkout comparison (*Full COD* vs *Smart Open-Box COD — pay only delivery fee now via bKash/Nagad, pay product cash after opening the box — save ৳30 + Priority Dispatch*) + Seller `Low / Medium / High RTO Risk` pill.
- **Zero-GPU / \$0 Implementation:** Pure TypeScript `< 1ms` `scoreCodRisk()` over `UNLOGGED` velocity counters + `advance_paid_paisa` / `cod_due_paisa` columns on `orders` reusing existing SSLCommerz Sandbox / local Docker `/api/sandbox/*`.
- **Effort & Target Phase:** **`M`** (2–3 days) · **Phase 2** (seller badge in Phase 3).

### Proposal 3: 30-Second Bangla Voice-to-Listing & F-Commerce Share Card (`XF-29`)
> *"কারু-দোকান" — Lets rural artisans list a product in 30 seconds by speaking Bangla + snapping a photo, and generates a WhatsApp/Facebook "Buy Protected" checkout card.*

- **Problem Solved & Industry Evidence:** Bangladeshi micro-artisans sell on Facebook/WhatsApp because English seller portals create friction (`entrepreneurs.bd`, `newagebd.net`).
- **Why It Wins Judges on Beauty + Practicality:** Live demo showstopper: tap **"বাংলায় বলুন"**, speak one Bangla sentence + attach photo -> structured bilingual listing staged for 1-tap confirmation + `next/og` WhatsApp/Messenger checkout share card (`৳2,200 · Verified BD Maker · Open-Box COD`).
- **Zero-GPU / \$0 Implementation:** Browser Web Speech API (`bn-BD`) + Gemini Flash Free Zod structured output + deterministic offline Bangla numeral parser + Next.js `next/og` `ImageResponse`.
- **Effort & Target Phase:** **`M`** (2–3 days) · **Phase 3** (extends `P3-02` `FR-PM-05`).

### Proposal 4: Eid & Festival Gift-Box Studio + Invoice-Free *Upohar* Card (`XF-27`)
> *"উপহার স্টুডিও" — Upfront cart gifting toggle with Bengali Alpona greeting-card preview, AI Shuvheccha writer, and guaranteed price-hidden packing slips.*

- **Problem Solved & Industry Evidence:** Baymard gifting UX research highlights cart abandonment from late gift toggles and price-revealing packing slips during Eid, Pohela Boishakh, and diaspora orders.
- **Why It Wins Judges on Beauty + Practicality:** Interactive Alpona-bordered Bengali/English greeting card preview + tactile wrapping swatches (*Pat/Jute Ribbon*, *Alpona Festive Box*, *Gamchha Eco-Wrap*) + `hide_price_on_slip` seller guarantee.
- **Zero-GPU / \$0 Implementation:** Pure React cart drawer toggle + SVG Alpona card + `gift_options` JSONB on `orders` + Gemini Flash Free wish writer with curated offline Eid/Boishakh templates.
- **Effort & Target Phase:** **`S–M`** (2 days) · **Stretch in Phase 2/3**.

---

## 3. Summary Decision Matrix (Awaiting Human Selection)

| ID | Feature Name | Effort | Target Phase | GPU / Cloud Cost | Recommendation |
|---|---|---|---|---|---|
| **`XF-28`** | COD-Smart Trust Shield & Partial-Prepay Nudge | `M` | Phase 2 | None / \$0 | **Add to Phase 2** |
| **`XF-26`** | Karigor Provenance Passport & QR Verifier | `S` | Phase 2 | None / \$0 | **Add to Phase 2** |
| **`XF-29`** | 30-Sec Bangla Voice-to-Listing & F-Commerce Card | `M` | Phase 3 | None / \$0 | **Add to Phase 3** |
| **`XF-27`** | Eid/Festival Gift-Box Studio & Price-Free Slip | `S–M` | Phase 2–3 | None / \$0 | **Add as Stretch** |
