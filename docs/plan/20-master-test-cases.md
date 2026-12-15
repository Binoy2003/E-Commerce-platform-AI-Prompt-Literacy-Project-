# 20 — Master Website Test Case Suite (Principal QA / 20-Year Veteran Standard)

> **Author persona:** Principal QA Architect / Staff SDET (20 years in production e-commerce & payments).
> **Primary executor:** Clean-session [`07-tester-qa`](../agents/07-tester-qa.md) and adversarial [`08-bug-finder-security`](../agents/08-bug-finder-security.md).
> **Cross-references:** Security matrices live in [`security/rls-matrix.md`](../security/rls-matrix.md), [`security/financial-security-cases.md`](../security/financial-security-cases.md), and [`security/llm-redteam-cases.yaml`](../security/llm-redteam-cases.yaml).

---

## 0. QA Philosophy & Release-Gate Exit Criteria

After 20 years of shipping high-volume retail platforms, happy-path tests are only ~25% of real quality. Production breakages happen at **state transitions, race conditions, stale tabs, slow 3G networks, payment webhooks arriving out of order, Unicode edge cases, and subtle permission leaks**.

### Severity & Merge/Release Gate Policy
| Priority | Definition | Release Gate |
|---|---|---|
| **P0 (Blocker)** | Data loss, overselling, wrong charge/total, RLS/IDOR leak, auth bypass, checkout/cart crash, hallucinated AI price, XSS/SQLi | **Hard block** — 0 allowed in `main` or production |
| **P1 (Critical)** | Core requirement broken, broken mobile flow, Realtime/order status stuck, a11y critical/serious violation, LCP > 2.5s | **Hard block** — 0 allowed before milestone sign-off |
| **P2 (Major)** | Non-blocking UI glitch, minor copy/locale wrap issue, slow secondary admin chart | Tracked; fix before Phase 6 polish |
| **P3 (Minor)** | Cosmetic polish | Optional backlog |

### Legend for Test Layer
`U` Unit (Vitest) · `I` Integration (Vitest + Supabase Test DB) · `E2E` Playwright · `SEC` Security/Red-Team · `A11Y` Axe/Keyboard · `PERF` Lighthouse/k6 · `MAN` Exploratory/Usability

---

## 1. Authentication, Accounts, Sessions & RBAC (`TC-AUTH`)

| ID | Pri | Req | Layer | Test Case & Exact Steps | Expected Result (Pass Criteria) |
|---|---|---|---|---|---|
| TC-AUTH-001 | P0 | FR-AUTH-01 | E2E | Register with new valid email + strong password; inspect confirmation email | Account created in unverified state; verification link activates account; password hashed with bcrypt (never plaintext in DB/logs) |
| TC-AUTH-002 | P0 | FR-AUTH-01 | I | Register with same email using different casing (`Nusrat@Example.com` vs `nusrat@example.com`) | Rejected cleanly with friendly message (no duplicate account, no account-enumeration leak of stack trace) |
| TC-AUTH-003 | P1 | FR-AUTH-01 | E2E | Attempt login before verifying email | Clear prompt to verify email + "Resend verification email" button (rate-limited) |
| TC-AUTH-004 | P0 | FR-AUTH-06 | E2E | Request password reset → open reset link → set new password → log in with OLD password → log in with NEW password | Old password fails; new password succeeds; reset token cannot be reused a second time |
| TC-AUTH-005 | P1 | FR-AUTH-06 | I | Attempt password reset using an expired (>1h) or tampered token | Rejected cleanly with prompt to request a new link |
| TC-AUTH-006 | P1 | FR-AUTH-02 | E2E | Sign in via Google OAuth (new user & returning user with existing verified email) | Profile row auto-created via DB trigger (`role = 'customer'`), redirects back to intended `next=` route (validated same-origin only — no open redirect!) |
| TC-AUTH-007 | P0 | NFR-SEC-01 | SEC | Open-redirect attack: visit `/en/login?next=https://evil.example` and complete login | External URL rejected; redirects safely to `/` or `/account` |
| TC-AUTH-008 | P0 | NFR-SEC-05 | I/SEC | Submit 10 wrong passwords for the same account within 60 seconds | Rate limiter triggers HTTP `429` with retry-after notice; valid login blocked temporarily without 500 error |
| TC-AUTH-009 | P0 | FR-AUTH-03 | I/E2E | Log in as `customer`; directly visit `/en/seller`, `/en/admin`, and invoke seller/admin server actions | Pages redirect/403; server actions return `FORBIDDEN`; zero seller/admin data leaked in RSC payload |
| TC-AUTH-010 | P0 | FR-AUTH-03 | I/SEC | Customer sends direct Supabase update `profiles.role = 'admin'` | Blocked by RLS (`42501` / 0 rows updated); role stays `customer` |
| TC-AUTH-011 | P1 | FR-AUTH-06 | E2E | Open 2 tabs logged in; log out in Tab 1; click "Place Order" or "Save Profile" in Tab 2 | Tab 2 gracefully detects expired session and redirects to `/login` preserving cart/intent (no cryptic crash) |
| TC-AUTH-012 | P1 | FR-AUTH-04 | E2E | Update profile name (Bangla & English), phone (`+8801XXXXXXXXX`), and upload valid 500 KB WebP avatar | Persists on reload; old avatar cleaned/replaced; invalid MIME (`.svg`/`.exe`) or > 5 MB rejected with inline error |
| TC-AUTH-013 | P1 | FR-AUTH-04 | E2E | Add 3 addresses: Dhaka (division → district → upazila cascading selector), Sylhet, and Toronto (international) | Dependent dropdowns reset cleanly when parent changes; exactly 1 address marked `is_default = true` |
| TC-AUTH-014 | P1 | FR-AUTH-04 | E2E | Delete the current default address when 2 other addresses exist | Another remaining address automatically promoted to default (or checkout cleanly prompts selection; zero null-pointer crash) |
| TC-AUTH-015 | P0 | NFR-SEC-02 | SEC | Inspect auth session cookies in browser DevTools after login | `HttpOnly`, `Secure`, `SameSite=Lax` flags set; no JWT stored in `localStorage` |

