# 07 — API Design

Most storefront mutations are **Next.js server actions** (type-safe, CSRF-protected, no public surface). Public HTTP endpoints exist only where needed: webhooks, streaming Concierge, the external agent API and feeds.

## 1. Server actions (internal)

| Module | Action | Input (Zod) | Auth |
|---|---|---|---|
| cart | `addToCart`, `updateQty`, `removeItem`, `applyCoupon` | `{variantId, qty}` … | Guest or user |
| checkout | `placeOrder` | `{addressId \| address, paymentMethod, couponCode?}` | Guest (email) or user |
| account | `updateProfile`, `upsertAddress`, `deleteAddress` | | User |
| wishlist | `toggleWishlist` | `{productId}` | User |
| reviews | `createReview` | `{productId, rating, body, images[]}` | Verified buyer |
| messaging | `startConversation`, `sendMessage`, `markRead` | | User |
| seller | `createProduct`, `updateProduct`, `archiveProduct`, `adjustStock`, `acceptShipment`, `markShipped` | | Seller (owner) |
| admin | `approveSeller`, `moderateProduct`, `refundOrder` | | Admin |
| concierge | `applyProposedCartDiff` | `{proposalId}` | Owner of the proposal |

All actions return `Result<T, AppError>`; no exceptions cross the boundary.

## 2. Route handlers (HTTP)

| Method & path | Purpose | Auth |
|---|---|---|
| `POST /api/concierge` | Streaming chat (Vercel AI SDK protocol) with tool calls | User or guest (rate limited) |
| `POST /api/search/visual` | Upload an image, get similar products | Rate limited |
| `GET /api/search/suggest?q=` | Typeahead suggestions | Public, edge cached |
| `POST /api/webhooks/stripe` | Stripe events | Signature verified |
| `POST /api/webhooks/sslcommerz` | IPN validation | Validation API plus hash |
| `GET /api/health` | Liveness and database ping | Public |
| `GET /api/cron/*` | Release reservations, simulate courier, abandoned carts, re-embed | `CRON_SECRET` |

### Role-guarded RBAC endpoints (`DEC-002`)

These route handlers validate JSON with Zod, require an Auth.js session (`auth()`), check the role in application code, then run inside `asUser({ userId, role })` so PostgreSQL RLS remains authoritative. Cross-origin state-changing calls are rejected via `assertSameOriginJson`.

| Method & path | Purpose | Body (Zod) | Auth / RLS scope |
|---|---|---|---|
| `POST /api/rbac/staff-stock` | Update on-hand stock for assigned workshop inventory | `{ variantId: uuid, onHand: int 0..1_000_000 }` | `vendor_staff` (assigned `seller_id` only) or `admin`; RLS rejects unassigned variants with 0 rows / `42501` |
| `POST /api/rbac/moderate-product` | Publish, unpublish, or archive a catalog listing | `{ productId: uuid, status: 'draft' \| 'active' \| 'archived' }` | `manager` or `admin`; inserts `admin_audit_logs` entry |
| `POST /api/admin/users/role` | Assign one of the six RBAC roles to an account | `{ userId: uuid, role: six-role enum }` | `admin` only; self-demotion blocked; writes audit entry |
| `POST /api/seller/products` | Publish a seller product (existing flow) | seller product schema | `seller` or `admin`; guarded at `/seller/products/new` by `canAccessPanel(role, "seller_new")` |

All errors return JSON `{ title, status, errors? }` with `400`/`401`/`403`/`404`/`500`; `403` is returned when RLS yields no visible/mutable row for the caller's role.

## 3. External Agent Commerce API (`/api/agent/v1`)

Modeled on the public concepts of Google's **UCP** (merchant-hosted manifest plus checkout-session lifecycle) and OpenAI/Stripe's **ACP** (feeds plus agentic checkout). Spec conformance is checked in Phase 4. Until then, this is "UCP/ACP-inspired".

### Discovery

```http
GET /.well-known/ucp            → capability manifest (JSON)
GET /llms.txt                   → human/LLM-readable store guide
GET /api/agent/v1/feed.json     → product feed (paginated, JSON)
```

### Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/agent/v1/products?q=&category=&max_price=&in_stock=` | Search the catalog (hybrid search) |
| `GET` | `/api/agent/v1/products/{id}` | Product with variants, stock and delivery estimate |
| `POST` | `/api/agent/v1/checkout-sessions` | Create a session `{line_items[], buyer:{email}, shipping_address}` |
| `GET` | `/api/agent/v1/checkout-sessions/{id}` | Get the session (totals, status) |
| `PATCH` | `/api/agent/v1/checkout-sessions/{id}` | Update items or address |
| `POST` | `/api/agent/v1/checkout-sessions/{id}/complete` | Moves to `awaiting_buyer`; the buyer gets an approval link and pays on Haat |
| `POST` | `/api/agent/v1/checkout-sessions/{id}/cancel` | Cancel |

Auth: `Authorization: Bearer <agent_api_key>` (hashed at rest), with scopes `catalog:read` and `checkout:write`.
Errors follow RFC 9457 (`application/problem+json`). Mutations require an `Idempotency-Key` header.

### Example

```http
POST /api/agent/v1/checkout-sessions
Authorization: Bearer hk_test_…
Idempotency-Key: 7f9c…

{
  "line_items": [{ "variant_id": "var_123", "quantity": 1 }],
  "buyer": { "email": "nusrat@example.com" },
  "shipping_address": { "district": "Dhaka", "line1": "House 12, Road 5", "country": "BD" }
}
```

```json
{
  "id": "acs_01J…",
  "status": "open",
  "currency": "BDT",
  "totals": { "subtotal": 2900, "shipping": 80, "tax": 0, "total": 2980 },
  "line_items": [{ "variant_id": "var_123", "title": "Blush tant saree", "quantity": 1, "unit_price": 2900 }],
  "expires_at": "2026-12-20T10:00:00Z"
}
```

## 4. Concierge tool contracts

```ts
search_products({ query: string, filters?: { category?: string; min_price?: number; max_price?: number; in_stock?: boolean; min_rating?: number }, limit?: number }) => ProductCard[]
visual_search({ image_id: string, limit?: number }) => ProductCard[]
get_product({ product_id: string }) => ProductDetail
compare_products({ product_ids: string[] }) => ComparisonTable
estimate_delivery({ variant_id: string, district: string }) => { eta_date: string; fee_bdt: number }
propose_cart_changes({ add?: {variant_id: string; qty: number}[], remove?: string[] }) => { proposal_id: string; diff: CartDiff; new_total: number }
get_order_status({ order_number: string }) => OrderTimeline   // RLS: own orders only
handoff_to_human({ reason: string, context: string }) => { conversation_id: string }
```

## 5. Versioning and docs

- Agent API versioned in the path (`v1`). OpenAPI 3.1 spec generated from Zod (`zod-openapi`) and served at `/api/agent/v1/openapi.json`, plus a rendered docs page at `/developers`.
