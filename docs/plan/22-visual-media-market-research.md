# 22 — Visual Media Market Research & Production Guide (Gemini Images + Google Flow Videos)

> **Research Date:** 2026-12-15 · **Mandatory Rule (P-012):** ALL future images (Gemini / Nano Banana) and videos (Google Flow / Veo) MUST be produced strictly from this market research document and [`BRAND_ASSETS.md`](../trackers/BRAND_ASSETS.md). No generic AI art, no sterile stock aesthetics, and **no full frontend build until the Pre-Frontend Visual Demo is approved by the human**.

---

## 1. Market Research Findings: What Real Websites Do (vs. Generic AI Slop)

### 1.1 Real Bangladesh Lifestyle & Craft E-Commerce Leaders Studied
| Brand | Real-World Visual & UX Strengths | What Haat Adopts | What Haat Improves |
|---|---|---|---|
| **Aarong** (`aarong.com`) | Calm, understated editorial grids on warm off-white/sand backdrops so rich woven textiles pop; lifestyle breadth (fashion + pottery + home + crafts); prominent Eid & Pohela Boishakh editorial banners; fabric-first filters (Jamdani, Muslin, Cotton, Endi Silk) | Quiet, uncrowded editorial layout; fabric & occasion filters; warm neutral canvas | Faster mobile load (< 2.0s LCP), multi-vendor maker stories, conversational Concierge + visual search |
| **Aranya** (`aranya.com.bd`) | Authentic earthy natural-dye palette (Bengal indigo, terracotta, unbleached kora cotton, botanical greens); deep storytelling around real artisans, natural dyes, Nakshi Kantha, and hand-block print | Artisan provenance storytelling, natural-dye color harmony, close-up craft textures | Richer modern commerce UX, instant shoppable lookbook reels, real-time maker chat |
| **Sailor** | Energetic Dhaka contemporary styling, crisp lookbook grids, quick-add cards for young mobile shoppers | Fast lookbook browsing & frictionless mobile quick-add | Warmer editorial soul & lower visual noise |
| **Daraz BD** (`daraz.com.bd`) | Clear BDT pricing, upfront voucher/delivery expectations, universal bKash/Nagad/COD familiarity | Trust clarity (upfront BDT total + delivery zone fee + COD badge) | Rejects banner clutter, flashing discount stickers, and low-trust generic grids |

### 1.2 The 2026 "Human Premium" Visual Shift (Why Generic AI Design Fails)
Live market research confirms a sharp consumer backlash against synthetic AI-looking websites and hyper-glossy CGI product shots:
1. **Human Presence = Instant Trust:** Showing **real human hands** weaving on a Tangail handloom, hand-stitching a Nakshi Kantha quilt, pouring Sylhet loose-leaf tea, or tying a jute gift box outperforms sterile studio cutouts — especially in Bangladesh, where buyers fear fake Facebook-page products.
2. **Tactile Natural Lighting (Not Clinical White Flash):** Soft directional window light or late-afternoon golden-hour warmth reveals real thread texture, handloom slubs, clay grain, and brass patina.
3. **Macro Texture + Contextual Pairing:** Pairing a wide editorial lifestyle shot with an **extreme macro close-up of fabric weave/stitching** directly resolves online buyers' #1 hesitation (fabric quality & scale) and reduces returns (~30–40% reported reduction ⚠️ — verify primary study in Phase 1).
4. **Vertical Short-Form Video (`9:16` / `4:5`):** Bangladeshi shoppers are already trained on Facebook Reels and Instagram Stories. Short 4–6 second looping videos showing how a Jamdani saree drapes in breeze or how a Panjabi moves lift PDP engagement dramatically compared to static-only pages (vendor benchmarks report 6–14% conversion lift ⚠️).
5. **Imperfect, Lived-In Editorial Framing:** Products photographed in believable Bangladeshi spaces (sunlit verandah with terracotta pots, warm teak dining table, brick courtyard, heritage handloom room) feel **human-to-human**, never like a synthetic SaaS template.

---

## 2. Anti-Generic-AI Design Checklist (Mandatory for Every Screen & Asset)