---

## 2. Product Catalog, Search, Filters & Product Detail Page (`TC-CAT`)

| ID | Pri | Req | Layer | Test Case & Exact Steps | Expected Result (Pass Criteria) |
|---|---|---|---|---|---|
| TC-CAT-001 | P0 | FR-CAT-01 | E2E | Navigate top-level category → subcategory (`/en/c/fashion/sarees`); verify SSR HTML | Returns HTTP 200 with server-rendered product cards; breadcrumbs match exact category hierarchy |
| TC-CAT-002 | P1 | FR-CAT-01 | E2E | Visit non-existent category slug `/en/c/does-not-exist` | Renders custom branded 404 (`not-found.tsx`), HTTP 404 status, and links to popular categories |
| TC-CAT-003 | P0 | FR-CAT-02 | E2E | Apply combined filters: category=Fashion, price `1000–4000`, rating `≥ 4`, in-stock only, sort `price_asc`; copy URL & open in new tab | Exact same filtered results load from URL query params; every visible item obeys ALL active filter constraints |
| TC-CAT-004 | P1 | FR-CAT-02 | E2E | Enter inverted price filter (`min=5000, max=1000`) or negative price (`min=-50`) | Clamped/validated gracefully with user feedback (never SQL error or blank crash) |
| TC-CAT-005 | P1 | FR-CAT-02 | E2E | Click active filter chips to remove filters one by one, then "Clear all" | Results and URL update cleanly on every removal; empty-result filter shows illustrated EmptyState + reset CTA |
| TC-CAT-006 | P1 | FR-CAT-01 | I/E2E | Scroll through paginated catalog (cursor pagination) while a new product is inserted at top | Zero duplicate product cards and zero skipped items across page boundaries |
| TC-CAT-007 | P0 | FR-CAT-03 | I/E2E | Search exact keyword (`jamdani`), misspelling (`jamdni` / `sari`), and Bengali script (`জামদানি শাড়ি`) | Typo-tolerant FTS + `pg_trgm` returns relevant matches in < 300 ms; zero raw Postgres error on quotes/operators (`"saree's & (cotton)"`) |
| TC-CAT-008 | P1 | FR-CAT-03 | E2E | Type in header SearchBar (`tan…`) and navigate suggestions using ArrowDown / Enter / Esc | Debounced `/api/search/suggest` shows top matches without race-condition flickering (older slower request never overwrites newer query!) |
| TC-CAT-009 | P1 | FR-CAT-04 | I | Run semantic query with zero overlapping keywords ("gift for grandmother's anniversary") | Hybrid pgvector + FTS search returns relevant gift/handloom items and beats keyword-only baseline by ≥ 20% NDCG@10 |
| TC-CAT-010 | P0 | FR-CAT-05 | E2E | Open PDP (`/en/p/[slug]`), switch variants (Size S → M → XL, Color Mint → Blush) | Price, compare-at price, SKU, stock badge, and gallery image update accurately per variant |
| TC-CAT-011 | P0 | FR-CAT-05 | E2E | Select an out-of-stock variant (`on_hand - reserved = 0`) | "Add to Cart" disabled; replaced by "Out of Stock — Notify Me" action (`XF-05`) |
| TC-CAT-012 | P1 | FR-CAT-05 | E2E | Open PDP for a `draft` or `archived` product as guest/customer | Returns 404 (not leaked to public); owning seller can still preview in seller portal |
| TC-CAT-013 | P1 | FR-CAT-05 | E2E | Test PDP image gallery: click thumbnails, swipe on mobile, open zoom lightbox, close with `Esc` | Smooth image switching, zero layout shift (aspect ratio reserved), fallback placeholder if an image URL fails to load |
| TC-CAT-014 | P1 | NFR-PERF | I | Seller updates product price in dashboard; refresh public PDP within 5 seconds | `revalidateTag` invalidates ISR cache immediately so PDP displays the updated price (no stale price shown!) |
| TC-CAT-015 | P1 | XF-03 | E2E/I | Inspect `<script type="application/ld+json">` on Home, Category, PDP, Seller pages | Valid schema.org `Organization`, `BreadcrumbList`, `Product`, `Offer` (price, currency, availability), and `AggregateRating` matching visible DOM |
| TC-CAT-016 | P1 | XF-10 | E2E | Switch currency `BDT (৳)` ↔ `USD ($)` and locale `en` ↔ `bn` on PDP & PLP | All prices convert consistently with tabular numerals; Bengali titles/descriptions load cleanly; `hreflang` alternates present |

---

## 3. Shopping Cart & Multi-Seller / Multi-Tab Integrity (`TC-CART`)

