# 08 — Sitemap & Information Architecture

All user-facing routes are locale-prefixed: `/en/...` and `/bn/...` (the default is chosen from `Accept-Language`).

## 1. Visual sitemap (`DEC-002` multi-page IA)

```mermaid
flowchart TD
    Home["/ — Home (editorial storefront)"]
    Shop["/shop — 108+ full catalog, search & craft filters"]
    PDP["/products/[slug] — product detail page"]
    Makers["/makers — verified workshop directory"]
    Account["/account — customer account + 6-persona switcher"]

    subgraph RolePanels["Role panels (RBAC guarded)"]
        Seller["/seller — Seller Studio"]
        SellerNew["/seller/products/new — publish new piece"]
        Vendor["/vendor-staff — assigned-seller inventory"]
        Manager["/manager — catalog moderation + orders"]
        Support["/support — support orders + dev mailbox"]
        Admin["/admin — six-role admin console + audit"]
    end

    subgraph AuthPages["Auth (existing)"]
        Login["/login"]
        Register["/register"]
        Reset["/reset-password"]
    end

    subgraph Info["Info and developer (existing/planned)"]
        About["/about"]
        Dev["/developers"]
        HowBuilt["/how-we-built-it"]
        Legal["/terms, /privacy, /returns"]
        Help["/help"]
    end

    subgraph Machine["Machine-readable"]
        SM["/sitemap.xml"]
        RB["/robots.txt"]
        LL["/llms.txt"]
        WK["/.well-known/ucp"]
        Feed["/api/agent/v1/feed.json"]
    end

    Home --> Shop & Makers & Account
    Shop --> PDP
    PDP --> Makers
    Makers --> Shop
    Account --> Seller & Vendor & Manager & Support & Admin
    Seller --> SellerNew
    Home --> Login & Register
```

### Role-to-panel route matrix

| Role | Landing route | Additional guarded routes |
|---|---|---|
| `customer` | `/account` | None (storefront only) |
| `seller` | `/seller` | `/seller/products/new` |
| `vendor_staff` | `/vendor-staff` | `/account` |
| `manager` | `/manager` | `/account` |
| `support` | `/support` | `/account` |
| `admin` | `/admin` | All panel routes above |

Unauthorized panel requests render the localized `RoleRestricted` screen (one-click persona switch in isolated demo mode); authorization is re-checked server-side with `canAccessPanel` and enforced in Postgres via RLS.

## 2. Global navigation

| Zone | Contents |
|---|---|
| Header (desktop) | Shared `SiteHeader`: Logo · Home · Shop · Makers · Account · Role Panel (links to the signed-in role's landing panel) · language switch · theme toggle |
| Header (mobile) | Logo · Role Panel icon · language/theme; horizontally scrollable secondary row: Home, Shop, Makers, Account, Role Panel. Home storefront also keeps its bottom tab bar (Home, Shop, Makers, Concierge, Account). |
| Footer | About, Sell on Haat, Developers, How we built it, Help, Legal, socials, payment badges |
| Floating | Concierge bubble on every storefront page (collapsible) |

## 3. Core user flows

### 3.1 Purchase (classic)

```mermaid
flowchart LR
    A["Land on home"] --> B["Browse category / search"]
    B --> C["Filter & sort"]
    C --> D["Product page"]
    D --> E["Add to cart (drawer opens)"]
    E --> F["Cart: totals incl. shipping"]
    F --> G{"Logged in?"}
    G -->|no| H["Guest email or quick login"]
    G -->|yes| I["Address"]
    H --> I --> J["Payment method"] --> K["Stripe / SSLCommerz / COD"] --> L["Success + live tracking"]
```

### 3.2 Purchase via Concierge

```mermaid
flowchart LR
    A["Open Concierge"] --> B["Ask / upload photo"]
    B --> C["Cards + comparison"]
    C --> D["Proposed cart diff"]
    D -->|approve| E["Cart"] --> F["Checkout"]
    D -->|refine| B
    B -->|"need a human"| G["Handoff to seller/support chat"]
```

### 3.3 Seller listing

`/sell` → onboarding form → admin approval (email) → `/seller/products/new` → upload photos → **AI draft** (title, description, tags, category suggestion) → edit → set variants and stock → publish → product indexed (search + embeddings).

## 4. URL and SEO conventions

- Human-readable slugs: `/en/products/blush-tant-cotton-saree-nakshi-house`; `/en/shop` lists the full active catalog; `/en/makers` lists approved workshops.
- Canonical URLs; `hreflang` alternates for en/bn.
- Faceted filter URLs use query params and are `noindex` except for curated combinations.
- `sitemap.xml` is generated from the database (products, categories, sellers) and split into a sitemap index when it exceeds 50k URLs.
- JSON-LD per page type: Home (`Organization`, `WebSite` + `SearchAction`), PLP (`BreadcrumbList`, `ItemList`), PDP (`Product`, `Offer`, `AggregateRating`, `Review`), Seller (`Organization`/`Store`).

## 5. Page inventory (for estimation)

Delivered multi-page RBAC routes: home, `/shop`, `/products/[slug]`, `/makers`, `/account`, `/seller`, `/seller/products/new`, `/vendor-staff`, `/manager`, `/support`, `/admin`, plus auth and machine-readable endpoints. Longer-term inventory (category tree, cart/checkout, messaging, developer portal) remains in [`REMAINING.md`](../trackers/REMAINING.md).