| ❌ Generic AI Slop (STRICTLY BANNED) | ✅ Real Human-First Website (MANDATORY) |
|---|---|
| Neon purple/blue/cyan gradients, glowing dark-mode glassmorphism, cyberpunk blobs | Warm handmade-paper `#FBF8F3` canvas, deep Bengal indigo `#1B365D`, fired terracotta `#B84A27`, subtle woven borders |
| Floating 3D cartoon robots or giant ✨ sparkle icons everywhere | Editorial typography (Fraunces + Noto Serif Bengali), real photography/film, subtle single marigold accent for Concierge |
| Uniform boxy 3-column icon cards with generic "Revolutionize your shopping!" copy | Asymmetric editorial lookbook grids, varied rhythm (full-bleed film hero → quiet category strip → maker story → product grid), warm human copy |
| Plastic airbrushed AI faces, overly symmetrical sterile rooms, glowing HDR studio renders | Natural 35mm editorial film grain, authentic Bangladeshi models of diverse ages & skin tones, soft window light, imperfect natural folds & woven slubs |
| Fake placeholder names ("Product 1", "John Doe") & robotic translated Bangla | Real regional provenance ("Tangail Handloom", "Jessore Stitch", "Dhamrai Brass"), natural conversational Bangladeshi Bangla & English |

---

## 3. Gemini (Images) + Google Flow / Veo (Videos) Production Pipeline

### 3.1 Core Production Method: "Still-First → Ingredients-to-Video"
To guarantee consistent lighting, color palette, and zero uncanny artifacts across the entire site:
1. **Step 1 — Generate Hero & Product Master Stills with Gemini (Nano Banana / Imagen):**
   - Lock a single film stock & lighting direction across every prompt: *"Shot on 35mm Kodak Portra 400 editorial photography, soft afternoon window light in Dhaka, warm natural tones, realistic fabric weave texture, subtle film grain, shallow depth of field, zero CGI gloss, candid human feel."*
   - Generate **3 consistent shots per featured product** (1. Editorial in-context hero, 2. Clean warm-sand studio packshot `#F4EFE6`, 3. Extreme macro weave/craft close-up).
2. **Step 2 — Animate Short Editorial Loops with Google Flow (Veo 3.1):**
   - Feed the approved Gemini still frame into **Google Flow (Frame-to-Video / Ingredients-to-Video)** so the product never morphs or hallucinates fake text/patterns!
   - Keep motion **slow, subtle, and human**: gentle breeze moving a cotton saree pallu, artisan hands guiding a shuttle across a loom, steam curling slowly off a terracotta cup of Sylhet tea, sunlight drifting over a brass lamp.
   - Duration: **4–6 seconds** seamless loop, **silent** (`muted autoplay loop playsinline` on web — never blast unexpected audio!).
   - Generate in **native aspect ratios**: `16:9` (desktop hero), `9:16` (mobile hero & PDP shoppable vertical lookbook reels), `4:5` (maker story cards).
3. **Step 3 — Transparent Demo Disclosure:**
   - All AI-generated demo imagery and video are transparently noted in `/about` and `/how-we-built-it` as AI-produced editorial media crafted with Gemini & Google Flow for the academic prototype.

---

## 4. Planned Shot List & Asset Budget (Fits \$0 Free-Tier Storage)

| Asset Group | Tool | Aspect Ratio | Qty (Demo → Full) | Target File Size | Web Role |
|---|---|---|---|---|---|
| **Homepage Hero Film** ("Eid Edit — Dhaka Golden Hour") | Gemini still → **Google Flow (Veo)** | `16:9` desktop + `9:16` mobile | 1 pair (2 clips) | ≤ 2.2 MB (`1080p` WebM) / ≤ 1.0 MB (`720p` mobile) | Silent autoplay hero backdrop + instant AVIF/WebP first-frame `poster` |
| **Maker Craft Story Reels** (Tangail weaver, Nakshi Kantha embroidery, Dhamrai brass) | Gemini still → **Google Flow (Veo)** | `4:5` / `9:16` | 3 loops (4–5s each) | ≤ 1.2 MB each | Below-the-fold "Meet the Makers" editorial strip (`preload="none"`, plays on viewport intersection) |
| **Shoppable PDP Lookbook Reels** (Flagship Jamdani Saree, Eid Panjabi, Terracotta Tea Set) | Gemini still → **Google Flow (Veo)** | `9:16` | 3–5 loops | ≤ 1.0 MB each | Product gallery slide #2 showing real drape & movement |
| **Category Editorial Banners** (Fashion, Home & Décor, Handicrafts, Beauty, Deshi Food) | **Gemini (Imagen / Nano Banana)** | `16:9` & `4:5` | 5 banners | ≤ 140 KB (WebP/AVIF) | Category headers & homepage editorial tiles |
| **Product Photography** (Hero + Studio + Macro weave) | **Gemini** | `4:5` | 12 flagship sets (Demo) → 60–80 curated sets across catalog | ≤ 80 KB each (AVIF/WebP) | Total storage stays < 150 MB (safely under Supabase 1 GB free limit!) |
| **Empty-State Editorial Line Art** (Cart, Search, Messages) | Hand-crafted minimal SVG | `1:1` | 4 SVGs | ≤ 8 KB each | Clean nakshi-kantha running-stitch line drawings |