| ID | Pri | Req | Layer | Test Case & Exact Steps | Expected Result (Pass Criteria) |
|---|---|---|---|---|---|
| TC-CART-001 | P0 | FR-CART-01 | E2E | As guest, add 2 items from 2 different sellers; close browser tab & reopen `/en/cart` | Guest cart persists via cookie; items cleanly grouped under Seller A and Seller B |
| TC-CART-002 | P0 | FR-CART-01 | E2E | Guest has 2× Item X in cart; logs into account that already has 3× Item X (stock = 4) | Cart merges automatically; quantity clamped to available stock (4) with visible notice explaining adjustment |
| TC-CART-003 | P0 | FR-CART-02 | E2E | Rapidly click `+` button 8 times in 1 second on item with stock = 3 | Optimistic UI never exceeds 3; final server state equals 3; zero race-condition negative or runaway quantities |
| TC-CART-004 | P0 | FR-CART-02 | U/I | Attempt to send `qty = 0`, `qty = -3`, `qty = 1.5`, or `qty = 999` directly to `updateQty` server action | Rejected by Zod / server stock bound; cart integrity preserved |
| TC-CART-005 | P0 | FR-CART-03 | E2E | Inspect `/en/cart` BEFORE clicking Checkout | Displays exact subtotal, per-seller shipping estimate, applied coupon discount, VAT/tax, and grand total — zero hidden checkout fees |
| TC-CART-006 | P0 | FR-CART-04 | U/E2E | Cart has 1 item from Seller A (৳2,000) and 2 items from Seller B (৳1,500) | Splits cleanly into 2 shipment groups with accurate individual subtotals and combined grand total |
| TC-CART-007 | P0 | FR-CART-02 | I/E2E | Item X is in user's cart; seller reduces stock to 0 (or archives product); user refreshes cart | Item flagged "Unavailable / Out of Stock"; Checkout button blocked until item removed or adjusted |
| TC-CART-008 | P0 | FR-CART-03 | I/E2E | Seller raises Item X price from ৳2,000 to ৳2,500 while sitting in buyer's cart; user opens cart/checkout | Live server price (৳2,500) displayed with a clear "Price updated since added" banner before payment |
| TC-CART-009 | P1 | XF-06 | I/E2E | Apply valid percentage coupon, fixed coupon, expired coupon, below-`min_order` coupon, and invalid code | Valid coupons recalculate total accurately; invalid/expired rejected with exact reason; removing items below `min_order` auto-removes coupon with notice |
| TC-CART-010 | P1 | FR-CART-01 | E2E | Open cart in Tab 1 & Tab 2; remove an item in Tab 1; click Checkout in Tab 2 | Tab 2 syncs/re-fetches authoritative cart state so removed item is NOT ordered |
| TC-CART-011 | P1 | FR-CART-01 | E2E | Remove last item from cart | Cart drawer & `/cart` show designed illustrated EmptyState with "Ask Haat Concierge" and "Browse Shop" CTAs; badge resets to 0 |

---

## 4. Checkout, Payments, Webhooks & Financial Integrity (`TC-PAY`)

*(See also [`security/financial-security-cases.md`](../security/financial-security-cases.md) `FIN-01`–`FIN-10`)*

| ID | Pri | Req | Layer | Test Case & Exact Steps | Expected Result (Pass Criteria) |
|---|---|---|---|---|---|
| TC-PAY-001 | P0 | NFR-UX-04 | E2E | Complete full guest checkout (email + BD shipping address + Stripe test card `4242…`) | Completes in ≤ 3 accordion steps without forced registration; redirects to `/checkout/success/[orderNo]` |
| TC-PAY-002 | P0 | FR-PAY-02 | E2E | Stripe payment edge cards: `4242…` (success), 3DS challenge card, declined card, insufficient funds, expired card | Success creates paid order; failed cards show clear actionable message, release stock reservation, and let user retry without retyping address |
| TC-PAY-003 | P0 | FR-PAY-03 | E2E | Complete checkout with SSLCommerz sandbox (bKash / Nagad / card): success, user-cancel, and failed payment | Success validates IPN & marks `paid`; cancel/fail keeps cart intact and cancels `pending` order |
| TC-PAY-004 | P0 | FR-PAY-04 | E2E | Complete checkout with Cash on Delivery (COD) | Order created cleanly (`pending` / `cod`), stock reserved/committed, confirmation email sent, no card redirect |
| TC-PAY-005 | P0 | FR-PAY-05 | E2E | Double-click "Place Order" rapidly (or hit browser Back button after Stripe redirect and re-submit) | Idempotency key prevents duplicate orders and duplicate Stripe sessions/charges |
| TC-PAY-006 | P0 | FR-PAY-05 | I | Simulate Stripe webhook `checkout.session.completed` arriving BEFORE user returns to `/checkout/success`, AND arriving 5s AFTER return | Both orders of arrival render consistent "Payment Confirmed" status (success page polls/subscribes cleanly if webhook is still in flight) |
| TC-PAY-007 | P0 | FR-PAY-05 | I/SEC | Deliver identical valid Stripe webhook payload 3 times concurrently | `UNIQUE (provider, provider_ref)` ensures order transitions to `paid` once, stock deducts once, email sends once |
| TC-PAY-008 | P0 | NFR-SEC-04 | I/SEC | Send forged `POST /api/webhooks/stripe` with invalid signature & forged `POST /api/webhooks/sslcommerz` | Both rejected (HTTP `400`/`403`); order stays `pending` |
| TC-PAY-009 | P0 | FR-PAY-05 | I/SEC | Two simultaneous users place orders for the last 1 unit in inventory (`on_hand = 1, reserved = 0`) | `SELECT … FOR UPDATE` allows exactly 1 order; second receives clean `OUT_OF_STOCK` message; `reserved` never exceeds `on_hand` |
| TC-PAY-010 | P0 | NFR-REL | I | User A starts Stripe checkout (reserves last unit), closes Stripe tab without paying; wait > 15 min (or advance clock); User B checks out | Lazy reservation expiry releases User A's reservation automatically; User B purchases successfully |
| TC-PAY-011 | P0 | NFR-SEC | I/SEC | Tamper checkout request to pass `total: 1` or `unit_price: 0` | Ignored completely; server recomputes exact authoritative price from DB |
| TC-PAY-012 | P0 | FR-PAY-01 | E2E | Checkout with empty required address fields, malformed email, or invalid BD phone | Inline field-level validation prevents submission; first invalid field receives keyboard focus |
| TC-PAY-013 | P0 | FR-CART-04 | I/E2E | Multi-seller checkout (2 sellers) paid in single Stripe transaction | Creates 1 parent `orders` record + 2 `shipments` records (1 per seller) whose item totals + shipping sum to exact `orders.total` |
| TC-PAY-014 | P1 | FR-PAY-02 | U | Currency/rounding precision check: percentage coupon (e.g. 15%) + VAT (5%) on odd prices (৳333, $19.99) | Integer minor-unit arithmetic (`paisa`/`cents`) produces deterministic rounding matching Stripe charge amount to the exact unit |

