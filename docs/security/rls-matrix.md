# RLS & Authorization Security Test Matrix (`SEC-05`)

Every table in [`docs/06-data-model.md`](../plan/06-data-model.md) MUST have `ENABLE ROW LEVEL SECURITY` and automated positive + negative integration tests run by `07-tester-qa` and audited by `08-bug-finder-security`.

**Actors:** `anon` (unauthenticated) · `custA` (owner) · `custB` (other customer) · `sellerA` (product/shipment owner) · `sellerB` (other seller) · `admin`

| Table | `anon` | `custA` (own) | `custB` (other) | `sellerA` (own) | `sellerB` (other) | `admin` | Mandatory Negative Test Assertions |
|---|---|---|---|---|---|---|---|
| `profiles` | 🚫 | R/W (non-role cols) | 🚫 (except public display name via view) | R/W (non-role cols) | 🚫 | R/W | `custA` CANNOT `UPDATE profiles SET role = 'admin'` |
| `addresses` | 🚫 | R/W | 🚫 | R/W (own) | 🚫 | R | `custB` receives 0 rows on `SELECT * FROM addresses WHERE id = <custA_addr>` |
| `sellers` | R (`approved` only) | R (`approved`) / INSERT (`pending`) | R (`approved`) | R/W (non-status cols) | R (`approved`) | R/W | `sellerA` CANNOT self-set `status = 'approved'` |
| `products` | R (`active` only) | R (`active`) | R (`active`) | R/W (own) | R (`active` only) | R/W | `sellerB` CANNOT update/delete `sellerA`'s product; `anon` cannot see `draft`/`archived` |
| `product_variants` & `inventory` | R (active products) | R | R | R/W (own) | R | R/W | `custA` CANNOT mutate `inventory.on_hand` or `price_bdt` |
| `carts` / `cart_items` | Own guest token via server only | R/W | 🚫 | R/W (own) | 🚫 | R | `custB` CANNOT read or delete `custA`'s cart items |
| `orders` | 🚫 | R (own) | 🚫 | R (via own `shipments` only, no other seller items) | 🚫 | R/W (server) | `custA` CANNOT `INSERT`/`UPDATE` `orders.status = 'paid'` directly from client |
| `shipments` | 🚫 | R (own order) | 🚫 | R + status update (`processing`→`shipped`) on own | 🚫 | R/W | `sellerB` CANNOT read or mark shipped `sellerA`'s shipment |
| `payments` | 🚫 | R (sanitized summary) | 🚫 | 🚫 | 🚫 | R | Zero direct client `INSERT`/`UPDATE`; webhook service-role only |
| `reviews` | R | R/W (verified buyers only) | R | R | R | R/Delete | `custB` CANNOT edit/delete `custA`'s review or forge `verified_purchase = true` |
| `wishlist_items` | 🚫 | R/W | 🚫 | R/W (own) | 🚫 | R | `custB` receives 0 rows on `custA`'s wishlist |
| `conversations` / `messages` | 🚫 | R/Insert (participant only) | 🚫 | R/Insert (participant only) | 🚫 | R/Insert (`support` & moderation) | `custB` CANNOT read or inject messages into `(custA, sellerA)` thread; `sender_id` MUST equal `auth.uid()` |
| `concierge_sessions` / `concierge_turns` | 🚫 | R (own) | 🚫 | R (own) | 🚫 | R | `custB` CANNOT read `custA`'s Concierge history |
| `agent_clients` / `agent_checkout_sessions` | 🚫 | Own approval token via server | 🚫 | 🚫 | 🚫 | R/W | `api_key_hash` NEVER readable by `anon`, `customer`, or `seller` |

## Verification Gate
- Run `pnpm test:integration -- rls` in CI on every PR touching `src/db/`.
- Every single `🚫` cell above MUST have an explicit failing-access assertion verifying `0 rows` or Postgres `42501 insufficient_privilege`.
