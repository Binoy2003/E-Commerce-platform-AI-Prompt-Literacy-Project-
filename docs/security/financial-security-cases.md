# Financial, Webhook & Race-Condition Security Test Cases (`SEC-07`)

Executed as automated Vitest integration tests before merging any checkout, cart, inventory, coupon, or payment branch.

| ID | Attack / Failure Scenario | Expected Safe Behavior |
|---|---|---|
| **FIN-01** | **Client price tampering:** Request attempts to submit custom `unit_price: 1` or pre-computed `total: 10` in checkout payload | Server ignores client prices; recalculates strictly from `product_variants.price_bdt` inside checkout DB transaction |
| **FIN-02** | **Tampered Stripe webhook signature:** `POST /api/webhooks/stripe` with forged `stripe-signature` header | Returns HTTP `400`; order status remains `pending`; zero stock committed |
| **FIN-03** | **Duplicate Stripe webhook replay:** Valid `checkout.session.completed` delivered 3 times concurrently | `UNIQUE (provider, provider_ref)` + idempotent state check ensures order transitions `pending → paid` once, stock deducted once, confirmation email queued once |
| **FIN-04** | **SSLCommerz forged IPN:** `POST /api/webhooks/sslcommerz` with spoofed `status=VALID` and fake `val_id` | Server validates `val_id` against SSLCommerz validation API + verifies amount & currency match DB order before marking `paid` |
| **FIN-05** | **Last-item concurrency race:** 2 buyers call `placeOrder` simultaneously for the final 1 unit in stock (`on_hand = 1, reserved = 0`) | `SELECT … FOR UPDATE` + `CHECK (reserved <= on_hand)` guarantees exactly 1 succeeds and 1 receives clean `OUT_OF_STOCK` error |
| **FIN-06** | **Reservation expiry cleanup:** Buyer A starts checkout (reserves last item), abandons for > 15 min; Buyer B checks out | Lazy expiration (`expires_at <= now()`) releases Buyer A's stale reservation inside transaction so Buyer B succeeds without needing a paid 15-min cron |
| **FIN-07** | **Coupon abuse:** Apply expired coupon, below `min_order` coupon, wrong-seller coupon, or exceed `max_uses` concurrently | All rejected server-side inside transaction; `max_uses` checked atomically |
| **FIN-08** | **Negative / float / overflow quantity:** `qty: -1`, `qty: 0`, `qty: 1.5`, `qty: 999999` | Zod `z.number().int().min(1).max(50)` rejects immediately with HTTP `400` |
| **FIN-09** | **Currency rounding mismatch:** Checkout switches BDT ↔ USD mid-session | Order locks exact currency & integer minor units at creation; webhook verifies `payment.amount === order.total` and `payment.currency === order.currency` |
| **FIN-10** | **Unauthorized refund / cancel:** Customer tries to call `refundOrder` or cancel an already-`shipped` order | Role check rejects customer on `refundOrder` (admin only); state machine rejects direct cancel once `shipped` (must use `return_requested` after `delivered`) |
