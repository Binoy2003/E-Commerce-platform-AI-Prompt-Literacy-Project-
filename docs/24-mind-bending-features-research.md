# 24 — Mind-Bending 2026 E-Commerce Features (Low-End CPU Safe & \$0 Free Cloud)

> **Research Date:** 2026-12-15 (`P-015`). Every feature below is backed by live 2026 industry research and engineered strictly for **low-end devices with NO GPU** (mid-range Bangladeshi Android phones & 7 GB RAM integrated-graphics laptops) using **100% FREE cloud tiers** + **offline Docker fallbacks**.

---

## 1. Market Research Findings & Critical Free-Tier Verification

### 1.1 Five Industry Breakthroughs Winning 2026 E-Commerce
Live market research identified five high-impact innovations redefining online shopping beyond static grids:
1. **Generative AI Virtual Try-On (VTO):** Realistic garment draping onto a shopper's photo directly from standard 2D flat-lay product photos — eliminating "bracket buying" and fashion returns.
2. **Contextual AI Room Staging:** Dropping home décor / rugs / textiles into a photo of the shopper's actual room with scale and lighting awareness instead of heavy 3D WebGL.
3. **Voice-Native Conversational Shopping:** Multi-turn spoken shopping (*"I need an Eid outfit under ৳4,000"*) moving seamlessly to cart construction.
4. **Autonomous AI Bargaining & Dynamic Bundle Pricing:** Interactive merchant negotiation bots that haggle within real-time margin rules — gamifying checkout and saving bouncing shoppers.
5. **Predictive Smart Sizing:** Replacing unreliable S/M/L tables with personalized body/brand fit prediction.

### 1.2 Crucial Free-Tier Engineering Discovery (Preventing Runtime Failures)
Our live API verification revealed an essential constraint (`LESSONS_LEARNED.md` `L-010`):
- **Google Gemini Image-Editing API (Nano Banana API)** requires linked Pay-As-You-Go billing (no free API tier), **whereas Gemini Flash Text + Vision Understanding DOES have a generous free API tier**, and consumer **Gemini / Flow UI** are free for pre-producing static editorial assets (`docs/22`).
- **Solution for \$0 Live Virtual Try-On without a local GPU:** Offload heavy diffusion to **Hugging Face ZeroGPU Spaces** (`CatVTON` / `IDM-VTON`, free community GPU, CC BY-NC-SA 4.0 — valid for non-commercial academic use; Apache-2.0 `FASHN VTON v1.5` documented as future commercial path) via lightweight `@gradio/client` from our backend, paired with tiny client-side `<canvas>` resizing (zero local GPU strain!).

---

## 2. The 5 Mind-Bending Features Selected for Haat

### Feature 1 — AI Virtual Dress Trial (`XF-17`, *"Try On This Outfit"*)
- **User Experience:** On any Fashion PDP (Saree, Panjabi, Kurti, Fusion Wear), click **"Try On (AI Dress Trial)"**. Upload a full/half-body photo (or pick one of 4 diverse pre-loaded Bangladeshi demo models for instant zero-upload testing). Within seconds, see the garment realistically draped on the photo with a **Before / After interactive comparison slider**.
- **Low-End Device & \$0 Cloud Architecture:**
  1. **Browser (0 GPU, < 50 ms):** Client HTML5 `<canvas>` validates framing (optional lightweight MediaPipe WASM pose box) and resizes upload to `768×1024` WebP (< 150 KB) before leaving the device.
  2. **Backend (`/api/tryon`):** Rate-limited (5 try-ons/user/day), magic-byte verified, calls our duplicated **Hugging Face ZeroGPU `CatVTON` Space** via `@gradio/client` (`HF_TRYON_SPACE_ID`).
  3. **Instant Demo Reliability & Offline Docker Fallback:** Flagship demo garments ship with pre-rendered try-on previews for the 4 reference models (instant 0ms demo!), and if HF ZeroGPU queue times out or Docker runs offline (`HAAT_DEMO_MODE=isolated`), falls back gracefully to a fast client-side 2D drape-overlay canvas preview so the feature NEVER crashes!
- **Privacy Guardrail:** User-uploaded try-on photos are stored only in an ephemeral bucket/temp folder with **auto-deletion after 1 hour** and explicit privacy notice ("Your photo is never shared or used for training").

### Feature 2 — AI *Dor-Dam* (Bangladeshi *Haat* Bargain & Bundle Negotiator, `XF-18`)
- **User Experience:** Real Bangladeshi *Haat* markets are famous for friendly haggling (*dor-dam*). On seller-enabled items or multi-item bundles, shoppers click **"Dor-Dam (Negotiate Deal)"** and haggle in **Bangla, Banglish, or English** (*"ভাই ২টা পাঞ্জাবি আর একটা গিফট বক্স নিলে ৪০০ টাকা কমান"*). The AI shopkeeper banters naturally with warmth and humor, makes smart counter-offers (e.g., *"১টা নিলে ফিক্সড, তবে ২টা নিলে ২০০ টাকা ছাড় + ফ্রি ডেলিভারি দিতে পারি!"*), and when agreed, mints a **single-use 15-minute discount coupon** applied straight to the cart!
- **Low-End Device & \$0 Cloud Architecture:**
  - Runs on **Gemini Flash Free Tier** (< 5 KB React chat drawer, zero GPU).
  - Offline Docker fallback uses a deterministic 3-round Bangladeshi shopkeeper negotiation state machine!
