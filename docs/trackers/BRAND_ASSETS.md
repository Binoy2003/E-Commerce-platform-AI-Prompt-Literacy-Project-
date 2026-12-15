# BRAND_ASSETS.md — Canonical Brand Colors, Assets & Anti-AI-Slop Bible

> **MANDATORY CONTRACT FOR EVERY AI AGENT & MODEL WORKING ON HAAT.**
> Every UI component, Tailwind class, SVG, Gemini image prompt, Google Flow video prompt, email template, and presentation slide MUST follow this file verbatim. Zero deviations without human approval.

---

## 1. Brand Identity — "Modern Haat" (Real Human Craft, Zero AI Slop)

- **Name:** **Haat** (`হাট`)
- **Tagline (EN):** *Handpicked from Bangladesh's finest makers.*
- **Tagline (BN):** *বাংলাদেশের সেরা কারিগরদের হাতে গড়া সংগ্রহ।*
- **Design North Star:** **Aarong's calm editorial luxury × Aranya's earthy natural-dye soul × modern crisp commerce speed.**
- **Core Feeling:** Warm, human-to-human, tactile, unhurried, trustworthy — looks like a real Dhaka flagship editorial store, **never** like a generic AI-generated template.

---

## 2. Official Brand Color Palette (Strict CSS Variables — Zero Raw Hex in Code)

### 2.1 Color Balance Rule (60 / 25 / 10 / 5)
- **60% Warm Paper & Linen Neutrals** (`--bg`, `--surface`, `--surface-warm`) — breathes and lets Bangladeshi textiles shine.
- **25% Loom Charcoal & Earth Ink** (`--ink`, `--ink-muted`, `--border`) — crisp editorial legibility.
- **10% Deep Bengal Indigo (*Neel*)** (`--primary`) — primary CTAs, links, trust structure.
- **5% Fired Terracotta (*Mati*) & Marigold (*Gada*)** (`--accent`, `--marigold`) — restrained highlights, festive sale badges, ratings, and subtle Concierge accent.

### 2.2 Exact Color Tokens (Light Mode & Dark Mode)

| Role | CSS Variable | Light Hex | Dark Hex | Usage Rules | Min Contrast |
|---|---|---|---|---|---|
| **Page Canvas (Kora Paper)** | `--bg` | `#FBF8F3` | `#12110F` | Main page backdrop (warm handmade cotton paper, never sterile `#FFFFFF` or cold gray) | — |
| **Elevated Surface** | `--surface` | `#FFFFFF` | `#1C1A17` | Product cards, checkout panels, drawers | — |
| **Warm Tinted Surface** | `--surface-warm` | `#F3ECE1` | `#25221E` | Category strips, studio photo backdrops, editorial callouts, skeletons | — |
| **Primary Ink (Loom Charcoal)** | `--ink` | `#1E1A16` | `#F3EDE3` | Headings, prices, body copy (never harsh pure `#000000`) | ≥ 12:1 on `--bg` |
| **Secondary Ink (Warm Clay)** | `--ink-muted` | `#625A50` | `#ABA296` | Metadata, seller location, subtitles, timestamps | ≥ 5.2:1 on `--bg` |
| **Hairline Border (Woven Thread)** | `--border` | `#E5DDD0` | `#2F2B26` | Subtle 1px dividers, inputs, table rows | ≥ 3:1 interactive |
| **Primary Brand (Bengal Indigo / *Neel*)** | `--primary` | `#1B365D` | `#8CAAD9` | Primary buttons ("Add to Bag", "Checkout"), active tabs, verified badges | ≥ 9:1 (white on `#1B365D`) |
| **Primary Hover** | `--primary-hover` | `#132745` | `#A5BEE6` | Hover/pressed state for primary buttons | — |
| **Secondary Accent (Fired Terracotta)** | `--accent` | `#B84A27` | `#E57B57` | Festival tags (Eid/Boishakh), sale price, editorial underlines (use sparingly!) | ≥ 4.8:1 |
| **Warm Spark (Marigold / *Gada*)** | `--marigold` | `#D98A16` | `#F4B444` | Star ratings, subtle Concierge indicator, active delivery pulse | ≥ 3:1 UI |
| **Natural Craft Green (Jute Leaf)** | `--success` | `#1F6B45` | `#52B788` | In-stock badge, COD Verified, delivered step, order success | ≥ 4.6:1 |
| **Warm Amber (Warning)** | `--warning` | `#A15C07` | `#E6A23C` | Low-stock alert ("Only 2 left"), pending seller approval | ≥ 4.5:1 |
| **Brick Red (Danger)** | `--danger` | `#A62626` | `#E05A5A` | Validation errors, destructive actions, out-of-stock | ≥ 5.5:1 |

