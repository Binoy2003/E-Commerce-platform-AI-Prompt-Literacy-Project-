# 09 — Design System ("beautiful" is a judging criterion)

## 1. Brand direction

**Concept: "Modern Haat."** The warmth of a Bangladeshi market (handloom textures, terracotta, indigo, marigold) delivered through calm, premium, editorial UI. Think *Aarong meets Linear*.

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
| `--bg` | `#FBF8F3` (handmade paper) | `#121212` | Page background |
| `--surface` | `#FFFFFF` | `#1C1B19` | Cards |
| `--ink` | `#1F1B16` | `#F2EDE4` | Primary text |
| `--ink-muted` | `#6B6359` | `#A69E92` | Secondary text |
| `--primary` | `#1E3A8A` (indigo, *neel*) | `#8FA8FF` | Primary actions, links |
| `--accent` | `#C2410C` (terracotta) | `#FB923C` | Highlights, sale tags |
| `--marigold` | `#F59E0B` | `#FBBF24` | Ratings, Concierge sparkle |
| `--success` / `--warning` / `--danger` | `#15803D` / `#B45309` / `#B91C1C` | lighter equivalents | Status |
| `--border` | `#E8E1D6` | `#2E2C28` | Dividers |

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

## 6. Design QA checklist (used by the `design-review` skill)

- [ ] Uses tokens only (no raw hex values in components)
- [ ] Looks right at 360, 768, 1024 and 1440 px
- [ ] Light and dark mode both checked
- [ ] Bengali text does not clip or overflow
- [ ] Focus states are visible; everything is keyboard-operable
- [ ] Loading skeleton matches the final layout (CLS < 0.05)
- [ ] Empty, error and success states designed
- [ ] Motion respects reduced-motion
