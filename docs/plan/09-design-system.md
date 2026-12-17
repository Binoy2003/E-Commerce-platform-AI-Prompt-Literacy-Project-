# 09 — Design System ("beautiful" is a judging criterion)

## 1. Brand direction

> **Canonical source for all colors, forbidden AI-slop patterns, photography/video direction & asset budgets:** [`BRAND_ASSETS.md`](../trackers/BRAND_ASSETS.md) and [`docs/22-visual-media-market-research.md`](./22-visual-media-market-research.md).

**Concept: "Modern Haat."** Real human craft — the calm editorial luxury of **Aarong**, the earthy natural-dye soul of **Aranya**, and modern commerce speed. Strictly **zero generic AI design** (no neon purple/cyan gradients, no glassmorphism blobs, no plastic stock gloss).

| Principle | Meaning in practice |
|---|---|
| **Crafted, not cluttered** | Generous whitespace, large photography, one primary action per view |
| **Warm and alive** | Subtle motion, textile-pattern accents, warm neutrals instead of pure white and grey |
| **Fast feels beautiful** | Skeletons that match the final layout, optimistic UI, no layout shift |
| **Bilingual by design** | Typography tuned for both Latin and Bengali scripts |
| **Accessible always** | WCAG 2.2 AA contrast, focus rings, reduced-motion support |

## 2. Design tokens (CSS variables, Tailwind theme)

### Color (light / dark)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#FBF8F3` (kora handmade paper) | `#12110F` | Page background (60% canvas) |
| `--surface` | `#FFFFFF` | `#1C1A17` | Cards & panels |
| `--surface-warm` | `#F3ECE1` | `#25221E` | Category strips, studio photo backdrop, skeletons |
| `--ink` | `#1E1A16` (loom charcoal) | `#F3EDE3` | Primary text |
| `--ink-muted` | `#625A50` (warm clay) | `#ABA296` | Secondary text |
| `--primary` | `#1B365D` (Bengal indigo, *neel*) | `#8CAAD9` | Primary actions, links (10%) |
| `--accent` | `#B84A27` (fired terracotta, *mati*) | `#E57B57` | Festive highlights, sale tags (5%) |
| `--marigold` | `#D98A16` (*gada*) | `#F4B444` | Ratings, restrained Concierge mark |
| `--success` / `--warning` / `--danger` | `#1F6B45` / `#A15C07` / `#A62626` | `#52B788` / `#E6A23C` / `#E05A5A` | Status |
| `--border` | `#E5DDD0` (woven thread) | `#2F2B26` | Hairline dividers |

Every text/background pair must reach a contrast of ≥ 4.5:1, checked automatically in CI.

### Typography

| Role | Latin | Bengali | Scale |
|---|---|---|---|
| Display / headings | **Fraunces** (soft serif, editorial) | **Noto Serif Bengali** | 48 / 36 / 28 / 22 |
| UI / body | **Inter** | **Hind Siliguri** | 16 / 14 / 12 |
| Numbers / prices | Inter, tabular figures | | |

Line height is 1.5 for body text and 1.65 for Bengali, which needs taller ascenders.

### Spacing, radius, elevation

- Spacing: 4 px base (4, 8, 12, 16, 24, 32, 48, 64, 96).
- Radius: `--r-sm 8px`, `--r-md 12px`, `--r-lg 20px`, `--r-full`.
- Shadows: soft, warm-tinted (`0 8px 24px rgba(31,27,22,.08)`).

### Motion

| Token | Value | Use |
|---|---|---|
| `--ease-out` | `cubic-bezier(.22,1,.36,1)` | Entrances |
| `--dur-fast` / `--dur-base` / `--dur-slow` | 120 / 220 / 400 ms | Micro / standard / page |

Signature moments, built with Motion (Framer Motion):
1. **Add to cart:** the product thumbnail flies into the cart icon and the badge does a spring bounce.
2. **Concierge:** cards stream in with a staggered fade-up, plus a marigold "thinking" shimmer.
3. **Order timeline:** steps fill progressively; a live update pulses.
4. **Page transitions:** View Transitions API for shared-element PLP → PDP image morphs.
All motion is disabled under `prefers-reduced-motion`.

### Texture

Subtle SVG patterns derived from nakshi kantha running-stitch motifs, used at 4–6 % opacity in hero sections, empty states and the Concierge panel.

## 3. Component library

Base: **shadcn/ui** (Radix primitives, accessible) restyled with the tokens above.