### 2.3 Strictly FORBIDDEN Colors & Visual Patterns (Auto-Reject in `design-review`)
- ❌ **NO neon purple, electric violet, hot magenta, or cyan-to-purple "AI gradients"** (`#7C3AED`, `#A855F7`, `#06B6D4`, `bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500`).
- ❌ **NO cold slate/blue-gray SaaS backgrounds** (`#0F172A`, `#F8FAFC`, Tailwind `slate-*` defaults). Always use warm stone/paper tokens.
- ❌ **NO heavy glassmorphism blur blobs or glowing neon box-shadows.** Shadows must be whisper-soft warm elevation (`0 8px 24px rgba(30, 26, 22, 0.07)`).
- ❌ **NO generic robot avatars or spammy ✨ sparkle icons on every card.** Haat Concierge uses calm editorial typography with a single understated marigold mark.
- ❌ **NO cluttered Daraz-style flashing banners, countdown timers, or loud yellow/red sticker overlays** on product photos.

---

## 3. Typography System (Bilingual English + Bangla)

| Role | English Font (`en`) | Bengali Font (`bn`) | Sizes & Weight | Rules |
|---|---|---|---|---|
| **Display / Hero** | **Fraunces** (soft optical editorial serif) | **Noto Serif Bengali** | 44–56px desktop / 32–36px mobile · 500–600 | Tight tracking (`-0.02em` Latin only; `0em` Bengali!) |
| **Section Headings** | **Fraunces** | **Noto Serif Bengali** | 28–34px / 22–26px · 500 | Never ALL-CAPS on serif or Bengali text |
| **UI & Body Copy** | **Inter** | **Hind Siliguri** | 16px body / 14px UI / 12px meta · 400–500 | `line-height: 1.55` (`en`), **`1.65` (`bn`)** so Bengali matras never clip |
| **Prices & Metrics** | **Inter** (`font-variant-numeric: tabular-nums`) | **Hind Siliguri** (`৳১,২৫০`) | Semi-bold | Always display currency cleanly (`৳2,900` — omit `.00` on whole Taka) |

---

## 4. Human-to-Human Copy & Voice Rules

- **Write like a real Dhaka shopkeeper who respects your taste**, not a Silicon Valley AI bot.
- ❌ Ban AI clichés: *"Elevate your lifestyle"*, *"Seamlessly curated"*, *"Revolutionize"*, *"Unlock"*, *"Discover the magic of"*, *"AI-powered perfection"*.
- ✅ Use warm, concrete human language: *"Handwoven in Tangail — breathable cotton for Dhaka summers"*, *"Stitched by 14 women artisans in Jessore"*, *"Pay on delivery with open-box check"*, *"Need help picking a gift? Ask our store concierge."*

---

## 5. Asset Directory Structure & Naming Convention

All generated and optimized media live under `public/assets/` (and user/seller uploads in Supabase Storage):

```text
public/assets/
├── brand/
│   ├── logo-en.svg                 # "haat" Fraunces wordmark + subtle stitched underline
│   ├── logo-bn.svg                 # "হাট" Bengali wordmark
│   ├── favicon.svg / og-image.webp # 1200x630 editorial Open Graph card
│   └── pattern-kantha.svg          # 4–5% opacity running-stitch subtle SVG motif
├── videos/                         # Google Flow (Veo) silent compressed loops
│   ├── hero-eid-desktop.webm       # 16:9 1080p VP9 <= 2.2 MB
│   ├── hero-eid-desktop.mp4        # 16:9 1080p H.264 fallback
│   ├── hero-eid-mobile.webm        # 9:16 720p VP9 <= 1.0 MB
│   ├── hero-eid-poster.webp        # Instant Frame-0 LCP poster <= 120 KB
│   └── makers/                     # 4:5 / 9:16 artisan loops <= 1.2 MB each
├── editorial/                      # Gemini 35mm editorial banners & lookbook stills (<= 140 KB WebP/AVIF)
├── products/                       # <slug>-hero.webp, <slug>-studio.webp, <slug>-macro.webp (<= 80 KB each)
└── empty-states/                   # Minimal nakshi-kantha line SVGs (<= 8 KB each)
```

### Mandatory Pre-Commit Asset Checklist (For All Agents)
1. Every image matches the **warm natural-light 35mm Portra aesthetic** defined in [`docs/22-visual-media-market-research.md`](../plan/22-visual-media-market-research.md) — zero neon, zero plastic skin, zero mismatched cold white studio cut-outs.
2. Every video has **both `.webm` and `.mp4`**, a **Frame-0 `.webp` poster**, respects `prefers-reduced-motion` + `Save-Data`, and stays under its MB cap.
3. Every UI file passes `grep` with **0 raw hex colors** (`#...`) outside `globals.css` token definitions.
4. **Pre-Frontend Demo Rule:** Before building the full frontend, `04-ui-craftsman` builds a live interactive **Visual Demo Showcase** using these exact tokens, sample Gemini photos, and sample Flow video loop for human approval!
