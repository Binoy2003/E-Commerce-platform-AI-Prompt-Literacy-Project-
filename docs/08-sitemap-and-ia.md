# 08 — Sitemap & Information Architecture

All user-facing routes are locale-prefixed: `/en/...` and `/bn/...` (the default is chosen from `Accept-Language`).

## 1. Visual sitemap

```mermaid
flowchart TD
    Home["/ Home"]

    subgraph Store["Storefront (public)"]
        Shop["/shop — all products"]
        Cat["/c/[...slug] — category"]
        PDP["/p/[slug] — product"]
        Search["/search?q= — results"]
        Visual["/search/visual — photo search"]
        Seller["/s/[sellerSlug] — seller storefront"]
        Concierge["/concierge — full-page AI concierge"]
        Cart["/cart"]
        Checkout["/checkout — address → payment → review"]
        Success["/checkout/success/[orderNo]"]
    end

    subgraph Account["Customer account (auth)"]
        Acc["/account — overview"]
        Orders["/account/orders"]
        Order["/account/orders/[orderNo] — tracking timeline"]
        Msgs["/account/messages"]
        Thread["/account/messages/[id]"]
        Wish["/account/wishlist"]
        Addr["/account/addresses"]
        Prof["/account/profile"]
    end

    subgraph SellerArea["Seller dashboard (role: seller)"]
        SDash["/seller — analytics"]
        SProd["/seller/products"]
        SNew["/seller/products/new — incl. AI listing from photo"]
        SEdit["/seller/products/[id]"]
        SInv["/seller/inventory"]
        SOrd["/seller/orders"]
        SMsg["/seller/messages"]
        SSet["/seller/settings"]
        SOnb["/sell — become a seller (public landing + onboarding)"]
    end

    subgraph AdminArea["Admin console (role: admin)"]
        ADash["/admin — GMV, funnel, benchmarks"]
        ASel["/admin/sellers — approvals"]
        AProd["/admin/products — moderation"]
        AOrd["/admin/orders"]
        ASup["/admin/support — inbox"]
        AAg["/admin/agents — API clients and keys"]
        AConc["/admin/concierge — sessions, eval scores"]
    end

    subgraph AuthPages["Auth"]
        Login["/login"]
        Register["/register"]
        Reset["/reset-password"]
    end

    subgraph Info["Info and developer"]
        About["/about — the Haat story"]
        Dev["/developers — Agent API docs"]
        HowBuilt["/how-we-built-it — process showcase (prompts, autoresearch, benchmarks)"]
        Legal["/terms, /privacy, /returns"]
        Help["/help — FAQ"]
    end

    subgraph Machine["Machine-readable"]
        SM["/sitemap.xml"]
        RB["/robots.txt"]
        LL["/llms.txt"]
        WK["/.well-known/ucp"]
        Feed["/api/agent/v1/feed.json"]
    end

    Home --> Shop & Cat & Search & Concierge & Seller & About
    Cat --> PDP
    Search --> PDP
    Visual --> PDP
    PDP --> Cart --> Checkout --> Success --> Order
    Home --> Login & Register
    Acc --> Orders --> Order
    Acc --> Msgs --> Thread
    Acc --> Wish & Addr & Prof
    SOnb --> SDash
    SDash --> SProd --> SNew & SEdit
    SDash --> SInv & SOrd & SMsg & SSet
    ADash --> ASel & AProd & AOrd & ASup & AAg & AConc
```

> [!TIP]
> `/how-we-built-it` is a public page that turns the prompt log, autoresearch `results.tsv` charts and benchmark tables into a visual story. It directly targets the "show how it was built" judging criterion.

## 2. Global navigation

| Zone | Contents |
|---|---|
| Header (desktop) | Logo · category mega-menu · search bar (typeahead + camera icon for visual search) · Concierge button ✨ · language/currency switch · wishlist · account · cart drawer |
| Header (mobile) | Logo · search · cart; bottom tab bar: Home, Shop, Concierge ✨, Messages, Account |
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

- Human-readable slugs: `/en/p/blush-tant-cotton-saree-nakshi-house`.
- Canonical URLs; `hreflang` alternates for en/bn.
- Faceted filter URLs use query params and are `noindex` except for curated combinations.
- `sitemap.xml` is generated from the database (products, categories, sellers) and split into a sitemap index when it exceeds 50k URLs.
- JSON-LD per page type: Home (`Organization`, `WebSite` + `SearchAction`), PLP (`BreadcrumbList`, `ItemList`), PDP (`Product`, `Offer`, `AggregateRating`, `Review`), Seller (`Organization`/`Store`).

## 5. Page inventory (for estimation)

About 43 page routes: storefront 11 (including home), account 8, seller 9, admin 7, auth 3, info 5 (the legal pages share one template), plus the machine-readable endpoints.
