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
    PROFILES ||--o{ VENDOR_STAFF_MEMBERS : "works as staff"
    SELLERS ||--o{ VENDOR_STAFF_MEMBERS : "assigned to"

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

> **Standardized per `DEC-001` / `ADR-008`:** All monetary columns use **integer minor units (`*_paisa`, where `৳1 = 100 paisa`)** to prevent float rounding drift. Auth runs via Auth.js v5 over `public.users`, making 100% of schema & RLS portable between Docker Postgres 16 and Supabase Free Postgres.

| Table | Key columns | Notes |
|---|---|---|
| `users` | `id (uuid PK)`, `email citext unique`, `password_hash`, `email_verified_at`, `created_at` | Auth.js v5 identity table (bcrypt hash; identical in Docker & Cloud) |
| `profiles` | `id (= users.id)`, `full_name`, `avatar_url`, `phone`, `role ('customer','seller','vendor_staff','manager','support','admin')`, `locale`, `currency` | `DEC-002` six-role RBAC. `BEFORE UPDATE` trigger prevents self-escalation (`SEC-05`); only `admin` may change roles via guarded API |
| `addresses` | `id`, `user_id`, `label`, `line1`, `division`, `district`, `upazila`, `postcode`, `country`, `is_default` | BD geo-hierarchy plus international |
| `sellers` | `id`, `owner_id`, `name`, `name_bn`, `slug (unique)`, `region_en`, `region_bn`, `logo_url`, `bio`, `status ('pending','approved','suspended')`, `rating_avg` | Owning workshop; public storefront shows approved sellers only; **status auto-suspended on profile role demotion from 'seller'** |
| `vendor_staff_members` | `id`, `user_id`, `seller_id`, `status ('active','suspended','revoked')`, `title`, `created_at`, `updated_at` | `DEC-002`: scopes a `vendor_staff` user to one assigned seller (`UNIQUE (user_id, seller_id)`, `ENABLE` + `FORCE RLS`) |
| `categories` | `id`, `parent_id`, `slug`, `name_en`, `name_bn`, `position` | Tree |
| `products` | `id`, `seller_id`, `category_id`, `slug`, `title_en`, `title_bn`, `description_*`, `craft_origin_*`, `base_price_paisa`, `min_negotiable_price_paisa nullable`, `status ('draft','active','archived')`, `rating_avg`, `rating_count`, `search_tsv (generated tsvector)`, `created_at` | GIN on `search_tsv`, trigram on titles; `min_negotiable_price_paisa` is server-only (never exposed to buyer client!). Manager moderation updates `status` only with audit log |
| `product_variants` | `id`, `product_id`, `sku (unique)`, `options jsonb {size,color}`, `price_paisa`, `compare_at_paisa` | Integer paisa (`৳2,900 = 290000`) |
| `inventory` | `variant_id (PK)`, `on_hand`, `reserved`, `low_stock_threshold` | `CHECK (reserved <= on_hand AND on_hand >= 0)` |
| `stock_reservations` | `id`, `variant_id`, `order_id`, `qty`, `expires_at`, `released_at` | 15-min lazy TTL expiry (`WHERE expires_at > now() AND released_at IS NULL`) |
| `stock_movements` | `id`, `variant_id`, `delta`, `reason ('order','restock','adjust','release')`, `ref_id` | Audit trail |
| `product_images` | `id`, `product_id`, `url`, `kind` (`hero`/`studio`/`macro`), `alt_en`, `alt_bn`, `position`, `blurhash` | |
| `product_embeddings` | `product_id (PK)`, `text_vec vector(768)`, `image_vec vector(768)`, `model`, `updated_at` | HNSW indexes; fixed 768-dim Gemini embeddings |
| `carts` / `cart_items` | `cart.id`, `user_id nullable`, `guest_token`; `item.variant_id`, `qty` | Guest cart merged on login |
| `orders` | `id`, `number (human-friendly)`, `user_id nullable`, `guest_email`, `guest_token_hash`, `status`, `currency`, `subtotal_paisa`, `shipping_paisa`, `discount_paisa`, `tax_paisa`, `total_paisa`, `address_snapshot jsonb`, `cod_refund_wallet jsonb nullable`, `coupon_id`, `source ('web','concierge','agent_api')` | `guest_token_hash` powers signed `/track` lookups for guest buyers; `cod_refund_wallet` stores bKash/Nagad for COD returns |
| `shipments` | `id`, `order_id`, `seller_id`, `status`, `courier`, `tracking_no`, `shipping_paisa`, `eta` | One per seller; supports Pathao/Steadfast/RedX/Sundarban |
| `order_items` | `id`, `shipment_id`, `variant_id`, `title_snapshot`, `unit_price_paisa`, `qty` | Price snapshot |
| `order_events` | `id`, `order_id`, `type`, `payload`, `created_at` | Timeline & cursor-poll realtime feed |
| `payments` | `id`, `order_id`, `provider ('stripe','sslcommerz','cod','sandbox')`, `provider_ref`, `amount_paisa`, `status`, `raw jsonb` | Unique `(provider, provider_ref)`; customers read sanitized `payments_public` view (excludes `raw`) |
| `reviews` | `id`, `product_id`, `user_id`, `rating 1-5`, `body`, `images[]`, `verified_purchase` | One per user per product |
| `wishlist_items` | `user_id`, `product_id` | Composite primary key |
| `coupons` | `code citext unique`, `type ('percent','fixed')`, `value`, `min_order_paisa`, `seller_id nullable`, `starts_at`, `ends_at`, `max_uses`, `used_count` | |
| `conversations` | `id`, `type ('buyer_seller','support')`, `product_id?`, `order_id?`, `last_message_at` | |
| `conversation_participants` | `conversation_id`, `user_id`, `last_read_at` | Unread counts |
| `messages` | `id`, `conversation_id`, `sender_id`, `body`, `attachments jsonb`, `created_at` | Cursor-indexed for portable `/api/realtime/events` |
| `concierge_sessions` / `concierge_turns` | `turn.role`, `content`, `tool_calls jsonb`, `latency_ms`, `tokens_in/out`, `cost_usd` | Powers Concierge analytics and evals |
| `agent_clients` | `id`, `name`, `api_key_hash`, `scopes[]`, `rate_limit` | External agents |
| `agent_checkout_sessions` | `id`, `client_id`, `idempotency_key unique`, `approval_token_hash`, `status ('open','awaiting_buyer','completed','cancelled')`, `line_items jsonb`, `buyer_email`, `order_id?`, `expires_at` | UCP/ACP-style lifecycle with signed buyer approval link |
| `admin_audit_logs` | `id`, `actor_id`, `action`, `target_type`, `target_id`, `diff jsonb`, `created_at` | Immutable log of seller approvals, product moderation, refunds, API key lifecycle |
| `dev_email_inbox` | `id`, `to_email`, `subject`, `html_body`, `created_at` | Used ONLY under `HAAT_DEMO_MODE=isolated` when `RESEND_API_KEY` is unset |
| `bargain_sessions` | `id`, `user_id nullable`, `product_ids uuid[]`, `rounds jsonb`, `agreed_discount_paisa`, `issued_coupon_id nullable`, `expires_at` | Powers `XF-18` AI *Dor-Dam*; server clamps strictly above `min_negotiable_price_paisa` |
| `tryon_jobs` | `id`, `user_id nullable`, `product_id`, `status ('queued','done','fallback','failed')`, `result_url`, `expires_at` | Powers `XF-17` AI Dress Trial; user upload & output auto-deleted after 1 hour |
| `api_plans` | `id`, `slug ('sandbox','starter','growth','enterprise')`, `price_paisa`, `monthly_quota`, `rpm_limit`, `max_keys`, `max_webhooks`, `allowed_scopes[]` | Commercial API tiers (`docs/plan/25-api-monetization-platform.md`) |
| `api_subscriptions` | `id`, `user_id`, `plan_id`, `status ('active','past_due','cancelled')`, `provider ('sslcommerz','stripe','sandbox')`, `provider_sub_id`, `current_period_start/end` | Tracks active developer API plans & BDT/USD invoices |
| `api_keys` | `id`, `user_id`, `subscription_id`, `name`, `env ('test','live')`, `key_prefix`, `key_hash unique`, `scopes[]`, `status ('active','rotating','revoked')`, `expires_at nullable`, `last_used_at` | Raw key shown ONCE at creation; verified via prefix + timing-safe SHA-256 (`SEC-12`); supersedes basic `agent_clients` |
| `api_usage_events` & `api_usage_monthly` | `event`: `id`, `api_key_id`, `endpoint`, `status_code`, `latency_ms`, `units`, `created_at`; `monthly`: `(user_id, period_ym)` atomic `units_used` | Powers live usage dashboard & quota enforcement (zero paid Redis) |
| `webhook_endpoints` & `webhook_deliveries` | `endpoint`: `id`, `user_id`, `url`, `secret_hash`, `events[]`, `active`; `delivery`: `id`, `endpoint_id`, `event_id`, `status_code`, `attempts`, `next_retry_at`, `response_snippet` | Signed outbound customer webhooks with DNS/private-IP anti-SSRF validation |

## 3. Row-level security (summary)

All public tables have `ENABLE` + `FORCE ROW LEVEL SECURITY`. `DEC-002` adds the six-role matrix enforced by helper functions (`haat_role()`, `haat_is_vendor_staff_for(seller_id)`). `MIGRATION-0008` hardens write policies and adds manager update restrictions:

| Table | Read | Write |
|---|---|---|
| `products` | Active approved rows for all; owning seller sees own drafts; `manager`/`admin` see all | Owning seller (`haat_role() IN ('seller','admin')` + approved seller); `manager`/`admin` status moderation with `admin_audit_logs`; `vendor_staff` cannot edit products; **manager restricted to status-only updates** |
| `product_variants`, `inventory` | Storefront reads active variants; owning seller, assigned `vendor_staff`, manager, admin | Owning seller (`haat_role() IN ('seller','admin')` + approved seller); `vendor_staff` may update `inventory` only for variants of an active assigned `seller_id`; admin |
| `vendor_staff_members` | Own membership rows, seller owner, admin | Seller owner/admin; `vendor_staff` cannot grant or widen assignments |
| `orders` | Owner, sellers with a shipment in the order (summary only), `manager`/`support`/`admin` (read-only), admin | Server only (service role via webhooks/actions) |
| `dev_email_inbox` | `support`/`admin` read-only (plus admin write) in isolated demo mode | Admin/server only |
| `admin_audit_logs` | Admin (manager insert gated: own actor_id) | Insert-only append via trigger/API; **manager insert requires `haat_role() = 'admin'` OR (`haat_role() = 'manager'` AND `actor_id = haat_uid()`)** |
| `messages` | Conversation participants | Participants (insert only, `sender_id = auth.uid()`) |
| `addresses`, `carts`, `wishlist_items` | Owner | Owner |
| `concierge_*` | Owner, admin | Server |
| `agent_*` | Admin | Server |

## 4. Seed data plan

- 5 top-level categories and about 25 subcategories (bilingual).
- 12 sellers, about 300 products, 2–4 variants each, 3–5 images each (AI-generated product photography, labeled as demo).
- 50 users, about 400 orders spread across all statuses (so the dashboards look alive), about 1,200 reviews.
- Nine demo personas (`ayesha@haat.demo`, `karim@haat.demo`, `rafiq@haat.demo`, `nadia@haat.demo`, `tariq@haat.demo`, `admin@haat.demo`, `shahnaz@haat.demo`, `bilal@haat.demo`, `zara@haat.demo`) mapped 1:1 to the `DEC-002` roles plus additional personas; `rafiq` is assigned to Karim Handloom via `vendor_staff_members`.
- A scale seed script for 10,000 products and 1,000 users (used for NFR-SCALE-03 testing only).