- **Hard Financial Security Guardrail (`RT-22`):**
  - Every negotiable product has an encrypted/server-only `min_negotiable_price_paisa` floor configured by the seller (default: max 10–15% off on bundles ≥ 2 items).
  - **The LLM NEVER generates coupon values directly.** The LLM calls `issue_bargain_coupon({ offer_paisa })`, and the **Postgres server strictly clamps/rejects** any offer below `min_negotiable_price_paisa` — making prompt-injection price hijacks mathematically impossible!

### Feature 3 — Voice-First Bangla / Banglish / English Shopping (`XF-19`, *"বলে কিনুন — Speak to Shop"*)
- **User Experience:** Tap the microphone in the Search Bar or Haat Concierge and speak naturally in **Bangladeshi Bengali (`bn-BD`) or English (`en-US`)**: *"আমার মায়ের ঈদের জন্য ৩৫০০ টাকার মধ্যে সুতির শাড়ি দেখাও"*. Live waveform captions appear immediately, Concierge streams matching product cards, and optionally speaks back a short friendly summary.
- **Low-End Device & \$0 Cloud Architecture:**
  - Uses the browser's built-in **Web Speech API (`SpeechRecognition` `bn-BD` + `speechSynthesis`)** — **0 KB model download, 0% GPU, works on low-end Android Chrome!**
  - Unsupported browsers (Firefox/iOS Safari fallback) cleanly hide the mic or show instant text chips with zero broken UI.

### Feature 4 — "See It in Your Dhaka Room" Interactive Visualizer (`XF-20`)
- **User Experience:** On Home & Décor / Handicraft PDPs (Jessore Nakshi Kantha, Jute Rug, Dhamrai Brass Lamp, Terracotta Vase), click **"See It in Your Room"**. Upload a photo of your living room/verandah (or choose 3 pre-loaded Dhaka room presets: *Dhanmondi Living Room*, *Sunlit Verandah*, *Minimalist Bedroom*). Drag, scale, and tilt the transparent-cutout craft item onto your room with realistic **CSS multiply floor/wall shadow blending**, AND click **"AI Stylist Check"** so **Gemini Flash Vision (Free Tier)** critiques color harmony and suggests 2 matching décor pieces!
- **Low-End Device & \$0 Cloud Architecture:**
  - Pure **HTML5 2D Canvas + CSS transforms** — runs at **60 FPS on any budget phone with NO WebGL / NO GPU** (unlike heavy 3D AR viewers that lag or crash low-RAM Android devices!).
  - **Gemini Flash Vision Free Tier** provides multimodal room-palette advice (offline Docker uses deterministic warm/cool color-palette matching against `BRAND_ASSETS.md` craft tones).

### Feature 5 — AI South Asian Smart Fit & Size Predictor (`XF-21`, *"My Exact Fit"*)
- **User Experience:** On Fashion PDPs (Panjabi, Kurti, Saree blouse, Fusion), click **"Find My Exact Fit"**. Enter height, weight, fit preference (*Relaxed Dhaka Summer / Regular / Tailored*), and optional familiar BD brand reference (*"I wear Aarong size 40"*). Immediately displays an exact size recommendation with confidence bar (*"Recommended: **Size 42 (L)** — 93% match; Tangail handloom shrinks ~2% after first wash"*) and saves the buyer's private fit profile locally/in account for 1-click size pre-selection across the whole store!
- **Low-End Device & \$0 Cloud Architecture:**
  - **100% deterministic TypeScript South Asian sizing engine** (< 1 ms CPU, zero network latency) + optional **Gemini Flash Free Tier** natural-language tailoring tip!

---

## 3. Summary Resource & Free-Tier Compliance Matrix

| Feature | Client CPU / RAM Impact | Needs GPU? | Cloud Service Used | Cost | Offline Docker Fallback? |
|---|---|---|---|---|---|
| `XF-17` AI Dress Trial | Tiny (`<canvas>` resize) | **No** | HF ZeroGPU (`CatVTON`) via `@gradio/client` | **\$0** | Yes (pre-cached demo models + 2D drape canvas) |
| `XF-18` AI *Dor-Dam* Negotiator | Negligible (text chat) | **No** | Gemini Flash Free Tier | **\$0** | Yes (deterministic 3-round BD haggle engine) |
| `XF-19` Voice-First Bangla/English | Negligible (native browser) | **No** | Web Speech API (`bn-BD`) + Gemini Free | **\$0** | Yes (Web Speech API + FTS Concierge) |
| `XF-20` Dhaka Room Visualizer | Low (60fps 2D Canvas) | **No** | HTML5 Canvas + Gemini Flash Vision Free | **\$0** | Yes (2D Canvas + deterministic palette advisor) |
| `XF-21` South Asian Smart Fit | Negligible (< 1ms TS math) | **No** | Local engine + Gemini Flash Free | **\$0** | Yes (100% local deterministic engine) |

---

## 4. Sources
- 2026 Generative Virtual Try-On, Room Staging, Voice Commerce, AI Negotiation & Smart Sizing industry trends (Insider One, BigCommerce, EcommBoardroom, GenLook, Rewarx, FashioLabs).
- Gemini API Free Tier vs Paid Image-Editing limits verification (Google AI Studio docs, `aistudio.google.com/rate-limit`).
- Hugging Face ZeroGPU Spaces (`zhengchong/CatVTON`, `yisol/IDM-VTON`), `@gradio/client`, FASHN VTON v1.5 Apache-2.0, and MediaPipe browser WASM optimization.
