# 26 — Production Performance & Visual Craft Charter ("Blazing Fast × Museum-Grade Beauty")

> **Core Principle (`P-018`):** Speed *is* visual luxury. A slow site never feels premium, and a bare utilitarian site never wins awards. Every production route in Haat must hit **strict Lighthouse/CWV budgets** (`app/lighthouserc.json`) while maintaining the **warm, human-crafted Bangladeshi editorial aesthetic** locked in [`BRAND_ASSETS.md`](../trackers/BRAND_ASSETS.md) and [`22-visual-media-market-research.md`](./22-visual-media-market-research.md).

---

## 1. Hard Production Performance Budgets (CI-Enforced via `app/lighthouserc.json`)

Any PR exceeding a Hard Fail ceiling is automatically blocked by CI and `06-verifier-senior`:

| Metric | Target (Stretch) | Hard Fail Ceiling | Scope |
|---|---|---|---|
| **Lighthouse Performance (Mobile 4G, median of 5)** | ≥ 95 | **< 90** | Home, Category, PDP, Cart |
| **LCP (Largest Contentful Paint)** | ≤ 1.6 s | **> 2.0 s** | Brief mandates `< 2s` |
| **INP (Interaction to Next Paint)** | ≤ 100 ms | **> 150 ms** | Filters, variant chips, Cart, Concierge |
| **CLS (Cumulative Layout Shift)** | ≤ 0.02 | **> 0.05** | All routes (strict aspect-ratio boxes) |
| **TBT (Total Blocking Time)** | ≤ 80 ms | **> 150 ms** | Mobile CPU 4× throttle |
| **TTFB (Time to First Byte, `sin1` → Dhaka)** | ≤ 180 ms | **> 300 ms** | ISR Edge cached public pages |
| **Storefront First-Load JS (gzip)** | ≤ 120 KB | **> 150 KB** | Public routes (`/`, `/c/*`, `/p/*`) |
| **CSS Bundle (gzip)** | ≤ 20 KB | **> 30 KB** | Tailwind purged + CSS variables |
| **Accessibility / Best Practices / SEO** | 100 / 100 / 100 | **< 95** | All routes |

---

## 2. Frontend Performance Engineering (Zero Bloat Above the Fold)

1. **RSC-First Architecture & Strict Dynamic Splitting:**
   - Public Storefront, Category, PDP, and Maker pages render as **React Server Components** streaming HTML immediately — zero client JS for static typography, grids, breadcrumbs, or JSON-LD.
   - Heavy interactive modules are **strictly lazy-loaded** via `next/dynamic({ ssr: false })` only when clicked or scrolled into view:
     - `ConciergePanel`, `DorDamDrawer`, `TryOnModal`, `DhakaRoomVisualizer`, `Recharts`, `TanStack Table`, `ScalarApiReference`, `MessageThread`.
2. **Optimistic Zero-Latency Interactions (< 16 ms Perceived Speed):**
   - `Add to Bag`, `QuantityStepper`, `WishlistHeart`, and filter chips update immediately via React `useOptimistic`, rolling back cleanly with a calm toast only on server error.
3. **Font Loading Optimization (Saves ~120 KB on English Routes):**
   - Self-host `Fraunces` & `Inter` via `next/font/google` (`display: 'swap'`, `adjustFontFallback: true`, Latin subset).
   - Load `Noto Serif Bengali` & `Hind Siliguri` **conditionally** when locale is `bn` (or Bengali text blocks mount) so English routes never pay Bengali glyph overhead, while `bn` routes get zero-FOUT crisp Bengali typography (`line-height: 1.65`).
4. **Image & Video Perfection Without Hurting LCP:**
   - **Hero Flow Video:** Frame-0 AVIF/WebP `poster` (`≤ 90 KB`, `<link rel="preload" as="image" fetchpriority="high">`) paints LCP instantly; silent VP9 `.webm` (`≤ 1.8 MB` desktop / `≤ 900 KB` mobile) streams lazily afterward and skips automatically on `Save-Data` or slow 2G/3G networks (`docs/plan/22-visual-media-market-research.md`).
   - **Product Cards:** Locked `aspect-[4/5]` frame with warm `--surface-warm` (`#F3ECE1`) BlurHash placeholder; AVIF/WebP via `next/image` with exact `sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"`. The secondary **macro-weave hover image** loads strictly on pointer hover (`onMouseEnter`) — never doubling initial page weight!