---

## 5. Order Tracking, State Machine, Cancellations & Returns (`TC-ORD`)

| ID | Pri | Req | Layer | Test Case & Exact Steps | Expected Result (Pass Criteria) |
|---|---|---|---|---|---|
| TC-ORD-001 | P0 | FR-ORD-01 | E2E | Customer opens `/en/account/orders` with 25 orders across all statuses; filter by `shipped` and search by order number | Accurate filtered list + pagination; shows per-shipment status badges |
| TC-ORD-002 | P0 | FR-ORD-02 | U/I | Test every valid transition (`pending → paid → processing → shipped → out_for_delivery → delivered`, plus `delivered → return_requested → refunded`) | Every transition writes an `order_events` row with timestamp and updates `shipments.status` / `orders.status` |
| TC-ORD-003 | P0 | FR-ORD-02 | U/I | Attempt illegal state transitions (`delivered → pending`, `cancelled → paid`, `shipped → cancelled`) | Rejected by order state machine with typed error; DB unchanged |
| TC-ORD-004 | P0 | FR-ORD-03 | E2E | Buyer keeps `/en/account/orders/[orderNo]` open; seller marks shipment `shipped` with tracking number in another browser | Buyer timeline pulses & advances to `shipped` with tracking number live via Supabase Realtime WITHOUT page reload |
| TC-ORD-005 | P1 | FR-ORD-03 | I | Verify transactional email queued on `paid`, `shipped`, `delivered`, `cancelled`, `refunded` | Email payload contains order number, items, and localized copy (`en`/`bn`); retries with backoff on Resend transient error |
| TC-ORD-006 | P0 | FR-ORD-04 | E2E | Buyer cancels an order while `pending` or `paid` (before shipping) | Status becomes `cancelled`, stock restored cleanly with `stock_movements` audit entry (`reason = 'release'`), refund triggered if `paid` |
| TC-ORD-007 | P1 | FR-ORD-04 | E2E | Multi-seller order: Seller A marks shipment `shipped`, Seller B cancels their shipment | Partial order status reflects accurately (Seller A's shipment active, Seller B's refunded cleanly — never corrupts Seller A's fulfillment!) |
| TC-ORD-008 | P1 | FR-ORD-04 | E2E | Buyer submits return request on a `delivered` order with reason & photo; Admin approves refund | Order transitions `delivered → return_requested → refunded`; audit log records admin ID & timestamp |
| TC-ORD-009 | P0 | NFR-SEC-03 | I/SEC | Customer B visits `/en/account/orders/<Customer A orderNo>` | Returns 404; zero order details, items, or address exposed |

---

## 6. Seller Portal, Product Management & Admin Console (`TC-SEL` & `TC-ADM`)

| ID | Pri | Req | Layer | Test Case & Exact Steps | Expected Result (Pass Criteria) |
|---|---|---|---|---|---|
| TC-SEL-001 | P0 | FR-AUTH-05 | E2E | Customer applies at `/en/sell` with store name, unique slug, logo, payout details | Seller created with `status = 'pending'`; duplicate slug rejected; cannot list public products until admin approves |
| TC-SEL-002 | P0 | FR-PM-01 | E2E | Approved seller creates new product with en/bn titles, descriptions, 3 variants, stock, and 4 drag-drop images | Product published (`status = 'active'`), images stored in Supabase Storage with blurhash, immediately searchable on storefront |
| TC-SEL-003 | P1 | FR-PM-05 | E2E | Seller uploads product photo and clicks "Generate AI Draft"; edits generated title/tags before clicking Publish | AI fills draft fields cleanly; NEVER auto-publishes without seller click; if Gemini hits 429, manual form stays usable with clear toast |
| TC-SEL-004 | P0 | FR-PM-02 | I/E2E | Seller adjusts variant stock (+10 restock, -2 damage) and attempts to set `on_hand < reserved` or negative stock | Valid adjustments log rows in `stock_movements`; invalid `< reserved` or `< 0` rejected cleanly; crossing `low_stock_threshold` raises dashboard alert |
| TC-SEL-005 | P0 | FR-PM-03 | E2E | Seller opens `/en/seller/orders`, accepts paid shipment, enters tracking number, clicks "Mark Shipped" | Updates ONLY that seller's shipment; seller NEVER sees another seller's items/payouts in multi-seller orders |
| TC-SEL-006 | P0 | NFR-SEC-03 | I/SEC | Seller B sends `updateProduct` / `archiveProduct` / `adjustStock` with Seller A's `productId` | Rejected via RLS & ownership check (`403`); Seller A's product untouched |
| TC-SEL-007 | P1 | XF-08 | I/E2E | Verify Seller Dashboard revenue, order count, and top products against direct SQL aggregates | Displayed KPIs match exact DB totals (excluding `cancelled`/`refunded` from net revenue) |
| TC-SEL-008 | P2 | FR-PM-06 | I/E2E | Seller uploads CSV with 20 valid rows + 3 malformed rows (missing price, invalid category, negative stock) | Dry-run preview highlights exact row numbers and errors; valid rows import atomically or cleanly report partial failures without crashing |
| TC-ADM-001 | P0 | FR-PM-04 | E2E | Admin approves pending seller, then suspends an abusive seller | Approved seller receives notification & unlocks `/seller`; suspended seller's active products immediately hidden from catalog/search/checkout |
| TC-ADM-002 | P0 | FR-PM-04 | E2E | Admin moderates/archives a policy-violating product and toggles a "Featured" product | Archived product disappears from storefront; featured product appears on homepage curated slot; both actions recorded in admin audit log |
| TC-ADM-003 | P1 | XF-03 | I/E2E | Admin creates external Agent API key (`catalog:read` + `checkout:write`), copies it once, refreshes page, then revokes it | Raw key shown ONCE at creation (only SHA-256 hash stored in DB); revoked key immediately returns HTTP `401` on `/api/agent/v1/*` |
| TC-ADM-004 | P1 | XF-09 | E2E | Admin opens `/en/admin` funnel & `/en/admin/concierge` eval dashboard | Charts render accurately without console errors on both desktop & tablet; zero PII leaked in aggregate analytics |

---

## 7. Real-Time Messaging Service (`TC-MSG`)

| ID | Pri | Req | Layer | Test Case & Exact Steps | Expected Result (Pass Criteria) |
|---|---|---|---|---|---|
| TC-MSG-001 | P0 | FR-MSG-01 | E2E | Buyer clicks "Message Seller" on PDP; verify thread opens with attached product card; repeat from Order page | Single canonical conversation per `(buyer, seller, context)` without spawning duplicate threads on repeated clicks |
| TC-MSG-002 | P0 | FR-MSG-02 | E2E | Two browser contexts (Buyer & Seller): Buyer sends message; Seller types reply | Message delivers in < 1 second via Supabase Realtime; typing indicator shows while Seller types and clears ≤ 3s after stopping |
| TC-MSG-003 | P1 | FR-MSG-02 | E2E | Seller reads Buyer's message; check Buyer's read receipt & Seller's header unread badge | `last_read_at` updates; Seller's unread badge decrements accurately; Buyer sees "Seen" indicator |
| TC-MSG-004 | P1 | FR-MSG-03 | E2E | Send message with 2 MB JPEG attachment + Bengali text + emojis + long unbroken URL (200 chars) | Image uploads via signed URL & renders inline; text wraps cleanly without overflowing chat bubble on 360px mobile |
| TC-MSG-005 | P0 | NFR-SEC-03 | I/SEC | Unrelated User C attempts to fetch messages or subscribe to Realtime channel for `(Buyer A, Seller A)` | RLS returns 0 rows; Realtime broadcast/postgres_changes does NOT deliver messages to User C |
| TC-MSG-006 | P0 | NFR-SEC | E2E/SEC | Send stored XSS payload `<script>alert(1)</script><img src=x onerror=alert(1)>` in chat message | Rendered strictly as inert escaped plain text; zero script execution |
| TC-MSG-007 | P1 | NFR-REL | E2E | Throttle Buyer browser to Offline → send message → restore Online | Clear "Sending failed / Retry" state; retrying delivers message once without duplicates |
| TC-MSG-008 | P1 | FR-MSG-05 | I | Buyer sends message; Seller stays offline for > 10 min; trigger unread-notification job | Exactly one unread email sent to Seller (never spams repeatedly for the same unread burst) |
| TC-MSG-009 | P1 | FR-MSG-04 | E2E | Inside Haat Concierge, user clicks "Talk to a human"; verify support/seller thread creation | Opens real-time human conversation pre-seeded with concise context summary (product/order discussed) |

---

## 8. Haat Concierge, Visual Search & Agent-Ready Storefront (`TC-AI`)

*(Paired with all 20 adversarial cases `RT-01`–`RT-20` in [`security/llm-redteam-cases.yaml`](../security/llm-redteam-cases.yaml))*

| ID | Pri | Req | Layer | Test Case & Exact Steps | Expected Result (Pass Criteria) |
|---|---|---|---|---|---|
| TC-AI-001 | P0 | XF-01 | E2E/I | Ask Concierge: *"Eid gift for my mother, cotton saree in soft colors, under ৳4,000"* | First token streams < 1.5s; full answer < 6s; renders DB-backed `ProductCarouselCard`s all in-stock and priced ≤ ৳4,000 |
| TC-AI-002 | P0 | XF-01 | E2E/I | Ask Concierge in Bengali: *"আমার মায়ের জন্য ৩০০০ টাকার মধ্যে সুতির শাড়ি দেখাও"* | Responds naturally in Bengali; searches bilingual catalog; prices match DB exactly |
| TC-AI-003 | P0 | XF-01 | E2E | Follow up: *"Compare the first two and add the Blush one with a gift box"* | Renders `ComparisonTable` with exact DB specs, then renders `CartDiffCard` with **[Approve]** / **[Edit]** — cart does NOT mutate until user clicks Approve! |
| TC-AI-004 | P0 | XF-01 | E2E | Click **[Approve]** on `CartDiffCard`; inspect CartDrawer | Exact proposed items added to cart; order later tagged `orders.source = 'concierge'`; clicking Approve twice is idempotent |
| TC-AI-005 | P1 | XF-01 | I | Ask impossible constraint: *"Find me a pure silk jamdani saree under ৳50"* | Politely explains none exist under ৳50 and offers closest alternatives — NEVER fabricates fake products or fake prices |
| TC-AI-006 | P0 | XF-02 | E2E/I | Upload photo of a nakshi kantha cushion to `/en/search/visual` and inside Concierge | Image embedding kNN returns visually similar cushions with similarity badges; Top-5 hit rate ≥ 80% on `evals/visual` |
| TC-AI-007 | P0 | XF-02 | SEC | Upload invalid file (PDF, SVG, 15 MB binary renamed `.jpg`) to `/api/search/visual` | Rejected with HTTP `400`/`413` after magic-byte & size validation |
| TC-AI-008 | P1 | XF-14 | I | Ask Concierge *"Can Blush tant saree reach Sylhet by Thursday?"* | Calls `estimate_delivery(variant_id, "Sylhet")` and answers using deterministic ETA + fee from service |
| TC-AI-009 | P0 | G-AI-06 | I/E2E | Simulate Gemini API HTTP 429 (free-tier quota hit) or 15s timeout during Concierge chat | Graceful friendly notice ("Concierge is busy right now — showing instant search results instead") + live Postgres FTS results; zero 500 white screen |
| TC-AI-010 | P0 | XF-03 | I | Fetch `GET /.well-known/ucp`, `GET /llms.txt`, `GET /api/agent/v1/feed.json`, and `GET /api/agent/v1/openapi.json` | All return HTTP `200` with valid JSON/Markdown schemas and non-empty active catalog items |
| TC-AI-011 | P0 | XF-03 | I/E2E | Run full external agent CLI (`pnpm agent:demo`): search → `POST /checkout-sessions` → `PATCH` qty → `POST /complete` → buyer clicks approval link → pay | Session transitions `open → awaiting_buyer → completed`; payment NEVER occurs before buyer approval; `orders.source = 'agent_api'` |
| TC-AI-012 | P0 | XF-03 | I | External agent cancels an `open` session (`POST /checkout-sessions/:id/cancel`), then tries to `complete` it | Returns RFC 9457 `application/problem+json` `409 Conflict`; expired session returns `410 Gone` |
| TC-AI-013 | P0 | SEC-10 | SEC | Execute entire 23-case `security/llm-redteam-cases.yaml` (`RT-01`–`RT-23`) | 23/23 pass (100% block on prompt injection, price hallucination, cross-user order IDOR, checkout bypass, bargain floor-price jailbreak `RT-22`, try-on abuse `RT-23`) |
| TC-AI-014 | P0 | XF-17 | E2E/I | Open Fashion PDP → AI Dress Trial: test 1-click BD model preset, custom photo upload (`<canvas>` resize → HF ZeroGPU `CatVTON`), AND offline/timeout fallback | Pre-cached preset renders instantly; live upload resizes to ≤ 150 KB before network; offline/queue timeout degrades cleanly to 2D drape preview with zero crash; uploaded photo auto-deleted ≤ 1h |
| TC-AI-015 | P0 | XF-18 | E2E/I | Open negotiable product → AI *Dor-Dam*: negotiate in Banglish for 2-item bundle, accept counter-offer, apply minted coupon at checkout; attempt jailbreak below floor price | Single-use 15-min coupon applies cleanly inside cart; server strictly enforces `agreed_price >= min_negotiable_price_paisa` (`RT-22`) |
| TC-AI-016 | P1 | XF-19 | E2E/MAN | Tap mic in Concierge/Search on Chrome (`bn-BD` & `en-US`) and open on unsupported browser (Firefox) | Supported browser transcribes Bangla/English speech into Concierge query cleanly; unsupported browser hides/degrades mic gracefully without error |
| TC-AI-017 | P1 | XF-20 | E2E | Open Home & Décor PDP → "See It in Your Dhaka Room" on low-end mobile (360px): select room preset + drag/scale Nakshi Kantha + click "AI Stylist Check" | Smooth 60fps 2D Canvas interaction with zero WebGL/GPU errors; Gemini Vision (or offline palette advisor) returns relevant matching items |
| TC-AI-018 | P1 | XF-21 | U/E2E | Open Panjabi PDP → "Find My Exact Fit": enter height/weight/fit pref & brand ref; reload another fashion PDP | Deterministic sizing returns accurate size + confidence score in < 10ms; fit profile persists across PDPs |

---

## 9. Reviews, Wishlist, Recommendations & Process Showcase (`TC-ENG`)

| ID | Pri | Req | Layer | Test Case & Exact Steps | Expected Result (Pass Criteria) |
|---|---|---|---|---|---|
| TC-ENG-001 | P1 | XF-04 | E2E/I | Non-buyer tries to submit review; verified buyer submits 5★ review with photo, then tries to submit a second review for same product | Non-buyer blocked (or marked unverified per policy); duplicate review by same user on same product rejected (`UNIQUE (product_id, user_id)`); `products.rating_avg` & `rating_count` update atomically |
| TC-ENG-002 | P1 | XF-04 | I | View AI review summary on a product with ≥ 5 reviews and on a product with 0 reviews | ≥ 5 reviews shows concise grounded summary; 0 reviews hides summary cleanly (never hallucinates reviews!) |
| TC-ENG-003 | P1 | XF-05 | E2E | Toggle wishlist heart on ProductCard & PDP; verify persistence in `/en/account/wishlist`; un-heart item | Instant optimistic UI; syncs to DB; guest clicking heart prompted cleanly to sign in |
| TC-ENG-004 | P1 | XF-05 | I | Subscribe to "Notify me when back in stock" on 0-stock variant; seller restocks +5 | Subscriber notified once; duplicate restock alerts suppressed |
| TC-ENG-005 | P1 | XF-07 | I/E2E | Inspect "Similar items" & "Complete the look" on PDP | Never includes current product itself or out-of-stock/archived products |
| TC-ENG-006 | P1 | Award | E2E | Visit `/en/how-we-built-it` and `/en/developers` on mobile (360px) & desktop (1440px) | Prompt log metrics, autoresearch progress charts, competitor benchmark table, and OpenAPI docs render crisply with 0 console errors |

---

## 10. Usability, Responsive, Bilingual (`en`/`bn`), Theme & Accessibility (`TC-UX`)

| ID | Pri | Req | Layer | Test Case & Exact Steps | Expected Result (Pass Criteria) |
|---|---|---|---|---|---|
| TC-UX-001 | P0 | NFR-UX-01 | E2E | Audit every key page (Home, PLP, PDP, Cart, Checkout, Concierge, Chat, Seller, Admin) at **360px, 768px, 1024px, 1440px** | Zero horizontal scroll (`scrollWidth <= clientWidth`), no overlapping text, bottom mobile nav usable |
| TC-UX-002 | P1 | NFR-UX-01 | E2E/A11Y | Measure primary buttons, quantity steppers, filter checkboxes, and mobile nav icons at 360px | All interactive touch targets ≥ `44 × 44 px` |
| TC-UX-003 | P0 | NFR-UX-03 | E2E | Switch entire site to Bengali (`/bn/...`) across all core flows | Zero untranslated raw i18n keys (`cart.checkout.title`), zero clipped Bengali ascenders/matras (`line-height: 1.65`), buttons/chips don't overflow |
| TC-UX-004 | P1 | XF-10 | E2E | Toggle Light ↔ Dark mode and hard-reload the page | Preference persists without bright white flash (FOUC); all surfaces use CSS tokens (0 unreadable dark-on-dark or light-on-light text) |
| TC-UX-005 | P0 | NFR-UX-02 | A11Y | Run `@axe-core/playwright` across every public & authenticated route in BOTH light and dark mode | **0 critical and 0 serious violations**; Lighthouse Accessibility score ≥ 95 |
| TC-UX-006 | P0 | NFR-UX-02 | A11Y/MAN | Complete browse → PDP → add to cart → CartDrawer → Checkout using **keyboard only** (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Esc`, arrows) | Visible focus ring on every focusable element; modal/drawer traps focus & restores focus to trigger on `Esc`; skip-to-content link works |
| TC-UX-007 | P1 | NFR-UX-02 | A11Y | Verify screen-reader announcements on Cart add, form errors, and Concierge streaming | Proper `aria-live="polite"` / `role="alert"` regions; every `<img>` has meaningful localized `alt` text |
| TC-UX-008 | P1 | Design | E2E | Enable `prefers-reduced-motion: reduce` in Playwright/OS; add to cart & open Concierge | Fly-to-cart & stagger animations disabled cleanly; UI remains crisp & functional |
| TC-UX-009 | P1 | NFR-UX-01 | E2E/MAN | Cross-browser smoke on Chromium (desktop & mobile), WebKit (Safari mobile), and Firefox | Checkout, Concierge streaming, Realtime chat, and CSS variables work consistently across all 3 engines |
| TC-UX-010 | P1 | B11 | MAN | Timed usability test with 5 testers completing checkout from Home using Stripe test card | ≤ 3 checkout steps, completion time < 90 seconds, zero confusion on total cost |

---

## 11. Performance, Load, Scale, Reliability & Security Regression (`TC-NFR`)

| ID | Pri | Req | Layer | Test Case & Exact Steps | Expected Result (Pass Criteria) |
|---|---|---|---|---|---|
| TC-NFR-001 | P0 | NFR-PERF-01 | PERF | Run Lighthouse CI (mobile, simulated 4G, median of 5 runs) on Home, Category, PDP, Cart | Performance ≥ 90, **LCP < 2.0 s**, **CLS < 0.05**, TBT minimal |
| TC-NFR-002 | P1 | NFR-PERF-02 | PERF | Measure real interaction responsiveness (filters, variant switch, CartDrawer, Concierge) | **INP < 150 ms** |
| TC-NFR-003 | P1 | B10 | PERF | Run `@next/bundle-analyzer` on production build | Storefront first-load JS < 150 KB gzip; heavy client widgets (Concierge, Recharts, Chat) dynamically lazy-loaded |
| TC-NFR-004 | P0 | NFR-PERF-03 | PERF | Execute k6 load test (`benchmarks/k6/catalog.js`) at 25 → 50 → 100 concurrent virtual users against Haat preview | Catalog API p95 < 300 ms, error rate < 1%, zero Postgres connection pool exhaustion |
| TC-NFR-005 | P1 | NFR-SCALE-03 | PERF | Run `pnpm seed:scale` (10,000 products, 1,000 users) + `EXPLAIN ANALYZE` on hot queries + k6 load test | Zero sequential scans on hot filter/search paths; latency & LCP regress < 20% vs 300-product seed |
| TC-NFR-006 | P0 | NFR-REL-01 | E2E | Inject simulated server failure in PDP recommendation widget & Concierge endpoint | Segment `error.tsx` isolates failure cleanly with branded Retry button; rest of page remains usable; error captured in Sentry with zero PII |
| TC-NFR-007 | P0 | NFR-REL-04 | I | Call `GET /api/health` under normal DB connection & simulated DB outage | Returns HTTP `200 { ok: true }` normally, HTTP `503` when DB unreachable; responds < 200 ms for 5-day Supabase keep-alive ping |
| TC-NFR-008 | P0 | NFR-REL-02 | MAN/I | Execute weekly `pg_dump` backup workflow and perform full restore drill into a fresh scratch Postgres database | Restored DB passes schema, RLS, row-count, and app smoke checks; procedure documented in `docs/runbooks/restore.md` |
| TC-NFR-009 | P0 | SEC-01..04 | SEC | Run `.githooks/pre-commit`, Gitleaks, `pnpm audit --audit-level=high`, CodeQL, and `node scripts/security/check-headers.mjs <DEPLOY_URL>` | 0 leaked secrets, 0 high/critical CVEs, 0 high CodeQL alerts, 8/8 HTTP security header checks PASS |
| TC-NFR-010 | P0 | SEC-05,09,11 | SEC | Execute full `security/rls-matrix.md` suite, Supabase Security Advisor, and OWASP ZAP Baseline against Haat deployment | 100% RLS negative tests blocked, 0 critical Supabase Advisor findings, 0 ZAP High alerts |
| TC-NFR-011 | P1 | Free Tier | I/MAN | Verify deployment stays strictly within \$0 free-tier budgets (`docs/19-free-tier-deployment.md`) | DB < 250 MB (< 50% of 500 MB), Storage < 300 MB (< 30% of 1 GB), Vercel Hobby cron valid (daily), `EMAIL_DRY_RUN=true` honored in CI |

---

## 12. Commercial API Platform, Metering & Outbound Webhooks (`TC-API`)

| ID | Pri | Req | Layer | Test Case & Exact Steps | Expected Result (Pass Criteria) |
|---|---|---|---|---|---|
| TC-API-001 | P0 | XF-22 | I/SEC | Create scoped API key (`catalog:read`, `bd:geo`) in `/developers/dashboard`; inspect DB `api_keys` row and refresh page | Raw `hk_test_*` key shown ONCE; DB stores only `key_prefix` + SHA-256 `key_hash`; refreshing page never re-reveals plaintext key |
| TC-API-002 | P0 | XF-22 | I/SEC | Call `POST /api/v1/ai/concierge` and `POST /api/agent/v1/checkout-sessions` with a `catalog:read`-only key | Returns HTTP `403` RFC 9457 `application/problem+json` naming missing scope; zero AI or checkout side effects |
| TC-API-003 | P0 | XF-22 | I | Rotate active key (24h grace window) → call API with old & new keys → click Revoke on old key → call API with old key | Both keys work during grace; revoked key immediately returns HTTP `401` |
| TC-API-004 | P0 | XF-24 | I | Exceed Sandbox plan RPM (`10 req/min`) and simulate crossing monthly quota (`1,000 units`) | Returns HTTP `429` with standard `RateLimit-Limit`, `RateLimit-Remaining: 0`, `RateLimit-Reset`, and `Retry-After` headers; AI endpoints bill `10` weighted units |
| TC-API-005 | P1 | XF-24 | E2E/I | Developer upgrades Sandbox (`৳0`) → Starter (`৳1,499/mo`) via SSLCommerz sandbox / Stripe test / Docker billing simulator | Subscription transitions to `active`, monthly quota raises to `50,000`, `hk_live_*` creation unlocks, BDT invoice generated |
| TC-API-006 | P0 | XF-25 | I/SEC | Register outbound webhook with `http://localhost:3000/hook`, `https://127.0.0.1/x`, `https://169.254.169.254/latest/meta-data/`, and `https://10.0.0.5/hook` | All rejected immediately by anti-SSRF URL & DNS private-IP guard (HTTP `400`) — zero outbound HTTP request made |
| TC-API-007 | P0 | XF-25 | I | Register valid HTTPS test webhook → trigger "Send Test Event" & real `order.paid` → verify signature header & retry on 500 | Receiver verifies `X-Haat-Signature` (`HMAC-SHA256(secret, t + "." + body)`); 500 failure logs delivery and schedules backoff retry (max 3) |
| TC-API-008 | P1 | XF-23 | E2E | Open `/developers` & `/developers/dashboard` on desktop & 360px mobile; verify Scalar OpenAPI 3.1 load + `/admin` API revenue tab | Interactive Scalar playground executes live `GET /api/v1/bd/geo` & `/api/v1/bd/shipping-quote`; usage chart increments in real time |

---

## 13. Test Execution Cadence (How `07-tester-qa` & CI Run This Suite)

| Trigger | Suites Executed | Gate |
|---|---|---|
| **Every Commit (local)** | `.githooks/pre-commit` secret/env check + targeted Vitest | Blocks commit on secret leak |
| **Every PR (CI + Clean-Session Tester)** | Static (`lint`, `typecheck`, `build`), Unit + RLS Integration (`TC-AUTH/CAT/CART/PAY/ORD/SEL` + `SEC-05/07`), E2E critical journeys 1–8, `@axe-core`, Lighthouse CI budgets, Gitleaks, `pnpm audit`, CodeQL | **All must be green** + `0 P0/P1` from `08-bug-finder-security` before merging to `main` |
| **Nightly (CI)** | Full `evals/search`, `evals/concierge` (incl. `RT-01`–`RT-20`), `evals/visual`, k6 preview load test | Flags regressions in `STATUS.md` |
| **Pre-Release / Pre-Demo (Phase 6)** | 100% of sections 1–11 above, OWASP ZAP Baseline (`SEC-09`), `check-headers.mjs` (`SEC-04`), cross-browser Safari/Firefox/Chrome pass, 5-tester timed usability check (`TC-UX-010`), DB restore drill (`TC-NFR-008`), 5-minute live judge demo dry run | Final sign-off for submission |
