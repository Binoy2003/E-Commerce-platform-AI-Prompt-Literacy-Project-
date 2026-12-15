# 06 — Data Model

Postgres (Supabase) with the extensions `pgvector`, `pg_trgm` and `citext`. The ORM is Drizzle; migrations live in `src/db/migrations`.

## 1. Entity-relationship diagram

```mermaid
erDiagram
    PROFILES ||--o{ ADDRESSES : has
    PROFILES ||--o| SELLERS : "may own"
    PROFILES ||--o{ CARTS : owns
    PROFILES ||--o{ ORDERS : places
    PROFILES ||--o{ REVIEWS : writes
    PROFILES ||--o{ WISHLIST_ITEMS : saves
    PROFILES ||--o{ CONVERSATION_PARTICIPANTS : joins

    SELLERS ||--o{ PRODUCTS : lists
    CATEGORIES ||--o{ CATEGORIES : parent
    CATEGORIES ||--o{ PRODUCTS : contains
    PRODUCTS ||--|{ PRODUCT_VARIANTS : has
    PRODUCTS ||--o{ PRODUCT_IMAGES : has
    PRODUCTS ||--o| PRODUCT_EMBEDDINGS : "embedded as"
    PRODUCTS ||--o{ REVIEWS : receives
    PRODUCT_VARIANTS ||--|| INVENTORY : "stocked in"
    INVENTORY ||--o{ STOCK_MOVEMENTS : logs

    CARTS ||--o{ CART_ITEMS : contains
    CART_ITEMS }o--|| PRODUCT_VARIANTS : references

    ORDERS ||--|{ SHIPMENTS : "split by seller"
    SHIPMENTS ||--|{ ORDER_ITEMS : contains
    ORDER_ITEMS }o--|| PRODUCT_VARIANTS : snapshot_of
    ORDERS ||--o{ PAYMENTS : "paid by"
    ORDERS ||--o{ ORDER_EVENTS : timeline
    COUPONS ||--o{ ORDERS : "applied to"

    CONVERSATIONS ||--|{ CONVERSATION_PARTICIPANTS : has
    CONVERSATIONS ||--o{ MESSAGES : contains
    CONVERSATIONS }o--o| PRODUCTS : "about"
    CONVERSATIONS }o--o| ORDERS : "about"

    PROFILES ||--o{ CONCIERGE_SESSIONS : starts
    CONCIERGE_SESSIONS ||--o{ CONCIERGE_TURNS : contains
    AGENT_CLIENTS ||--o{ AGENT_CHECKOUT_SESSIONS : creates
    AGENT_CHECKOUT_SESSIONS }o--o| ORDERS : "becomes"
```

## 2. Tables (key columns)