---

## 5. Mandatory Web Performance & Accessibility Rules for Video/Images

1. **Zero Autoplay GIFs:** Always HTML5 `<video autoplay muted loop playsinline>` with **AV1/VP9 `.webm`** primary source + **H.264 `.mp4`** Safari fallback.
2. **Instant LCP Poster:** Extract Frame 0 of every Flow video into a compressed `.webp`/`.avif` `poster` with `fetchpriority="high"` on the hero so mobile LCP stays **< 2.0 s**.
3. **Lazy Below-the-Fold Video:** All non-hero reels use `preload="none"` and play only when visible via `IntersectionObserver`.
4. **Bangladesh Mobile Data Respect (`Save-Data` + Slow 2G/3G):** Detect `navigator.connection?.saveData` or `effectiveType` in `['slow-2g', '2g', '3g']` and render ONLY the crisp static poster image with a tap-to-play button.
5. **Accessibility (`prefers-reduced-motion`):** Pause all autoplay videos when reduced motion is enabled and always render a subtle accessible Play/Pause toggle button (`aria-label`).

### Standard `ffmpeg` Compression Pipeline (Run on Every Flow Export)
```bash
# 1. Extract instant WebP poster (Frame 0)
ffmpeg -i raw-flow.mp4 -vframes 1 -q:v 82 hero-poster.webp

# 2. Encode silent VP9 WebM (1080p desktop, target < 2.2 MB)
ffmpeg -i raw-flow.mp4 -an -vf "scale=1920:-2" -c:v libvpx-vp9 -crf 32 -b:v 0 -row-mt 1 hero.webm

# 3. Encode silent H.264 MP4 fallback (Safari/iOS)
ffmpeg -i raw-flow.mp4 -an -vf "scale=1920:-2" -c:v libx264 -crf 24 -preset slow -movflags +faststart -pix_fmt yuv420p hero.mp4
```

---

## 6. Prompt Blueprints (Starter Templates for Gemini & Flow)

- **Hero Still (Gemini):**
  > *Editorial 35mm film photograph (Kodak Portra 400) inside a sunlit heritage verandah in Dhaka during late afternoon golden hour; a Bangladeshi woman in her late 20s wearing a soft pastel mint handloom cotton Jamdani saree stands naturally beside terracotta planters and warm brick archways, gentle breeze lifting the saree pallu, warm authentic skin texture, soft directional sunlight, rich woven cotton grain visible, candid human expression, generous clean negative space on the left for editorial serif headline, no text, no logos, no CGI gloss.*
- **Hero Motion (Google Flow — Frame-to-Video from above still):**
  > *Subtle, realistic 5-second slow-motion editorial film: gentle warm afternoon breeze ripples the pastel cotton Jamdani saree pallu and nearby leaves while golden window light shifts softly across the textured brick wall; camera performs a barely perceptible 2% slow push-in; natural 24fps film cadence, no sudden morphing, no artificial glow.*
- **Maker Craft Film (Google Flow):**
  > *Intimate close-up 35mm documentary shot of a Bangladeshi weaver's weathered hands guiding a wooden shuttle across an indigo and kora cotton handloom in Tangail; warm morning light through bamboo slats catching tiny cotton fibers in the air; calm, authentic, human-made rhythm; 5-second loop.*
- **Macro Fabric Close-Up (Gemini):**
  > *Extreme macro editorial photograph of hand-stitched Jessore Nakshi Kantha embroidery on unbleached kora cotton fabric in deep Bengal indigo and fired terracotta threads; raking natural window light emphasizing every stitch and natural cotton slub, sharp tactile focus, zero synthetic plastic sheen.*

---

## 7. Sources
- Bangladeshi fashion & craft e-commerce UX benchmarks: Aarong (`aarong.com`), Aranya (`aranya.com.bd`), Sailor, local BD commerce guides (Beyond Bracket, 1idea, Shadin).
- 2026 "Human Premium" authentic photography & shoppable video conversion studies (Yotpo, Offshore Clipping, ConvertCart, Rewarx, Join Stories — ⚠️ verify vendor-reported conversion lifts against primary benchmarks before final slides).
- Google Flow / Veo 3.1 web performance & Ingredients-to-Video documentation (Google, Veo 3.1 guides).