| Group | Components |
|---|---|
| Commerce | `ProductCard` (hover image swap, quick-add, wishlist heart), `PriceTag` (BDT/USD, compare-at), `RatingStars`, `VariantPicker`, `QuantityStepper`, `CartDrawer`, `OrderTimeline`, `SellerBadge`, `StockIndicator`, `DeliveryEstimate` |
| Search | `SearchBar` (typeahead + camera), `FilterSidebar` / `FilterSheet` (mobile), `SortMenu`, `ActiveFilterChips` |
| Concierge | `ConciergePanel`, `ChatBubble`, `ProductCarouselCard`, `ComparisonTable`, `CartDiffCard` (approve/edit), `HandoffCard` |
| Messaging | `ConversationList`, `MessageThread`, `TypingIndicator`, `AttachmentCard` |
| Dashboard | `StatCard`, `AreaChart`/`BarChart` (Recharts), `DataTable` (TanStack Table), `ImageUploader` |
| Feedback | `Toast` (Sonner), `Skeleton`, `EmptyState` (illustrated), `ErrorState` |

Components are documented in a **Storybook** (or a `/design` page in dev) with light/dark and en/bn variants.

## 4. Key screens (wireframe intent)

| Screen | Layout intent |
|---|---|
| Home | Full-bleed editorial hero (seasonal campaign, e.g. "Eid Edit"), Concierge prompt box *in the hero* ("Ask Haat anything…"), category tiles, "Makers of the week", trending grid |
| PLP | Sticky filter sidebar (sheet on mobile), 2/3/4-column responsive grid, infinite scroll with a "Load more" fallback |
| PDP | Gallery (zoom, swipe), sticky buy box, variant chips, delivery estimate, seller card with "Message seller", reviews with an AI summary, "Complete the look" |
| Cart | Line items grouped by seller, all fees visible, free-shipping progress bar |
| Checkout | 3 steps on one page (accordion), trust badges, order summary always visible |
| Concierge | Side panel on desktop, full-screen sheet on mobile, suggested prompts as chips |
| Seller dashboard | Clean stat cards, revenue chart, low-stock list, order queue |

## 5. Assets plan

- **Product photos:** AI-generated, consistent studio style (warm backdrop, soft light) using the `image` skill and image-generator agent; marked as demo imagery.
- **Illustrations:** empty states (empty cart, no messages, no results) in a flat textile-pattern style.
- **Logo:** wordmark "haat" in Fraunces with a stitched underline motif, plus a Bengali variant "হাট".
- **Demo video:** 2–3 minute walkthrough (the `video` skill) for the submission.

### Multi-page shell & role panels (`DEC-002`)

- **Shared shell:** `SiteHeader` and `Footer` wrap all storefront and panel pages (home keeps its immersive VisualDemoStorefront header/bottom nav until full redesign). Header exposes Home, Shop, Makers, Account, and a pill-shaped **Role Panel** link resolved by `getPanelRouteForRole(role)`. On mobile the header keeps large 44 px touch targets and a scrollable secondary nav.
- **Glassmorphic panels:** `RoleRestricted` and all panel heroes use `.haat-glass` with token borders, not raw rgba/hex. Panel cards use `.haat-card-shadow` + `.haat-stagger` for entrance motion and `.haat-press` feedback on controls.
- **Role panels:**
  - `/seller` Seller Studio: workshop summary, stats pills, "Add a new product" feature card, listed pieces grid with status/stock/price.
  - `/seller/products/new` guarded new-product composer (shared `ManualProductPanel`).
  - `/vendor-staff` Vendor Staff Workspace: assigned seller scope note, inventory rows with numeric stock input + Save, inline status feedback.
  - `/manager` Operations & Catalog Desk: product moderation actions (Publish / Move to draft / Archive) with optimistic status updates and toast alerts; read-only recent orders table.
  - `/support` Support Desk: read-only orders table and captured dev mailbox cards with plain-text previews.
  - `/admin` Super Admin Console: users table with role select + save (self-demotion disabled), visual six-role permission matrix cards, and recent audit timeline.
- **Account persona switcher:** `/account` renders all six `DEMO_PERSONAS` as cards with role badge, email, one-click **Switch** button, and **Open panel** link. It is shown only in isolated demo mode.
- **Storefront pages:** `/shop` uses filter chips + search field + responsive product grid with macro-image hover, load-more pagination; `/products/[slug]` uses breadcrumb, large gallery with macro toggle, variant chips with stock, maker link, delivery/COD trust panel; `/makers` uses verified cards with region, rating, bio, and catalog CTA.
- **Bilingual & a11y:** all new strings exist in both `app/messages/en.json` and `app/messages/bn.json`; tables remain horizontally scrollable; inputs have labels; state messages use `role="status"` / `role="alert"`; reduced-motion rules apply via existing global CSS.

## 6. Design QA checklist (used by the `design-review` skill)

- [ ] Uses tokens only (no raw hex values in components)
- [ ] Looks right at 360, 768, 1024 and 1440 px
- [ ] Light and dark mode both checked
- [ ] Bengali text does not clip or overflow
- [ ] Focus states are visible; everything is keyboard-operable
- [ ] Loading skeleton matches the final layout (CLS < 0.05)
- [ ] Empty, error and success states designed
- [ ] Motion respects reduced-motion