| Table | Key columns | Notes |
|---|---|---|
| `profiles` | `id (= auth.users.id)`, `full_name`, `avatar_url`, `phone`, `role ('customer','seller','admin')`, `locale`, `currency` | Created by trigger on sign-up |
| `addresses` | `id`, `user_id`, `label`, `line1`, `division`, `district`, `upazila`, `postcode`, `country`, `is_default` | BD geo-hierarchy plus international |
| `sellers` | `id`, `owner_id`, `name`, `slug (unique)`, `logo_url`, `bio`, `status ('pending','approved','suspended')`, `rating_avg` | |
| `categories` | `id`, `parent_id`, `slug`, `name_en`, `name_bn`, `position` | Tree |
| `products` | `id`, `seller_id`, `category_id`, `slug`, `title_en`, `title_bn`, `description_*`, `base_price_bdt`, `status ('draft','active','archived')`, `rating_avg`, `rating_count`, `search_tsv (generated tsvector)`, `created_at` | GIN on `search_tsv`, trigram on titles |
| `product_variants` | `id`, `product_id`, `sku (unique)`, `options jsonb {size,color}`, `price_bdt`, `compare_at_bdt` | |
| `inventory` | `variant_id (PK)`, `on_hand`, `reserved`, `low_stock_threshold` | `CHECK (reserved <= on_hand)` |
| `stock_movements` | `id`, `variant_id`, `delta`, `reason ('order','restock','adjust','release')`, `ref_id` | Audit trail |
| `product_images` | `id`, `product_id`, `url`, `alt_en`, `alt_bn`, `position`, `blurhash` | |
| `product_embeddings` | `product_id (PK)`, `text_vec vector(768)`, `image_vec vector(…)`, `model`, `updated_at` | HNSW indexes; dimensions depend on the embedding model chosen in Phase 4 |
| `carts` / `cart_items` | `cart.id`, `user_id nullable`, `guest_token`; `item.variant_id`, `qty` | Guest cart merged on login |
| `orders` | `id`, `number (human-friendly)`, `user_id`, `status`, `currency`, `subtotal`, `shipping`, `discount`, `tax`, `total`, `address_snapshot jsonb`, `coupon_id`, `source ('web','concierge','agent_api')` | `source` lets us measure Concierge impact |
| `shipments` | `id`, `order_id`, `seller_id`, `status`, `tracking_no`, `eta` | One per seller |
| `order_items` | `id`, `shipment_id`, `variant_id`, `title_snapshot`, `unit_price`, `qty` | Price snapshot |
| `order_events` | `id`, `order_id`, `type`, `payload`, `created_at` | Timeline and Realtime feed |
| `payments` | `id`, `order_id`, `provider ('stripe','sslcommerz','cod')`, `provider_ref`, `amount`, `status`, `raw jsonb` | Unique `(provider, provider_ref)` for idempotency |
| `reviews` | `id`, `product_id`, `user_id`, `rating 1-5`, `body`, `images[]`, `verified_purchase` | One per user per product |
| `wishlist_items` | `user_id`, `product_id` | Composite primary key |
| `coupons` | `code citext unique`, `type ('percent','fixed')`, `value`, `min_order`, `seller_id nullable`, `starts_at`, `ends_at`, `max_uses` | |
| `conversations` | `id`, `type ('buyer_seller','support')`, `product_id?`, `order_id?`, `last_message_at` | |
| `conversation_participants` | `conversation_id`, `user_id`, `last_read_at` | Unread counts |
| `messages` | `id`, `conversation_id`, `sender_id`, `body`, `attachments jsonb`, `created_at` | Realtime publication enabled |
| `concierge_sessions` / `concierge_turns` | `turn.role`, `content`, `tool_calls jsonb`, `latency_ms`, `tokens_in/out`, `cost_usd` | Powers Concierge analytics and evals |
| `agent_clients` | `id`, `name`, `api_key_hash`, `scopes[]`, `rate_limit` | External agents |
| `agent_checkout_sessions` | `id`, `client_id`, `status ('open','awaiting_buyer','completed','cancelled')`, `line_items jsonb`, `buyer_email`, `order_id?` | UCP/ACP-style lifecycle |

## 3. Row-level security (summary)

| Table | Read | Write |
|---|---|---|
| `products` (status `active`) | Everyone | Owning seller; admin |
| `orders` | Owner, sellers with a shipment in the order (their shipment only), admin | Server only (service role via webhooks/actions) |
| `messages` | Conversation participants | Participants (insert only, `sender_id = auth.uid()`) |
| `addresses`, `carts`, `wishlist_items` | Owner | Owner |
| `concierge_*` | Owner, admin | Server |
| `agent_*` | Admin | Server |

## 4. Seed data plan

- 5 top-level categories and about 25 subcategories (bilingual).
- 12 sellers, about 300 products, 2–4 variants each, 3–5 images each (AI-generated product photography, labeled as demo).
- 50 users, about 400 orders spread across all statuses (so the dashboards look alive), about 1,200 reviews.
- A scale seed script for 10,000 products and 1,000 users (used for NFR-SCALE-03 testing only).