5. **GPU-Composited Motion Only (60 FPS on Budget Android Phones):**
   - Animate **ONLY** `transform` and `opacity` (zero layout-thrashing `width`, `height`, `top`, `left`, or animated `box-shadow`).
   - Use native **View Transitions API** (`document.startViewTransition`) for smooth PLP → PDP image morphs with **0 KB** animation library overhead.
   - Respect `prefers-reduced-motion: reduce` universally.

---

## 3. Backend, Postgres & Edge Caching Speed (`ADR-008`)

1. **Separated Fast Read Pool (`haat_anon`):**
   - Public Storefront/Catalog/PDP queries run on the read-only `haat_anon` connection pool with zero `BEGIN; SET LOCAL ROLE` transaction round-trips, paired with Vercel Edge **ISR + instant on-demand `revalidateTag`** whenever a seller updates a price or stock!
2. **Streaming Suspense Islands:**
   - Core product HTML streams in Chunk 1 (< 250 ms); personalized header Cart badge, Wishlist state, and "Complete the Look" stream concurrently inside `<Suspense>` fallbacks with exact pixel-matched skeletons (`CLS < 0.02`).
3. **Zero N+1 Queries & Index Discipline:**
   - Every hot query uses Drizzle relational joins / lateral subqueries backed by covering indexes: `(status, category_id, base_price_paisa)`, `(status, rating_avg DESC)`, GIN on `search_tsv` + trigram `title_*`, HNSW on `product_embeddings`, and composite `(user_id, created_at DESC)` on orders/messages.
   - Verified with `EXPLAIN ANALYZE` on the 10,000-product scale seed (`TC-NFR-005`) — zero sequential scans permitted on hot paths.
4. **Compression & Immutable Asset Caching:**
   - Brotli + Gzip enabled automatically; static `/assets/*` and `/_next/static/*` served with `Cache-Control: public, max-age=31536000, immutable`; API responses include `ETag` / short `s-maxage` on public catalog & BD Geo routes (`/api/v1/bd/geo` cached 24h at edge!).

---

## 4. Visual Craft Excellence (How We Make Judges Gasp Without Adding Bloat)

| Visual Element | How It Achieves Magazine-Grade Beauty at Near-Zero Cost |
|---|---|
| **Editorial Page Rhythm** | Alternates full-bleed golden-hour Dhaka Hero film → generous quiet whitespace (`py-16`/`py-24`) → tactile 2-column Maker Story → crisp 4-column `4:5` Product Grid → deep Bengal Indigo footer — never repetitive boxed templates |
| **Tactile Materiality** | Warm handmade-paper `--bg` (`#FBF8F3`), crisp hairline `--border` (`#E5DDD0`), subtle 4%-opacity inline SVG nakshi-kantha stitch dividers (< 1 KB!), and real macro weave hover reveals |
| **Typography Hierarchy** | Expressive optical **Fraunces** / **Noto Serif Bengali** display headlines paired with crisp tabular **Inter** / **Hind Siliguri** BDT prices (`৳2,900`), generous negative space, and 1 clear primary CTA per viewport |
| **Human-to-Human Warmth** | Real artisan hands & provenance tags (*"Handwoven in Tangail"*, *"Jessore Stitch"*), natural 35mm Kodak Portra editorial lighting, honest Open-Box COD badges, and warm conversational Bangla/English copy (zero AI-slop clichés) |
| **Seamless Dark Mode** | Warm espresso-charcoal surfaces (`#12110F` / `#1C1A17`) — never cold blue-black `#0F172A` — persisted via blocking 12-line inline theme script so dark mode loads with **zero white flash (FOUC)** |
| **Phase 1.5 Pre-Frontend Demo Gate** | Visually inspected and explicitly approved by you across 360px mobile & 1440px desktop (light/dark, `bn`/`en`) BEFORE building the full multi-page frontend |
