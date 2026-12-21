# OpenCode Prompts (Human + Delegated)

> **Auto-generated** by [`app/scripts/categorize_prompts.py`](../../../app/scripts/categorize_prompts.py) from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md) (human prompts) and [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md) (delegated prompts). Do not edit by hand — re-run the script (or log a prompt via `app/scripts/log-human-prompt.py` / `app/scripts/log-delegated-prompt.py`, which refresh automatically).
>
> All prompts for the OpenCode harness — human main-harness prompts (`P-NNN`) and delegated worker prompts (`SA-NNN`, `opencode/deepseek-v4.1-flash-free`, Tier-0A).

- **Category:** OpenCode
- **Harness tag:** `OpenCode`
- **Entries in this file:** 44
- **Human prompts (`P-NNN`):** 17
- **Delegated prompts (`SA-NNN`):** 27
- **Entry IDs:** P-109 – P-135 (human) · SA-128 – SA-284 (delegated)
- **Share of all prompts:** 44 / 450
- **Generated:** 2026-12-21 10:51 (+06:00)
- **Index:** [`README.md`](./README.md) · **Source logs:** [`../PROMPTS_LOG.md`](../PROMPTS_LOG.md) · [`../SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md)

## Summary

**Total entries: 44** — 17 human (`P-NNN`) + 27 delegated (`SA-NNN`)

### Counts by source

| Source | Entries |
|---|---:|
| Human prompts (`P-NNN`, `PROMPTS_LOG.md`) | 17 |
| Delegated prompts (`SA-NNN`, `SUBAGENT_PROMPTS_LOG.md`) | 27 |

### Counts by model

| Model | Entries |
|---|---:|
| `bifrost/tokenrouter/deepseek/deepseek-v4.1-flash-1214-free` | 11 |
| `opencode/deepseek-v4.1-flash-free` | 10 |
| `mimo-v2.6-flash-free` | 6 |
| `opencode/mimo-v2.6-flash-free` | 5 |
| `tokenrouter/deepseek/deepseek-v4.1-flash-1214-free` | 4 |
| `DeepSeek V4.1 Flash 1214 Free (Bifrost)` | 2 |
| `deepseek-v4.1-flash-free` | 2 |
| `DeepSeek V4.1 Flash 1214 Free` | 1 |
| `deepseek-v4.1-flash-1214-free` | 1 |
| `deepseek/deepseek-v4.1-flash-1214-free` | 1 |
| `opencode/hy4-flash-free` | 1 |

### Counts by harness tag

| Harness tag | Entries |
|---|---:|
| `OpenCode` | 44 |

### Counts by harness

| Harness | Entries |
|---|---:|
| `OpenCode` | 17 |
| `OpenCode CLI (opencode v2.5.1)` | 16 |
| `OpenCode CLI (opencode v2.6.4)` | 11 |

### Counts by effort

| Effort | Entries |
|---|---:|
| `Default` | 43 |
| `High` | 1 |

### Counts by status

| Status | Entries |
|---|---:|
| `completed (exit 0)` | 22 |
| `logged (human prompt)` | 17 |
| `quota_exhausted (exit 42 -> failover to Cline CLI free)` | 4 |
| `completed (exit 1)` | 1 |

## Human Prompts (`P-NNN`) — 17

_Main-harness user prompts copied verbatim from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md). Each entry preserves its original `P-NNN` header and verbatim prompt/outcome._

---

**Harness tag:** `OpenCode` · **Source:** Human prompt (`P-109`)

### P-109 · 2026-12-19 08:01 (+06:00) · Harness: `OpenCode` · Model: `deepseek-v4.1-flash-free` · Effort: `Default` · Session `ses_d73f824d8ffe9Ymo3dFEGJYjIL`

**Prompt (verbatim):**

> Implement P2-03 (Typo-tolerant English + Bangla + Banglish search & typeahead /api/search/suggest) on branch feat/p2-search-suggest:
>
> 1. Create pure helper module app/src/lib/search-normalize.ts:
>    - Export normalizeSearchQuery(raw: string): { normalized: string; expandedTerms: string[] }
>    - Map common Banglish / transliteration & typo variants to canonical English/Bangla craft terms (e.g., shari/sari/sharee -> saree, jamdani/jamdanee -> jamdani, kansha/kasha/kansa -> kansa, nakshi/nokshi/naksha -> nakshi, kantha/katha -> kantha, teracota/terracota/mati -> terracotta, panjabi/punjabi -> panjabi, tangail/tangile -> tangail, rajshahi -> rajshahi, sylhet/sylheti -> sylhet, cha/tea -> tea, honey/modhu -> honey, pottery/mitti -> pottery, leather/chamra -> leather, brass/pitol -> brass, muslin/moslin -> muslin, jewelry/goyna -> jewelry).
>    - Export scoreProductSearchMatch(query: string, item: { titleEn: string; titleBn: string; categoryNameEn?: string; categoryNameBn?: string; district?: string; slug?: string }): number for fast ranking + trigram/bigram fuzzy fallback when exact substring misses.
>
> 2. Create API route app/src/app/api/search/suggest/route.ts:
>    - GET ?q=...&limit=8: rate-limited via consumeRateLimit, Zod-validated query (1..80 chars).
>    - Query active approved products (via public catalog query / db.asAnon or catalog module) + rank with scoreProductSearchMatch, returning { suggestions: Array<{ id, slug, titleEn, titleBn, pricePaisa, heroUrl, categorySlug, sellerName }>, normalizedQuery }.
>    - Strict TypeScript, zero any, no PII.
>
> 3. Wire typeahead + Banglish normalization into app/src/components/ShopCatalog.tsx (without breaking existing SSR/filters):
>    - Use scoreProductSearchMatch in client filtering so Banglish/typo queries like "shari", "nokshi", "teracota", "kansha" match products cleanly.
>    - Add an accessible typeahead dropdown on the ShopCatalog search input (keyboard Escape / click-outside closes, clicking suggestion navigates to /products/[slug], debounced fetch to /api/search/suggest?q=..., CSS tokens only, zero raw hex colors).
>
> 4. Add unit tests in app/src/lib/__tests__/search-normalize.test.ts covering Banglish synonyms, typos, Bangla queries, and ranking.
>
> 5. Run cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run and fix any issues.

**Outcome:** Implemented `app/src/lib/search-normalize.ts` (Banglish/Bangla/typo normalization + fuzzy ranking), `app/src/app/api/search/suggest/route.ts` (rate-limited Zod-validated typeahead), ShopCatalog combobox + token-only dropdown, and 10 unit tests; `pnpm lint`, `pnpm typecheck`, `pnpm check:no-hex`, `pnpm test:run` all pass (128 tests).

---

**Harness tag:** `OpenCode` · **Source:** Human prompt (`P-110`)

### P-110 · 2026-12-19 08:04 (+06:00) · Harness: `OpenCode` · Model: `mimo-v2.6-flash-free` · Effort: `High` · Session `ses_d73f548f4ffeP5xMmkNwrMCTwb`

**Prompt (verbatim):**

> Implement P2-03 (Typo-tolerant English + Bangla + Banglish search & typeahead /api/search/suggest) on branch feat/p2-search-suggest:
>
> 1. Create pure helper module app/src/lib/search-normalize.ts:
>    - Export normalizeSearchQuery(raw: string): { normalized: string; expandedTerms: string[] }
>    - Map common Banglish / transliteration & typo variants to canonical English/Bangla craft terms (e.g., shari/sari/sharee -> saree, jamdani/jamdanee -> jamdani, kansha/kasha/kansa -> kansa, nakshi/nokshi/naksha -> nakshi, kantha/katha -> kantha, teracota/terracota/mati -> terracotta, panjabi/punjabi -> panjabi, tangail/tangile -> tangail, rajshahi -> rajshahi, sylhet/sylheti -> sylhet, cha/tea -> tea, honey/modhu -> honey, pottery/mitti -> pottery, leather/chamra -> leather, brass/pitol -> brass, muslin/moslin -> muslin, jewelry/goyna -> jewelry).
>    - Export scoreProductSearchMatch(query: string, item: { titleEn: string; titleBn: string; categoryNameEn?: string; categoryNameBn?: string; district?: string; slug?: string }): number for fast ranking + trigram/bigram fuzzy fallback when exact substring misses.
>
> 2. Create API route app/src/app/api/search/suggest/route.ts:
>    - GET ?q=...&limit=8: rate-limited via consumeRateLimit, Zod-validated query (1..80 chars).
>    - Query active approved products (via public catalog queries in app/src/modules/catalog/queries.ts) + rank with scoreProductSearchMatch, returning { suggestions: Array<{ id, slug, titleEn, titleBn, pricePaisa, heroUrl, categorySlug, sellerName }>, normalizedQuery }.
>    - Strict TypeScript, zero any, no PII.
>
> 3. Wire typeahead + Banglish normalization into app/src/components/ShopCatalog.tsx (without breaking existing SSR/filters):
>    - Use scoreProductSearchMatch in client filtering so Banglish/typo queries like "shari", "nokshi", "teracota", "kansha" match products cleanly.
>    - Add an accessible typeahead dropdown on the ShopCatalog search input (keyboard Escape / click-outside closes, clicking suggestion navigates to /products/[slug], debounced fetch to /api/search/suggest?q=..., CSS tokens only, zero raw hex colors).
>
> 4. Add unit tests in app/src/lib/__tests__/search-normalize.test.ts covering Banglish synonyms, typos, Bangla queries, and ranking.
>
> 5. Run cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run and fix any issues.

**Outcome:** P2-03 DONE on `feat/p2-search-suggest` — P-109 (DeepSeek) built `search-normalize.ts`, `/api/search/suggest`, typeahead in `ShopCatalog.tsx` & 10 unit tests; P-110 (mimo) refactored the suggest route onto public `modules/catalog/queries.ts` per spec, then verified `pnpm lint` / `pnpm typecheck` / `pnpm check:no-hex` (0 hex) / `pnpm test:run` (128 passed) / `SKIP_ENV_VALIDATION=1 pnpm build` + live smoke (`shari`→saree, `nokshi`→nakshi, `teracota`→terracotta, `জামদানি শাড়ি`, `goyna`; 400 on empty/81-char/limit=0). Trackers updated (REMAINING/TODO/STATUS/HANDOFF); merge gates (Verifier/Tester/Bug-Finder) still pending.

---

**Harness tag:** `OpenCode` · **Source:** Human prompt (`P-111`)

### P-111 · 2026-12-19 08:29 (+06:00) · Harness: `OpenCode` · Model: `mimo-v2.6-flash-free` · Effort: `Default` · Session `ses_d73dea4ecffeCZqhldu3fXPPRt`

**Prompt (verbatim):**

> Fix the 2 P1 findings and key P2 polish from the Senior Audit on feat/p2-search-suggest:
>
> 1. [P1-1: Search Precision Pollution] in app/src/lib/search-normalize.ts:
>    - Raise fuzzy Dice similarity threshold from 0.45 to >= 0.68 and require BOTH query variant and candidate word token length >= 4 for fuzzy matching (never fuzzy-match 2-3 char tokens like "oil" vs "nil").
>    - For short substring matching (`field.text.includes(variant)`): do NOT use unanchored `.includes()` for tokens with length < 4! For length < 4 (like "tea", "cha", "চা"), require exact word-token match (split on non-letter/non-digit boundaries) so "cha" NEVER matches inside "Jhikargacha"!
>    - Tighten `canonicalizeToken` Levenshtein edit distance: require token length >= 5 for maxDistance=1 and length >= 8 for maxDistance=2, and exclude short aliases (alias.length < 5, e.g. "chai", "kath", "chal", "aam") from fuzzy Levenshtein matching (exact match only for < 5 chars).
>
> 2. [P1-2: Pre-normalize Query Once + Lightweight Suggest Query] in app/src/lib/search-normalize.ts and app/src/app/api/search/suggest/route.ts:
>    - Export `createSearchQueryMatcher(query: string)` (or `prepareSearchQuery(query: string)`) that runs `normalizeSearchQuery(query)` ONCE and returns a fast `(item) => number` matcher function. Use it in both `ShopCatalog.tsx` (`useMemo` over query) and `/api/search/suggest/route.ts`!
>    - Add a lightweight public catalog search function in `app/src/modules/catalog/queries.ts` (e.g. `getPublicSearchIndex()`) using `asAnon` selecting ONLY `{ id, slug, titleEn, titleBn, basePricePaisa, categorySlug, categoryNameEn, categoryNameBn, craftOriginEn, craftOriginBn, makerEn, heroUrl }` (without joining all variants, inventory, descriptions, or all product_images), and use it in `/api/search/suggest/route.ts`!
>    - On `/api/search/suggest/route.ts` 200 OK responses, set `Cache-Control: public, s-maxage=30, stale-while-revalidate=60` (keeping `no-store` on 400/429/500). Add a top-level try/catch returning 500 JSON on unexpected errors.
>
> 3. [P2 Polish] in app/src/components/ShopCatalog.tsx:
>    - Track `hasInteracted` / focus state so initial `?q=` mount does not auto-open the typeahead dropdown until the user focuses/types.
>    - Close suggestions on blur (with a short 120ms blur delay or `onBlur` checking `relatedTarget` inside container so clicking a suggestion still works).
>    - Set `aria-controls="shop-search-suggestions"` only when `suggestionsOpen` is true, guard `aria-activedescendant`, and add `maxLength={80}` on the search input.
>
> 4. [Tests] in app/src/lib/__tests__/search-normalize.test.ts:
>    - Add negative precision assertions against `ALL_DEMO_PRODUCTS` (from `demo-catalog-expanded.ts`): verify `"kansa"` returns < 25 items (not 84), `"tea"` / `"cha"` does NOT match Nakshi Kantha / Jhikargacha items, `"indigo"` does NOT match Mustard Oil, `"mango"` does NOT match Kansa Bala, `"chat"` does NOT match `"tea"`.
>
> 5. Run cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run and fix any issues.

**Outcome:** DONE — all 5 items landed and gates green. (1) `app/src/lib/search-normalize.ts`: `FUZZY_DICE_THRESHOLD` 0.45 → 0.68, `MIN_FUZZY_TOKEN_LENGTH = 4`, `MIN_SUBSTRING_TOKEN_LENGTH = 5`, `MIN_FUZZY_ALIAS_LENGTH = 5`, `MIN_EDIT_DISTANCE_TOKEN_LENGTH = 5`, `isKnownAliasClash()` guard, `canonicalizeToken` exact-only for < 5 chars. (2) `createSearchQueryMatcher()` / `prepareSearchQuery()` normalize once; wired into `ShopCatalog.tsx` (`useMemo`), `app/src/app/api/search/suggest/route.ts`, plus new `getPublicSearchIndex()` in `app/src/modules/catalog/queries.ts` and `Cache-Control: public, s-maxage=30, stale-while-revalidate=60` on 200 / `no-store` on 400/429/500 with top-level try→500. (3) `ShopCatalog.tsx` typeahead: `hasInteracted` gate, 120ms blur close, conditional `aria-controls`, guarded `aria-activedescendant`, `maxLength={80}`. (4) `app/src/lib/__tests__/search-normalize.test.ts`: 5 new precision tests vs `ALL_DEMO_PRODUCTS` (kansa < 25, tea/cha/চা zero inside Kantha/Jhikargacha, indigo↛mustard oil, mango↛kansa bala, chat↛tea). Baseline → now: kansa 83→19, tea 46→9, chat 46→0, indigo/mango cross-hits 0. Also tightened `matchesDemoProductQuery` short-token fallback in `demo-catalog.ts`. (5) `pnpm lint` / `pnpm typecheck` / `pnpm check:no-hex` / `pnpm test:run` all pass (15/15 search-normalize tests). Committed as `6dcb020` (hook auto-commit) + `748b664`.

---

**Harness tag:** `OpenCode` · **Source:** Human prompt (`P-114`)

### P-114 · 2026-12-19 08:51 (+06:00) · Harness: `OpenCode` · Model: `mimo-v2.6-flash-free` · Effort: `Default` · Session `ses_d73c9b44effekl7Qh5SIXO0IRE`

**Prompt (verbatim):**

> app/src/lib/search-normalize.ts is ALREADY fixed with createSearchQueryMatcher and tightened P1-1 thresholds. Do NOT modify search-normalize.ts unless a test fails. Complete only these 4 remaining edits:
>
> 1. app/src/modules/catalog/queries.ts: add lightweight `getPublicSearchIndex()` using `asAnon` returning only `{ id, slug, titleEn, titleBn, basePricePaisa, categorySlug, categoryNameEn, categoryNameBn, craftOriginEn, craftOriginBn, makerEn, heroUrl }` for active products of approved sellers (no variants, no inventory, no descriptions, no full images list). Fallback cleanly to demo catalog in isolated demo mode when DB fails or is skipped, matching existing queries.ts style.
>
> 2. app/src/app/api/search/suggest/route.ts: switch to `getPublicSearchIndex()` + `createSearchQueryMatcher(parsed.data.q)`. Set `Cache-Control: public, s-maxage=30, stale-while-revalidate=60` on 200 OK responses (keep `no-store` on 400/429/500). Wrap handler in top-level try/catch returning 500 JSON on unexpected errors.
>
> 3. app/src/components/ShopCatalog.tsx:
>    - Use `useMemo(() => createSearchQueryMatcher(searchQuery), [searchQuery])` for client filtering instead of calling `scoreProductSearchMatch` per item.
>    - Track focus/interaction state so initial `?q=` mount does not auto-open the typeahead dropdown until the user focuses/types.
>    - Close suggestions on blur (check `relatedTarget` inside wrapper so clicking a suggestion still works).
>    - Set `aria-controls="shop-search-suggestions"` only when open, guard `aria-activedescendant`, and add `maxLength={80}` on the search input.
>
> 4. app/src/lib/__tests__/search-normalize.test.ts: add negative precision tests against `ALL_DEMO_PRODUCTS` (from `demo-catalog-expanded.ts`): `"kansa"` returns < 25 items, `"tea"`/`"cha"` does NOT match Nakshi Kantha / Jhikargacha, `"indigo"` does NOT match Mustard Oil, `"mango"` does NOT match Kansa Bala, `"chat"` does NOT match `"tea"`.
>
> 5. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`. Do NOT create tmp diagnostic files.

**Outcome:** Finished the 4 remaining P1-2 search edits — `getPublicSearchIndex()` in `app/src/modules/catalog/queries.ts`, cached `createSearchQueryMatcher` suggest route, `useMemo` matcher + typeahead focus/blur/ARIA guards in `app/src/components/ShopCatalog.tsx`, and negative precision tests in `app/src/lib/__tests__/search-normalize.test.ts` (items 1, 2, 4 were already in the tree). `pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run` all pass (133 tests, 15 in search-normalize). `search-normalize.ts` untouched. Committed `6dcb020` on `feat/p2-search-suggest`.

---

**Harness tag:** `OpenCode` · **Source:** Human prompt (`P-117`)

### P-117 · 2026-12-19 09:06 (+06:00) · Harness: `OpenCode` · Model: `mimo-v2.6-flash-free` · Effort: `Default` · Session `ses_d73bc35e0ffeEWGvlfkfu8TShv`

**Prompt (verbatim):**

> Apply these 3 exact surgical fixes on branch feat/p2-search-suggest (do NOT touch unrelated files or create tmp files):
>
> 1. [P1-1: Token deduplication & cap] in app/src/lib/search-normalize.ts:
>    - Inside `prepareSearchQuery(raw: string)`: keep `phrase` from the original token order, but deduplicate and cap the scoring tokens: `const uniqueTokens = Array.from(new Set(tokens)).slice(0, 8);` and use `uniqueTokens` for both `tokens` and `variants` (preventing repeated-word CPU amplification like `"jamdani ".repeat(10)`).
>
> 2. [P1-2: Rethrow DB errors + first hero position] in app/src/modules/catalog/queries.ts (inside `getPublicSearchIndex()`):
>    - In `heroUrlByProductId`: populate with `if (!heroUrlByProductId.has(row.productId)) heroUrlByProductId.set(row.productId, row.url);` so the lowest `position` hero image wins instead of the last.
>    - Only return `staticPublicSearchIndex()` when `process.env.SKIP_ENV_VALIDATION === "1"` (do NOT silently serve demo products on an empty live DB outside `SKIP_ENV_VALIDATION === "1"`).
>    - In the `catch (err)` block: rethrow `err` when `process.env.SKIP_ENV_VALIDATION !== "1"` so `/api/search/suggest` returns HTTP 500 `Cache-Control: no-store` instead of caching empty 200 OK results for 90s!
>
> 3. [Regression test] in app/src/lib/__tests__/search-normalize.test.ts:
>    - Add a quick test verifying `"jamdani ".repeat(10)` completes fast and produces the same match score/result as `"jamdani"`.
>
> 4. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run` and report results.

**Outcome:** Applied all 3 surgical fixes on `feat/p2-search-suggest` in [`app/src/lib/search-normalize.ts`](../../app/src/lib/search-normalize.ts) (P1-1: `uniqueTokens = Array.from(new Set(tokens)).slice(0, 8)` for `tokens`/`variants`, `phrase` keeps original order), [`app/src/modules/catalog/queries.ts`](../../app/src/modules/catalog/queries.ts) (P1-2: first-position hero wins, static index only under `SKIP_ENV_VALIDATION === "1"`, DB errors rethrow → route 500 `no-store`), and [`app/src/lib/__tests__/search-normalize.test.ts`](../../app/src/lib/__tests__/search-normalize.test.ts) (regression test: `"jamdani ".repeat(10)` ≤500ms and <1.3x single-query time — verified failing pre-fix at 1.61x via `git stash`, passing post-fix). Gates: `pnpm lint` ✅, `pnpm typecheck` ✅, `pnpm check:no-hex` ✅, `pnpm test:run` ✅ (134 passed, 8 skipped).

---

**Harness tag:** `OpenCode` · **Source:** Human prompt (`P-120`)

### P-120 · 2026-12-19 09:25 (+06:00) · Harness: `OpenCode` · Model: `mimo-v2.6-flash-free` · Effort: `Default` · Session `ses_d73aa7deeffeVIWlMDviYZKg0w`

**Prompt (verbatim):**

> Implement P2-05 / P3-11 (DB-backed cart sync API /api/cart/sync + per-seller ৳2,500 free-shipping progress bar in BagDrawer) on branch feat/p2-cart-sync:
>
> 1. Create pure helper + Zod schema in app/src/lib/cart-sync-schema.ts:
>    - Export `cartSyncItemSchema` (`{ variantId: z.string().uuid(), quantity: z.number().int().min(1).max(50) }`).
>    - Export `cartSyncRequestSchema` (`{ items: z.array(cartSyncItemSchema).max(50) }.strict()`).
>    - Export `FREE_SHIPPING_THRESHOLD_PAISA = 250000` (৳2,500).
>    - Export `computeSellerFreeShippingProgress(subtotalPaisa: number)` returning `{ remainingPaisa, percent, qualified }`.
>
> 2. Create API route app/src/app/api/cart/sync/route.ts:
>    - `GET`: auth() required (401 if unauthenticated), rate-limited via `consumeRateLimit`, reads caller cart via `asUser(userId, role)` (`carts` + `cartItems` joined with `productVariants`, `products`, `inventory`, `sellers`), returns `{ items: Array<{ variantId, productId, slug, titleEn, titleBn, variantLabelEn, variantLabelBn, sellerId, sellerNameEn, sellerNameBn, unitPricePaisa, quantity, available }> }` (never leaking private columns).
>    - `POST`: `assertSameOriginJson`, auth() required (401 if unauthenticated), rate-limited via `consumeRateLimit`, Zod-validates `cartSyncRequestSchema`. Inside `asUser(userId, role)` tx: get-or-create user cart, merge/upsert incoming items clamped to available stock (`Math.max(0, onHand - reserved)` — skip 0-stock items), return the merged cart items in the exact same shape as `GET` plus `{ clampedCount }`.
>    - Use `Cache-Control: no-store`, strict TypeScript, zero `any`.
>
> 3. Wire into `app/src/components/BagContext.tsx` and `app/src/components/BagDrawer.tsx`:
>    - Inspect `BagContext.tsx` and `BagDrawer.tsx` first; keep guest localStorage cart working seamlessly!
>    - In `BagDrawer.tsx`, show a clean token-styled per-seller **৳2,500 free-shipping progress bar** (using `computeSellerFreeShippingProgress` and `formatPaisaToBdt`, CSS tokens only, zero raw hex colors, bilingual EN/BN text via `messages/{en,bn}.json` or matching existing BagDrawer localization).
>    - Optionally provide a `syncWithServer()` helper on `BagContext` that calls `POST /api/cart/sync` safely (ignoring 401 when guest).
>
> 4. Add unit tests in `app/src/lib/__tests__/cart-sync-schema.test.ts` covering `cartSyncRequestSchema` bounds/strict mode and `computeSellerFreeShippingProgress` (0, partial, exact ৳2,500, over ৳2,500).
>
> 5. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run` and fix any issues. Commit with `[push]` on `feat/p2-cart-sync`. Do NOT create tmp files in the repo.

**Outcome:** Built `P2-05`/`P3-11` on `feat/p2-cart-sync`: pure `app/src/lib/cart-sync-schema.ts` (strict Zod schemas + `FREE_SHIPPING_THRESHOLD_PAISA` + `computeSellerFreeShippingProgress`), RLS-scoped `GET`/`POST /api/cart/sync` (auth, same-origin, rate-limited, stock-clamped merge, `Cache-Control: no-store`), `BagContext.syncWithServer()` + optional `variantId` plumbing, token-only bilingual per-seller ৳2,500 free-shipping progress bar in `BagDrawer` (4 new `bag.freeShipping*` message keys). 15 new tests; `lint`/`typecheck`/`check:no-hex`/`test:run` (149 passed) all green. Trackers updated; committed with `[push]` — clean-session merge gates still pending.

---

**Harness tag:** `OpenCode` · **Source:** Human prompt (`P-121`)

### P-121 · 2026-12-19 09:46 (+06:00) · Harness: `OpenCode` · Model: `mimo-v2.6-flash-free` · Effort: `Default` · Session `ses_d7397dbf9ffewpaAYSYKbfWAw3`

**Prompt (verbatim):**

> Fix BOTH P1 findings and the key P2 findings from the Senior Audit on branch feat/p2-cart-sync (do NOT create tmp files):
>
> 1. [P1-1: Unique user cart partial index + atomic get-or-create]
>    - Create idempotent migration `app/src/db/migrations/0010_unique_user_cart.sql` (recorded in `_haat_migrations`):
>      - Deduplicate any existing duplicate `carts` rows sharing the same non-null `user_id` (keep oldest/first, reassign/merge `cart_items` if needed, delete extras).
>      - Add `CREATE UNIQUE INDEX IF NOT EXISTS uq_carts_user_id ON public.carts (user_id) WHERE user_id IS NOT NULL;`
>    - Mirror the partial unique index in `app/src/db/schema.ts` on `carts` table definition.
>    - In `app/src/app/api/cart/sync/route.ts`:
>      - Replace SELECT-then-INSERT with atomic `INSERT ... ON CONFLICT DO NOTHING` (or catch/re-select) and add deterministic `.orderBy(asc(carts.updatedAt))` on cart lookup.
>
> 2. [P1-2 + P2-3: Delete stale OOS/hidden cart_items + active/approved filter]
>    - In `app/src/app/api/cart/sync/route.ts`:
>      - Add `eq(products.status, "active")` and `eq(sellers.status, "approved")` to both `readCartRows` and the `POST` variant lookup query so privileged roles cannot persist draft/suspended items.
>      - When `!row` OR `available <= 0` in `POST`, delete any pre-existing `cart_items` row for `(cartId, variantId)` before incrementing `clampedCount` and continuing!
>      - In `catch`, check `err.cause?.code` as well as `err.code`.
>    - In `app/src/components/BagContext.tsx`:
>      - Drop items when `!serverItem || !serverItem.available`.
>      - Guard against stale-response clobbering: only apply `serverItem.quantity` cap when `item.qty === sentQty` (track sent quantities in a Map captured before `fetch`).
>
> 3. [P2-5: Progress bar rounding cap]
>    - In `app/src/lib/cart-sync-schema.ts`: in `computeSellerFreeShippingProgress()`, use `Math.floor((safeSubtotal / FREE_SHIPPING_THRESHOLD_PAISA) * 100)` (or cap at `99` whenever `!qualified`) so `248_750` paisa never shows `100%` while `remainingPaisa > 0`.
>    - Add a unit test in `app/src/lib/__tests__/cart-sync-schema.test.ts` for `248_750` and `249_999` asserting `percent <= 99` and `qualified === false`.
>
> 4. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`, commit with `[push]` on `feat/p2-cart-sync`.

**Outcome:** pending

---

**Harness tag:** `OpenCode` · **Source:** Human prompt (`P-123`)

### P-123 · 2026-12-19 11:25 (+06:00) · Harness: `OpenCode` · Model: `deepseek/deepseek-v4.1-flash-1214-free` · Effort: `Default` · Session `ses_d733d6ad1ffe08R31SUckEu1Fi`

**Prompt (verbatim):**

> Implement P3-06 (Coupons EID15/BOISHAKH10 + Seller Earnings & COD Settlement Summary Dashboard) on branch feat/p3-coupons-earnings (do NOT create tmp files):
>
> 1. Pure helper + Zod schema in `app/src/lib/coupon-schema.ts`:
>    - Export `validateCouponRequestSchema` (`{ code: z.string().trim().toUpperCase().min(3).max(32), subtotalPaisa: z.number().int().min(0).max(500_000_000) }.strict()`).
>    - Export `computeCouponDiscountPaisa(coupon, subtotalPaisa)` computing exact integer `discountPaisa` (supporting `"percent"` and `"fixed"`), clamping to `subtotalPaisa` and enforcing `minSubtotalPaisa` and `maxDiscountPaisa`.
>    - Export `DEMO_COUPONS` fallback matching `EID15` (15% off, min ৳1,500, cap ৳1,000) and `BOISHAKH10` (10% off, min ৳1,000, cap ৳500).
>
> 2. Idempotent SQL migration `app/src/db/migrations/0011_coupons_seed_and_earnings.sql` (recorded in `public._haat_migrations`):
>    - Inspect `public.coupons` in `app/src/db/migrations/0000_init.sql` and `app/src/db/schema.ts` first so columns match exactly!
>    - Seed `EID15` and `BOISHAKH10` idempotently (`ON CONFLICT DO NOTHING`) if not already present.
>
> 3. API route `app/src/app/api/coupons/validate/route.ts`:
>    - `POST`: `assertSameOriginJson`, rate-limited via `consumeRateLimit` (`coupons:validate:ip:...`, 30/60s), Zod-validates `validateCouponRequestSchema`.
>    - Queries `public.coupons` via `asAnon()` (or falls back to `DEMO_COUPONS` only when `SKIP_ENV_VALIDATION === "1"`). Checks active window (`startsAt`/`expiresAt`), `usageLimit`, and `minSubtotalPaisa`. Returns `{ valid, code, discountPaisa, finalSubtotalPaisa, descriptionEn, descriptionBn }` or `{ valid: false, reason }` with `Cache-Control: no-store`. Zero `any`, zero PII.
>
> 4. Wire Seller Earnings & COD Settlement Summary in `app/src/modules/rbac/queries.ts` and `app/src/components/panels/SellerPanel.tsx`:
>    - Add `getSellerEarningsSummary(userId, role)` returning `{ grossSalesPaisa, deliveredPaisa, pendingCodPaisa, platformFeePaisa, netEarningsPaisa, shipmentCount }` computed from `shipments` inside `asUser()` (read-only, RLS-scoped).
>    - Display a compact token-styled Earnings & COD Settlement Summary card row in `SellerPanel.tsx` (CSS tokens only, zero raw hex colors, matching `en.json` / `bn.json` keys).
>
> 5. Add unit tests in `app/src/lib/__tests__/coupon-schema.test.ts` covering `EID15`, `BOISHAKH10`, min subtotal, max discount cap, invalid code bounds, and `computeCouponDiscountPaisa` clamping.
>
> 6. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run` and fix any issues. Commit with `[push]` on `feat/p3-coupons-earnings`.

**Outcome:** Implemented P3-06 on `feat/p3-coupons-earnings`: `coupon-schema.ts` (Zod request schema, exact integer `computeCouponDiscountPaisa`, `DEMO_COUPONS`), idempotent `0011_coupons_seed_and_earnings.sql` (coupons table + EID15/BOISHAKH10 seeds + RLS/grants + secure `haat_seller_earnings_rows()`), `POST /api/coupons/validate` (same-origin, 30/60s IP rate limit, Zod, no-store, asAnon lookup with SKIP_ENV_VALIDATION demo fallback), `getSellerEarningsSummary` + token-styled cards in `SellerPanel.tsx` with en/bn keys, and 11 unit tests in `coupon-schema.test.ts`. Passed lint, typecheck, check:no-hex, 160 unit tests, and 8 RLS integration tests; `public.coupons` did not exist in 0000_init/schema so 0011 creates it matching schema.ts.

---

**Harness tag:** `OpenCode` · **Source:** Human prompt (`P-124`)

### P-124 · 2026-12-19 11:42 (+06:00) · Harness: `OpenCode` · Model: `deepseek-v4.1-flash-free` · Effort: `Default` · Session `ses_d732dac14ffe2ojskEjSjSNXJ0`

**Prompt (verbatim):**

> Fix ALL 3 P1 findings (plus quick SQL hardening) in `app/src/db/migrations/0011_coupons_seed_and_earnings.sql` on branch feat/p3-coupons-earnings (do NOT create tmp files):
>
> 1. [P1-1: Cross-tenant revenue leak & double-counting in `haat_seller_earnings_rows()`]
>    - In the `ELSE o.subtotal_paisa` fallback branch (when `itemsJson` is absent/non-array): ONLY fall back to `o.subtotal_paisa` when `(SELECT count(*) FROM public.shipments s2 WHERE s2.order_id = o.id) = 1`; otherwise return `0`!
>
> 2. [P1-2: Blanket `haat_app` read policy on `public.coupons`]
>    - Restrict `coupons_read_app` (`FOR SELECT TO haat_app`) so only `admin`/`manager` can see inactive/future/expired/exhausted coupons; all other `haat_app` principals only see active-window rows (`(starts_at IS NULL OR starts_at <= now()) AND (expires_at IS NULL OR expires_at >= now()) AND (usage_limit IS NULL OR used_count < usage_limit)`), matching `coupons_read_active_anon`.
>
> 3. [P1-3: Suspended-seller / RBAC gap in `vendor_staff` branch of `haat_seller_earnings_rows()`]
>    - Remove `vendor_staff` from `haat_seller_earnings_rows()` (since `ROLE_PERMISSIONS.vendor_staff` omits `seller:orders:read` and `PANEL_ACCESS.seller` excludes `vendor_staff`). Only allow `admin`, `manager`, `support`, and approved `seller` owners (`s.owner_id = public.haat_uid() AND s.status = 'approved'`).
>
> 4. [Quick SQL P2 hardening in the same file]
>    - Use `bigint` arithmetic when summing `itemsJson` (`::bigint * ::bigint` / `SUM(...)::bigint`) to prevent `int4` overflow.
>    - Add `SET search_path = public, pg_temp` on `haat_seller_earnings_rows()`.
>    - Add `REVOKE ALL ON public.coupons FROM PUBLIC;` before `GRANT SELECT`.
>    - Exclude `o.status IN ('cancelled', 'refunded')` from earnings rows (or return `0` for `sales_paisa`).
>
> 5. Re-apply `0011_coupons_seed_and_earnings.sql` twice against local Postgres (`docker exec -i ecommerceproject-postgres-1 psql -v ON_ERROR_STOP=1 -U haat -d haat < app/src/db/migrations/0011_coupons_seed_and_earnings.sql`), run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run && RUN_RLS_TESTS=1 DATABASE_URL=postgresql://haat:haat_local_dev@127.0.0.1:5433/haat pnpm test:rls`, and commit with `[push]` on `feat/p3-coupons-earnings`.

**Outcome:** Fixed P1-1 (subtotal fallback only for single-shipment orders), P1-2 (role-gated active-window `coupons_read_app`), P1-3 (removed `vendor_staff`), and P2 hardening (bigint sums, `search_path`, `REVOKE ALL ... FROM PUBLIC`, exclude cancelled/refunded). Re-applied 0011 twice; lint/typecheck/no-hex/unit/Rls tests all pass; committed on `feat/p3-coupons-earnings`.

---

**Harness tag:** `OpenCode` · **Source:** Human prompt (`P-127`)

### P-127 · 2026-12-19 11:49 (+06:00) · Harness: `OpenCode` · Model: `tokenrouter/deepseek/deepseek-v4.1-flash-1214-free` · Effort: `Default` · Session `ses_d7326f9dfffe1NIgYze8pJa3NG`

**Prompt (verbatim):**

> Implement P3-13 (/admin vendor_staff assignment panel — assign/view/revoke vendor_staff users to approved sellers) on branch feat/p3-admin-staff (do NOT create tmp files):
>
> 1. Inspect `app/src/db/schema.ts` (`vendorStaffMembers`), `app/src/db/migrations/0006_rbac_multi_roles_and_staff.sql`, `app/src/app/api/admin/users/role/route.ts`, `app/src/modules/rbac/queries.ts`, and `app/src/components/panels/AdminPanel.tsx`.
>
> 2. Pure Zod schema in `app/src/lib/admin-staff-schema.ts`:
>    - Export `assignVendorStaffSchema` (`{ userId: z.string().uuid(), sellerId: z.string().uuid(), action: z.enum(["assign", "revoke"]) }.strict()`).
>    - Add unit tests in `app/src/lib/__tests__/admin-staff-schema.test.ts` covering valid assign/revoke, invalid UUIDs, invalid action, extra fields.
>
> 3. API route `app/src/app/api/admin/staff-assignments/route.ts`:
>    - `POST`: `assertSameOriginJson`, `auth()` required (`admin` or `manager` — verify live `profiles.role` inside `asUser()` tx), rate-limited via `consumeRateLimit`, Zod-validates `assignVendorStaffSchema`.
>    - For `"assign"`: verify target user has role `"vendor_staff"` (or reject 400/409) and target seller has `status === "approved"`; upsert `vendor_staff_members` with `status: "active"`.
>    - For `"revoke"`: update `vendor_staff_members` setting `status: "suspended"` (or delete, matching schema enum).
>    - Insert audit log row into `admin_audit_logs` inside the same transaction (respecting RLS policies in `0008_rls_security_hardening.sql`!).
>    - Return updated assignment with `Cache-Control: no-store`. Check `err.code ?? err.cause?.code`.
>
> 4. Query & UI:
>    - In `app/src/modules/rbac/queries.ts`, add `getAdminStaffAssignmentData(userId, role)` returning `{ staffUsers, approvedSellers, assignments }`.
>    - In `app/src/app/[locale]/admin/page.tsx` and `app/src/components/panels/AdminPanel.tsx`: add a clean token-styled **Vendor Staff Assignments** section (dropdown for `vendor_staff` user + approved seller + Assign button, table of current assignments with Revoke button, error/success banners, CSS tokens only, zero raw hex colors, matching `en.json` / `bn.json` keys).
>
> 5. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`, commit with `[push]` on `feat/p3-admin-staff`.

**Outcome:** Implemented P3-13 vendor_staff assignment panel: pure strict Zod schema + 6 unit tests, `POST /api/admin/staff-assignments` (same-origin, auth+live role check, rate limit, RLS `asUser()` tx, assign/revoke upsert/update, audit log, no-store), `getAdminStaffAssignmentData()` query, token-styled AdminPanel section with en/bn keys. All gates passed (lint, typecheck, no-hex, 166 tests passed / 8 skipped).

---

**Harness tag:** `OpenCode` · **Source:** Human prompt (`P-128`)

### P-128 · 2026-12-19 12:00 (+06:00) · Harness: `OpenCode` · Model: `DeepSeek V4.1 Flash 1214 Free (Bifrost) (tokenrouter/deepseek/deepseek-v4.1-flash-1214-free)` · Effort: `Default` · Session `ses_d731d4a6cffeS9JLqXcN0k5feG`

**Prompt (verbatim):**

> Apply this 1-line P1 security fix on branch feat/p3-admin-staff (do NOT touch unrelated files):
>
> 1. In `app/src/app/api/admin/staff-assignments/route.ts`:
>    - Restrict BOTH role checks (lines ~54 and ~108) from allowing `"manager"` to strictly `!== "admin"` (matching `POST /api/admin/users/role/route.ts`, `PANEL_ACCESS.admin`, and Postgres RLS `vendor_staff_members_owner_admin`).
>    - Update the 403 error message to `"Forbidden: admin role required"`.
>    - Also (optional tiny P2-1 polish): in `app/src/components/panels/AdminPanel.tsx`, call `router.refresh()` after a successful assign/revoke so the `audits` timeline refreshes cleanly (import `useRouter` from `next/navigation` if not already imported).
>
> 2. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`, commit with `[push]` on `feat/p3-admin-staff`.

**Outcome:** Restored admin-only checks in `POST /api/admin/staff-assignments` (session + live `profiles.role`) with `"Forbidden: admin role required"` 403s, added `router.refresh()` after successful assign/revoke in `AdminPanel.tsx`. Lint, typecheck, no-hex, and vitest (166 passed / 8 skipped) all pass; committed `[push]` on `feat/p3-admin-staff`.

---

**Harness tag:** `OpenCode` · **Source:** Human prompt (`P-130`)

### P-130 · 2026-12-19 12:10 (+06:00) · Harness: `OpenCode` · Model: `deepseek-v4.1-flash-1214-free` · Effort: `Default` · Session `ses_d7313b70cffe0D9WKrJj0J8F6y`

**Prompt (verbatim):**

> Implement P2-09 (Wishlist toggle/list + Verified-Buyer Reviews API & UI) on branch feat/p2-reviews-wishlist (do NOT create tmp files):
>
> 1. Inspect `app/src/db/schema.ts`, `app/src/db/migrations/0000_init.sql`, and `app/src/db/migrations/0001_rls.sql` for existing `reviews` and `wishlist_items` (or `wishlists`) tables and RLS policies. Reuse existing tables/policies if present!
>
> 2. Pure Zod schemas in `app/src/lib/reviews-wishlist-schema.ts`:
>    - Export `createReviewSchema` (`{ productId: z.string().uuid(), rating: z.number().int().min(1).max(5), title: z.string().trim().min(2).max(120), body: z.string().trim().min(5).max(1500) }.strict()`).
>    - Export `toggleWishlistSchema` (`{ productId: z.string().uuid() }.strict()`).
>    - Add unit tests in `app/src/lib/__tests__/reviews-wishlist-schema.test.ts` covering valid payloads, rating bounds (0/6/float), short title/body, invalid UUIDs, extra fields.
>
> 3. API routes:
>    - `app/src/app/api/wishlist/route.ts`:
>      - `GET`: `auth()` required (401), rate-limited via `consumeRateLimit`, reads caller wishlist inside `asUser()` joined with active approved products, returns `{ items }` with `Cache-Control: no-store`. Zero private columns.
>      - `POST`: `assertSameOriginJson`, `auth()` required (401), rate-limited, Zod-validates `toggleWishlistSchema`. Inside `asUser()` tx: verify product is active & from approved seller; toggle (delete if exists, insert if not), return `{ wishlisted: boolean, productId }` with `Cache-Control: no-store`.
>    - `app/src/app/api/reviews/route.ts`:
>      - `GET ?productId=<uuid>`: public read via `asAnon()`, Zod-validates UUID, returns `{ reviews, averageRating, totalCount }` (never exposing reviewer email/PII, only display name + verifiedPurchase flag). `Cache-Control: public, s-maxage=30, stale-while-revalidate=60` on 200.
>      - `POST`: `assertSameOriginJson`, `auth()` required (401), rate-limited, Zod-validates `createReviewSchema`. Inside `asUser()` tx: verify product exists & is active/approved, insert review (set `verifiedPurchase` based on delivered order match if available, default false safely without crashing), return `201 Created` with `Cache-Control: no-store`. Check `err.code ?? err.cause?.code` (handle duplicate `23505` -> 409).
>
> 4. UI wiring (token-only CSS, zero raw hex colors, matching `en.json`/`bn.json` keys):
>    - Add a clean Wishlist heart toggle button and Reviews section (list + star rating + authenticated submit form) in `app/src/components/ProductDetailView.tsx` (fetching/submitting cleanly, handling 401 gracefully by prompting sign-in).
>
> 5. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`, commit with `[push]` on `feat/p2-reviews-wishlist`.

**Outcome:** Built P2-09 on `feat/p2-reviews-wishlist`: pure Zod schemas + 11 unit tests, `0012_reviews.sql` (reviews table, forced RLS, verified-buyer/display-name helpers; reused existing `wishlist_items` policies), `/api/wishlist` + `/api/reviews` routes, and token-only wishlist heart + reviews UI with EN/BN keys. Gates: `lint` ✅ `typecheck` ✅ `check:no-hex` ✅ `test:run` 177 passed / 8 skipped ✅.

---

**Harness tag:** `OpenCode` · **Source:** Human prompt (`P-131`)

### P-131 · 2026-12-19 12:24 (+06:00) · Harness: `OpenCode` · Model: `DeepSeek V4.1 Flash 1214 Free (Bifrost)` · Effort: `Default` · Session `ses_d73070826ffeJaefEsy1GsuSOa`

**Prompt (verbatim):**

> Implement P3-04 (Seller Order Queue — view seller shipments, pick BD courier, enter tracking number, advance shipment status) on branch feat/p3-seller-orders (do NOT create tmp files):
>
> 1. Inspect `app/src/db/schema.ts` (`shipments`, `orders`), `app/src/db/migrations/0008_rls_security_hardening.sql` (`shipments_update_seller`), `app/src/modules/rbac/queries.ts` (`getSellerDashboard`), and `app/src/components/panels/SellerPanel.tsx`.
>
> 2. Pure Zod schema in `app/src/lib/seller-order-schema.ts`:
>    - Export `BD_COURIERS = ["pathao", "steadfast", "redx", "sundarban", "ecourier", "haat_express"] as const`.
>    - Export `updateShipmentStatusSchema` (`{ shipmentId: z.string().uuid(), status: z.enum(["pending", "packed", "shipped", "delivered", "cancelled"]), courier: z.enum(BD_COURIERS).optional(), trackingNumber: z.string().trim().min(3).max(64).optional() }.strict()`).
>    - Export `isAllowedShipmentTransition(from: string, to: string): boolean` enforcing valid state machine transitions (`pending -> packed|cancelled`, `packed -> shipped|cancelled`, `shipped -> delivered`, `delivered -> none`, `cancelled -> none`).
>    - Add unit tests in `app/src/lib/__tests__/seller-order-schema.test.ts` covering valid/invalid transitions, courier enum, tracking number bounds, and `.strict()`.
>
> 3. API route `app/src/app/api/seller/shipments/route.ts`:
>    - `POST`: `assertSameOriginJson`, `auth()` required (`seller` or `admin` — verify live `profiles.role` inside `asUser()` tx), rate-limited via `consumeRateLimit`, Zod-validates `updateShipmentStatusSchema`.
>    - Inside `asUser()` tx: select shipment locked with `.for("update")`; verify ownership (for `seller`, owning approved seller); verify `isAllowedShipmentTransition(current.status, parsed.status)` (return `409` if invalid); require `courier` & `trackingNumber` when advancing to `"shipped"` (return `400` if missing); update `shipments` row (status, courier, trackingNumber); return updated shipment with `Cache-Control: no-store`. Check `err.code ?? err.cause?.code`.
>
> 4. UI wiring in `app/src/components/panels/SellerPanel.tsx` (+ `en.json` / `bn.json` keys):
>    - Add a clean token-styled **Seller Order Queue** controls inside the existing shipments section so sellers/admins can select a BD courier, enter a tracking number, and click action buttons to advance valid states (`Pack`, `Ship`, `Mark Delivered`, `Cancel`), updating state immediately and calling `router.refresh()`. Show clear inline success/danger banners. Zero raw hex colors.
>
> 5. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`, commit with `[push]` on `feat/p3-seller-orders`.

**Outcome:** Implemented P3-04 on `feat/p3-seller-orders`: `seller-order-schema.ts` + 13 unit tests, `0013_seller_order_queue_packed.sql` (adds `packed` status), `POST /api/seller/shipments` with RLS ownership/transition checks + rate limiting, and Seller Order Queue UI wired into `SellerPanel.tsx` with EN/BN keys and `router.refresh()`. Gates: `lint` ✅ `typecheck` ✅ `check:no-hex` ✅ `test:run` 190 passed / 8 skipped ✅.

---

**Harness tag:** `OpenCode` · **Source:** Human prompt (`P-132`)

### P-132 · 2026-12-19 12:35 (+06:00) · Harness: `OpenCode` · Model: `tokenrouter/deepseek/deepseek-v4.1-flash-1214-free` · Effort: `Default` · Session `ses_d72fdb7b8ffek2Q5kurHRHj71J`

**Prompt (verbatim):**

> Implement P3-08 (Daily Maintenance Cron Route /api/cron/daily-maintenance authorized by CRON_SECRET) on branch feat/p3-daily-cron (do NOT create tmp files):
>
> 1. Inspect `app/src/db/schema.ts`, `app/src/db/raw.ts`, `app/src/lib/demo-guard.ts`, and `app/vercel.json` for existing cron config and env conventions.
>
> 2. Create pure helper `app/src/lib/cron-auth.ts`:
>    - Export `verifyCronBearer(authHeader: string | null, expectedSecret: string | undefined): boolean` using `node:crypto` `timingSafeEqual` on SHA-256 digests so it never leaks length or timing (returns `false` if secret missing/empty or `< 16` chars).
>    - Add unit tests in `app/src/lib/__tests__/cron-auth.test.ts` covering valid Bearer token, missing header, wrong token, malformed prefix, missing/short secret.
>
> 3. Create route `app/src/app/api/cron/daily-maintenance/route.ts`:
>    - `GET` (Vercel Cron default) and `POST`: verify `Authorization: Bearer <CRON_SECRET>` using `verifyCronBearer`; return `401 Unauthorized` with `Cache-Control: no-store` if invalid or missing.
>    - Using `rawDb`, perform safe, idempotent maintenance inside try/catch:
>      - Clean up expired `stock_reservations` (mark `released_at = now()` where `released_at IS NULL AND expires_at < now()`).
>      - Clean up expired `rate_limits` rows (inspect table name/columns in `0000_init.sql` / `rate-limit.ts` first!).
>    - Return JSON `{ ok: true, releasedReservations, deletedRateLimits, ranAt }` with `Cache-Control: no-store`. Zero secrets logged or returned.
>
> 4. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`, commit with `[push]` on `feat/p3-daily-cron`.

**Outcome:** Built P3-08 daily maintenance cron route with constant-time Bearer verification (`verifyCronBearer`), idempotent `stock_reservations` release + expired `rate_limit_buckets` cleanup, and 5 unit tests; lint/typecheck/check:no-hex/tests pass (one pre-existing timing-flake test passed on rerun).

---

**Harness tag:** `OpenCode` · **Source:** Human prompt (`P-133`)

### P-133 · 2026-12-19 12:39 (+06:00) · Harness: `OpenCode` · Model: `tokenrouter/deepseek/deepseek-v4.1-flash-1214-free` · Effort: `Default` · Session `ses_d72f8e259ffeXGWD1eYroK83MI`

**Prompt (verbatim):**

> Implement P4-06 (Agent-Ready Storefront: /.well-known/ucp, /llms.txt, /api/agent/v1/feed.json, /api/agent/v1/products) on branch feat/p4-agent-ready (do NOT create tmp files):
>
> 1. Inspect `app/src/modules/catalog/queries.ts` (`getPublicSearchIndex`), `app/src/lib/rate-limit.ts`, and `app/next.config.ts`.
>
> 2. Create `app/src/lib/agent-feed.ts` (pure helper):
>    - Export `buildUcpManifest(baseUrl: string)` returning the Universal Commerce Protocol discovery JSON (name, version, currency: "BDT", locale: ["en", "bn"], endpoints: feed, products, searchSuggest, capabilities: ["catalog_read", "search", "coupon_validate"]).
>    - Export `buildLlmsTxt(baseUrl: string, categories: Array<{ slug: string; nameEn: string; nameBn: string }>)` returning clean Markdown describing Haat, its craft categories, currency/delivery model, and machine-readable API links.
>    - Add unit tests in `app/src/lib/__tests__/agent-feed.test.ts` validating both helpers (zero raw hex, valid URLs, no secrets/PII).
>
> 3. Create Next.js route handlers (public read-only, zero PII, zero private columns):
>    - `app/src/app/.well-known/ucp/route.ts` (`GET`, returns `buildUcpManifest` JSON, `Cache-Control: public, s-maxage=300, stale-while-revalidate=600`).
>    - `app/src/app/llms.txt/route.ts` (`GET`, returns `text/plain; charset=utf-8` from `buildLlmsTxt`, `Cache-Control: public, s-maxage=300, stale-while-revalidate=600`).
>    - `app/src/app/api/agent/v1/feed.json/route.ts` (`GET`, rate-limited via `consumeRateLimit`, reads `getPublicSearchIndex()`, returns `{ version: "1.0", currency: "BDT", count, items }` with public fields only + `Cache-Control: public, s-maxage=60, stale-while-revalidate=120`).
>    - `app/src/app/api/agent/v1/products/route.ts` (`GET ?q=&category=&limit=`, rate-limited, Zod-validated query, uses `getPublicSearchIndex()` + `createSearchQueryMatcher`, returns `{ items, total, normalizedQuery }` with `Cache-Control: public, s-maxage=30, stale-while-revalidate=60`).
>
> 4. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`, commit with `[push]` on `feat/p4-agent-ready`.

**Outcome:** Implemented P4-06 Agent-Ready Storefront files: [agent-feed.ts](../../app/src/lib/agent-feed.ts), [agent-feed.test.ts](../../app/src/lib/__tests__/agent-feed.test.ts), `/.well-known/ucp`, `/llms.txt`, `/api/agent/v1/feed.json`, and `/api/agent/v1/products` route handlers. Passed `pnpm lint`, `pnpm typecheck`, `pnpm check:no-hex`, and `pnpm test:run` (206 passed, 8 skipped).

---

**Harness tag:** `OpenCode` · **Source:** Human prompt (`P-134`)

### P-134 · 2026-12-19 12:46 (+06:00) · Harness: `OpenCode` · Model: `tokenrouter/deepseek/deepseek-v4.1-flash-1214-free` · Effort: `Default` · Session `ses_d72f2a891ffeMCpv6yICeU7MxR`

**Prompt (verbatim):**

> Implement P4-11 (South Asian Smart Fit & Size Predictor "My Exact Fit" — deterministic <1ms TS model + Dhaka-summer fabric shrink tip + UI widget + tests) on branch feat/p4-smart-fit (do NOT create tmp files):
>
> 1. Create pure module `app/src/lib/smart-fit.ts`:
>    - Export `SMART_FIT_SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const`.
>    - Export `smartFitInputSchema` (`{ heightCm: z.number().min(130).max(220), weightKg: z.number().min(30).max(160), chestCm: z.number().min(65).max(150).optional(), fitPreference: z.enum(["slim", "regular", "relaxed"]).default("regular"), fabric: z.enum(["cotton", "muslin", "jamdani", "silk", "linen", "jute"]).default("cotton") }.strict()`).
>    - Export `predictSmartFit(input)` returning `{ recommendedSize, alternateSize, confidence, chestEstimateCm, shrinkTipEn, shrinkTipBn, reasonEn, reasonBn }` deterministically in <1ms (zero external API calls, zero `any`).
>    - Add unit tests in `app/src/lib/__tests__/smart-fit.test.ts` covering XS–XXL ranges, fit preference shift, chest override, fabric shrink tips EN/BN, and Zod bounds.
>
> 2. Create clean token-styled client component `app/src/components/SmartFitWidget.tsx`:
>    - Compact collapsible/expandable "My Exact Fit" card with height (cm), weight (kg), fit preference, and fabric selector.
>    - Computes result instantly client-side using `predictSmartFit()`, shows recommended size, confidence badge, alternate size, and Dhaka-summer fabric care/shrink tip in EN or BN (`locale` prop). Zero raw hex colors (CSS tokens only).
>    - Wire `<SmartFitWidget locale={locale} />` cleanly into `app/src/components/ProductDetailView.tsx` for apparel/fashion products (or all products with a clean toggle).
>
> 3. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`, commit with `[push]` on `feat/p4-smart-fit`.

**Outcome:** Implemented P4-11 South Asian Smart Fit: [smart-fit.ts](../../app/src/lib/smart-fit.ts) pure deterministic Zod-validated sizing engine with EN/BN reasons and Dhaka-summer fabric shrink tips, [smart-fit.test.ts](../../app/src/lib/__tests__/smart-fit.test.ts) (16 tests), token-styled collapsible [SmartFitWidget.tsx](../../app/src/components/SmartFitWidget.tsx) wired into `ProductDetailView.tsx` for `categoryKey === "fashion"`. Passed `pnpm lint`, `pnpm typecheck`, `pnpm check:no-hex`, and `pnpm test:run` (222 passed, 8 skipped).

---

**Harness tag:** `OpenCode` · **Source:** Human prompt (`P-135`)

### P-135 · 2026-12-19 12:54 (+06:00) · Harness: `OpenCode` · Model: `DeepSeek V4.1 Flash 1214 Free (Bifrost)` · Effort: `Default` · Session `ses_d72ec34e0ffeTKgTDAdGVtYtcd`

**Prompt (verbatim):**

> Implement P4-08 (AI Dor-Dam Bangladeshi Haat Bargain Negotiator — deterministic floor-clamped 3-round negotiation engine + API route + tests) on branch feat/p4-dor-dam (do NOT create tmp files):
>
> 1. Create pure module `app/src/lib/dor-dam.ts`:
>    - Export `bargainRequestSchema` (`{ productId: z.string().uuid(), offerPaisa: z.number().int().min(100).max(500_000_000), round: z.number().int().min(1).max(3).default(1), locale: z.enum(["en", "bn"]).default("en") }.strict()`).
>    - Export `evaluateDorDamOffer({ basePricePaisa, minNegotiablePricePaisa, offerPaisa, round, locale })` implementing a strict, deterministic 3-round Bangladeshi *Haat* bargaining engine:
>      - NEVER reveals `minNegotiablePricePaisa` in any field or message!
>      - Clamps every counter-offer and accepted price to `>= floorPaisa` (where `floorPaisa = Math.max(100, Math.min(basePricePaisa, minNegotiablePricePaisa))`).
>      - If `offerPaisa >= basePricePaisa`: accept at `basePricePaisa`.
>      - If `offerPaisa >= floorPaisa`: accept on round 3 or if within 5% of base; otherwise counter gently between offer and base.
>      - If `offerPaisa < floorPaisa`: polite Bangladeshi refusal/counter in EN or BN without ever exposing the floor price.
>      - Returns `{ status: "accepted" | "counter" | "declined", counterOfferPaisa: number | null, discountPaisa: number, message: string, finalRound: boolean }`.
>    - Add unit tests in `app/src/lib/__tests__/dor-dam.test.ts` verifying: floor never leaked, counter/accepted always >= floor, offer >= base accepted at base, round 3 finalization, EN/BN messages, Zod strictness.
>
> 2. Create API route `app/src/app/api/bargain/route.ts`:
>    - `POST`: `assertSameOriginJson`, rate-limited via `consumeRateLimit` (`bargain:ip:${ip}`, 20/60s), Zod-validates `bargainRequestSchema`.
>    - Fetches authoritative `basePricePaisa` and `minNegotiablePricePaisa` from Postgres via `rawDb` (ONLY for `status = "active"` products of `"approved"` sellers; fallback to `ALL_DEMO_PRODUCTS` with 90% default floor ONLY when `SKIP_ENV_VALIDATION === "1"`).
>    - Returns `{ status, counterOfferPaisa, discountPaisa, message, finalRound }` (NEVER returning `minNegotiablePricePaisa`!) with `Cache-Control: no-store`. Zero `any`, zero PII.
>
> 3. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`, commit with `[push]` on `feat/p4-dor-dam`.

**Outcome:** Implemented P4-08 AI Dor-Dam: pure floor-clamped deterministic 3-round bilingual engine in [dor-dam.ts](../../app/src/lib/dor-dam.ts), 15 unit tests in [dor-dam.test.ts](../../app/src/lib/__tests__/dor-dam.test.ts), and POST [route.ts](../../app/src/app/api/bargain/route.ts) with same-origin guard, `bargain:ip` 20/60s rate limit, rawDb active/approved pricing, SKIP_ENV_VALIDATION-only demo fallback, and `Cache-Control: no-store`. `pnpm lint`, `pnpm typecheck`, `pnpm check:no-hex`, and dor-dam tests pass; full `pnpm test:run` had one pre-existing timing flake in `search-normalize.test.ts` (236 passed, 1 failed, 8 skipped).

## Delegated Prompts (`SA-NNN`) — 27

_Delegated prompts copied verbatim from [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md). Each entry preserves its original `SA-NNN` header (ID, timestamp, harness, model, effort, role, target), verbatim prompt, and dispatch status._

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-128`)

### SA-128 · 2026-12-17 09:50 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-glass-catalog) · Target: `worktree:p1-5-glass-catalog`

**Delegated Prompt (verbatim):**

> You are working in the Haat e-commerce repo (app/). Implement these 4 exact tasks cleanly and verify with pnpm lint, pnpm typecheck, pnpm check:no-hex, and pnpm check:assets:
> 1) Inspect app/src/db/migrations/0002_demo_seed.sql and 0003_demo_seed_assets_and_makers.sql, then create an idempotent migration app/src/db/migrations/0004_demo_seed_more_catalog.sql adding 3 new categories (terracotta-pottery -> /assets/editorial/cat-pottery.webp, heritage-jewelry -> /assets/editorial/cat-jewelry.webp, artisanal-leather -> /assets/editorial/cat-leather.webp) and 6 new Bangladeshi artisan products (muslin-shawl, terracotta-tea-set, nakshi-cushion-set, kansa-thali-set, shitalpati-mat, leather-satchel) with bilingual EN/BN titles/descriptions, BDT *_paisa pricing, and both -hero.webp and -macro.webp rows in product_images.
> 2) Inspect app/src/components/BrandWordmark.tsx, VisualDemoStorefront.tsx, Footer.tsx, and app/src/app/globals.css. Update BrandWordmark.tsx to display the AI-generated emblem /assets/brand/logo-ai.webp alongside the Haat wordmark.
> 3) Upgrade both the sticky Header in VisualDemoStorefront.tsx (and any shared header) and Footer.tsx to a refined glassmorphism style (backdrop-filter: blur(18px) saturate(160%), translucent var(--surface) via color-mix, subtle translucent border & shadow) that looks crisp in both Light and Dark themes. Use CSS tokens ONLY (zero raw hex colors).
> 4) Ensure VisualDemoStorefront.tsx and its server data loader render all 8 categories and all 12 products with hover-macro inspection, and update app/scripts/check-assets.mjs (or asset manifest) if needed so pnpm check:assets, pnpm check:no-hex, pnpm lint, and pnpm typecheck all pass.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-129`)

### SA-129 · 2026-12-17 09:59 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-smooth-animations) · Target: `worktree:p1-5-smooth-animations`

**Delegated Prompt (verbatim):**

> Add smooth, refined, GPU-accelerated animations across the whole Haat UI in app/src/:
> 1) In app/src/app/globals.css, add smooth scroll behavior, cubic-bezier motion tokens (--ease-haat, --dur-fast, --dur-med, --dur-slow), keyframe animations (fade-up entrance, subtle stagger reveal, gentle float/shimmer for badges, drawer slide-in/backdrop fade), smooth interactive transitions on cards, buttons, links, inputs, and glass panels, AND strict @media (prefers-reduced-motion: reduce) fallback disabling non-essential motion. Use CSS tokens ONLY (0 raw hex colors).
> 2) Apply these smooth animations and micro-interactions consistently across VisualDemoStorefront.tsx (hero reveal, category cards, product cards, macro-image crossfade, maker cards, Bag & Concierge drawers, modal/toast transitions), Footer.tsx, AccountPortal.tsx, ThemeToggle.tsx, and LocaleSwitcher.tsx.
> 3) Verify with cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm check:assets && pnpm test:run.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-130`)

### SA-130 · 2026-12-17 10:14 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-100plus-products) · Target: `worktree:p1-5-100plus-products`

**Delegated Prompt (verbatim):**

> Expand the Haat catalog to 100+ live products (at least 108 active products total across all 8 categories):
> 1) Create an idempotent SQL migration app/src/db/migrations/0005_demo_seed_100plus_products.sql (modelled on 0004_demo_seed_more_catalog.sql) that inserts 96+ additional authentic Bangladeshi artisan products distributed across all 8 categories (fashion, handicrafts, food-tea, home-decor, gifting, terracotta-pottery, heritage-jewelry, artisanal-leather) with bilingual EN/BN names & descriptions, BDT *_paisa prices, variants, inventory, and hero+macro product_images rows referencing existing verified /assets/products/*.webp images so pnpm check:assets passes 100%.
> 2) Inspect app/src/modules/catalog/queries.ts, demo-catalog.ts, and VisualDemoStorefront.tsx: ensure the storefront loads all 100+ products (raise any query limit, add fallback/expanded demo items if needed) and provides smooth category filtering + search/load-more or paginated grid browsing so 100+ products render fast and cleanly.
> 3) Update any tests (e.g. rls.integration.test.ts if needed) and verify: idempotent SQL test against ecommerceproject-postgres-1 (ROLLBACK), cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm check:assets && pnpm test:run. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-131`)

### SA-131 · 2026-12-17 10:23 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-manual-product-panel) · Target: `worktree:p1-5-manual-product-panel`

**Delegated Prompt (verbatim):**

> Build a secure, bilingual Manual Product Insertion Panel for Haat so an authenticated seller or admin can manually insert new products into Postgres and see them live on the storefront:
> 1) Inspect app/src/db/schema.ts, app/src/db/index.ts (asUser), app/src/lib/auth.ts, app/src/app/api/account/addresses/route.ts (for auth + asUser + Zod pattern), and app/src/db/migrations/0001_rls.sql (for products/product_variants/inventory/product_images RLS policies).
> 2) Create POST /api/seller/products (app/src/app/api/seller/products/route.ts) with Zod validation, strict auth() check requiring role 'seller' or 'admin' (401 if unauthenticated, 403 if customer/pending), and a transaction inside asUser() inserting into products, product_variants, inventory, and product_images (hero + macro), plus revalidatePath('/[locale]', 'layout').
> 3) Build a clean, glassmorphic bilingual UI panel at /[locale]/seller/products/new (app/src/app/[locale]/seller/products/new/page.tsx + client component app/src/components/ManualProductPanel.tsx) AND link to it from the header/AccountPortal for seller & admin personas (and show a helpful 1-click prompt to switch to Seller/Admin demo persona if signed in as customer or guest). Include category selector (all 8 categories), EN/BN title & description, origin, BDT price (converted to *_paisa), stock qty, variant label, and hero/macro image picker from verified /assets/products/*.webp assets.
> 4) Add EN/BN keys in messages/en.json & messages/bn.json, write unit tests for Zod validation + auth guard, and verify: cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm check:assets && pnpm test:run. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-132`)

### SA-132 · 2026-12-17 10:29 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-categorize-prompts) · Target: `worktree:p1-5-categorize-prompts`

**Delegated Prompt (verbatim):**

> Organize all delegated AI prompts (OpenCode, Cline, Qwen, and Antigravity subagents) into categorized Markdown files under docs/prompts/by-category/:
> 1) Write a clean Python script app/scripts/categorize_prompts.py that parses docs/prompts/SUBAGENT_PROMPTS_LOG.md and writes categorized Markdown files (preserving each entry's SA-NNN ID, timestamp, model, effort, role, status, and verbatim prompt) into:
>    - docs/prompts/by-category/opencode.md (OpenCode CLI / DeepSeek prompts)
>    - docs/prompts/by-category/qwen-colab.md (Qwen Colab prompts)
>    - docs/prompts/by-category/cline.md (Cline CLI prompts)
>    - docs/prompts/by-category/antigravity-subagents.md (Antigravity invoke_subagent / send_message prompts, with summary counts by role/model)
>    - docs/prompts/by-category/README.md (index with live counts per category)
> 2) Run python3 app/scripts/categorize_prompts.py to generate all files, and update docs/prompts/README.md to link docs/prompts/by-category/.
> 3) Wire app/scripts/log-delegated-prompt.py (and/or .agents/hooks/log-subagent-prompt.py if safe) to automatically refresh docs/prompts/by-category/ whenever a new SA-NNN entry is logged.
> 4) Do NOT edit docs/prompts/PROMPTS_LOG.md or delete anything from docs/prompts/SUBAGENT_PROMPTS_LOG.md.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-173`)

### SA-173 · 2026-12-17 11:26 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-unique-product-images) · Target: `worktree:p1-5-unique-product-images`

**Delegated Prompt (verbatim):**

> Replace all reused/copied product images in the 108-product catalog so EVERY product has its own unique, title-matched -hero.webp and -macro.webp under app/public/assets/products/:
> 1) Already present: 12 original products + 3 newly generated Jamdani products (halfsilk-tangail-jamdani-saree, dhakai-white-silk-jamdani-saree, bengal-muslin-jamdani-dupatta).
> 2) For the remaining 93 products in app/src/modules/catalog/demo-catalog-expanded.ts, write a Python script (save as app/scripts/fetch_unique_product_images.py) that queries https://api.openverse.org/v1/images/?q=<title_keywords>&page_size=15 (with progressive keyword fallback if needed, tracking used image URLs in a set so ZERO URLs are ever reused across products!). Download each unique image, verify it is a valid RGB image >= 300px, center-crop to 900x900 app/public/assets/products/<slug>-hero.webp and 55% center-crop to 900x900 <slug>-macro.webp (WebP quality tuned so EVERY file stays under the BRAND_ASSETS.md byte cap in app/scripts/security/check-assets-budget.mjs!).
> 3) Update app/src/db/migrations/0005_demo_seed_100plus_products.sql and app/src/modules/catalog/demo-catalog-expanded.ts so every one of the 96 expanded products points to /assets/products/<slug>-hero.webp and /assets/products/<slug>-macro.webp (no shared/copied product images!).
> 4) Update the product_images URLs in the live ecommerceproject-postgres-1 container DB to match, then verify: cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm check:assets && pnpm test:run. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-174`)

### SA-174 · 2026-12-17 11:33 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-harness-prompt-sync) · Target: `worktree:p1-5-harness-prompt-sync`

**Delegated Prompt (verbatim):**

> Fix prompt logging and categorization so OpenCode, Cline, and Qwen harnesses ALWAYS update prompt files properly (both when used directly as the main harness AND when used as delegated workers):
> 1) Add fcntl.flock file locking in app/scripts/log-delegated-prompt.py (and fix any duplicate SA-168 ID if safe, or ensure future SA-NNN IDs never collide under parallel calls).
> 2) Create app/scripts/log-human-prompt.py (--harness, --model, --effort, --session, --prompt, --outcome) with fcntl.flock that appends a P-NNN entry to docs/prompts/PROMPTS_LOG.md and automatically refreshes docs/prompts/by-category/.
> 3) Update app/scripts/categorize_prompts.py so it parses BOTH docs/prompts/SUBAGENT_PROMPTS_LOG.md AND docs/prompts/PROMPTS_LOG.md (tagging each entry's Harness: OpenCode, Cline, Qwen, Antigravity) so docs/prompts/by-category/{opencode,qwen-colab,cline,antigravity}.md include ALL prompts for that harness/model (human + delegated) with clear sections & counts, and regenerate docs/prompts/by-category/.
> 4) Add .clinerules (for Cline CLI/extension) and opencode.json (pointing instructions to AGENTS.md + prompt logging rule using app/scripts/log-human-prompt.py) at repo root so OpenCode, Cline, and Qwen automatically follow AGENTS.md and log every prompt into PROMPTS_LOG.md + by-category/.
> 5) Test app/scripts/categorize_prompts.py and app/scripts/log-human-prompt.py --help (without polluting real logs). Do NOT edit docs/prompts/PROMPTS_LOG.md directly with fake entries.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-179`)

### SA-179 · 2026-12-17 11:57 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-multipage-rbac) · Target: `worktree:p1-5-multipage-rbac`

**Delegated Prompt (verbatim):**

> Transform Haat into a true multi-page website with a versatile 6-role RBAC system, updated plan docs, role-specific panels, and Postgres Force-RLS enforcement:
> 1) PLAN FIRST: Inspect docs/plan/06-data-model.md, 07-api-and-rls.md, 09-ux-and-pages.md, and docs/trackers/TODO.md + REMAINING.md. Update them and create docs/decisions/DEC-002.md documenting:
>    - 6 versatile roles: 'customer' (Buyer), 'seller' (Vendor/Workshop Owner), 'vendor_staff' (Vendor Staff / People of the Vendor, scoped to assigned seller_id), 'manager' (Operations & Catalog Manager), 'support' (Customer & Order Support Agent), 'admin' (Super Admin).
>    - Exact permission matrix & panel routes: /shop, /products/[slug], /makers, /account, /seller (Owner), /seller/products/new, /vendor-staff (Vendor Staff), /manager (Operations Manager), /support (Support Desk), /admin (Super Admin).
> 2) DB & RLS: Inspect app/src/db/schema.ts, 0000_init.sql, 0001_rls.sql, 0002_demo_seed.sql, app/src/lib/auth.ts. Create idempotent migration app/src/db/migrations/0006_rbac_multi_roles_and_staff.sql extending users.role check constraint to include vendor_staff, manager, support; adding vendor_staff_members table with ENABLE+FORCE ROW LEVEL SECURITY; updating RLS policies so vendor_staff can update inventory for their assigned seller_id only, manager can moderate products/view orders, support can view orders/dev_email_inbox; and seeding demo personas rafiq@haat.demo (vendor_staff), nadia@haat.demo (manager), tariq@haat.demo (support). Apply to ecommerceproject-postgres-1 and record in _haat_migrations.
> 3) RBAC & AUTH: Update app/src/db/schema.ts, app/src/lib/auth.ts, create app/src/lib/rbac.ts (role matrix, panel routes, permission helpers), and update AccountPortal.tsx Demo Persona Switcher to include all 6 roles with 1-click switch + link to each role's panel.
> 4) MULTI-PAGE UI & PANELS: Extract shared glassmorphic SiteHeader.tsx (links: Home, Shop, Makers, Account, Role Panel) and Footer.tsx. Implement /[locale]/shop (full 108-product catalog), /[locale]/products/[slug] (dedicated PDP), /[locale]/makers, /[locale]/seller, /[locale]/vendor-staff, /[locale]/manager, /[locale]/support, and /[locale]/admin, plus role-guarded API routes (/api/rbac/staff-stock, /api/rbac/moderate-product, /api/admin/users/role) using Zod + auth() + asUser(). Add EN/BN keys in messages/en.json & bn.json (0 raw hex colors, smooth motion classes).
> 5) VERIFY: Write unit tests for rbac.ts, run cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm check:assets && pnpm test:run. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-180`)

### SA-180 · 2026-12-17 12:04 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-product-variants) · Target: `worktree:p1-5-product-variants`

**Delegated Prompt (verbatim):**

> Add rich, category-appropriate multiple variants (colors, sizes, weights, finishes) to EVERY product in the 108-product catalog AND make them interactive in every product modal & PDP:
> 1) DB MIGRATION: Create idempotent app/src/db/migrations/0007_multi_variants_catalog.sql that adds 2–3 additional realistic variants + inventory rows to all 108 active products (so every product has 3–4 total variants with distinct SKU, bilingual EN/BN label or option value, BDT price_paisa adjustment, and stock):
>    - Sarees/Shawls/Dupattas/Stoles -> Color/Border variants (e.g., Crimson-Gold, Indigo-Ivory, Emerald-Brass)
>    - Panjabi/Kurta/Apparel -> Size variants (S, M, L, XL)
>    - Kantha/Bedspreads/Mats/Throws -> Size variants (Single, Queen, King / Standard, Large)
>    - Tea/Honey/Jaggery/Oil/Rice/Food -> Weight/Pack variants (250g, 500g, 1kg or 500ml, 1L)
>    - Brass/Kansa/Terracotta/Pottery/Jewelry/Leather/Gifting -> Finish/Edition variants (e.g., Antique Brass, Burnished Kansa, Gift-Boxed)
>    Apply 0007_multi_variants_catalog.sql to ecommerceproject-postgres-1 and record in _haat_migrations.
> 2) FALLBACK & QUERIES: Update app/src/modules/catalog/demo-catalog.ts & demo-catalog-expanded.ts so static fallback products also include 3–4 matching variants per product (matching DB). Verify queries.ts returns all variants ordered cleanly with stock.
> 3) UI (MODAL + PDP + BAG): Inspect VisualDemoStorefront.tsx, ShopCatalog.tsx, and ProductDetailView.tsx. Ensure every product quick-view modal AND the dedicated PDP (/products/[slug]) renders interactive variant chips (showing color swatch / size / weight / finish), updates the displayed BDT price & stock count dynamically when clicked, and adds the selected variantId + variant label to the Bag drawer! Also allow adding multiple variants in ManualProductPanel.tsx if simple/clean.
> 4) VERIFY: Add/update unit tests, run cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm check:assets && pnpm test:run. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `quota_exhausted (exit 42 -> failover to Cline CLI free)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-201`)

### SA-201 · 2026-12-17 13:57 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-fix-ts-checkout) · Target: `worktree:p1-5-fix-ts-checkout`

**Delegated Prompt (verbatim):**

> Fix ALL 30 TypeScript errors (and 1 lint warning in ManualProductPanel.tsx) reported by 'cd app && pnpm typecheck' after the /checkout + /track + Bag + Catalog update:
> 1) Inspect app/src/db/schema.ts, app/src/db/index.ts (asAnon, asUser, etc.), app/src/lib/bd-geo.ts (for districts/upazilas), and app/src/components/BagContext.tsx (BagItem type).
> 2) Fix all TypeScript errors in:
>    - app/src/app/api/checkout/route.ts (use real schema.ts tables/columns: orders, shipments, payments, crypto.randomUUID(), asUser/asAnon, sql`${inventory.reserved} + ...` or real columns; store line items in orders.items or shipments/orders columns that actually exist in schema.ts)
>    - app/src/modules/orders/queries.ts (use real schema.ts columns for orders, shipments, payments, products)
>    - app/src/app/[locale]/checkout/client.tsx & page.tsx (use bd-geo.ts or bd-delivery.ts real exports, fix guestToken null check and SessionUser email type)
>    - app/src/app/[locale]/track/page.tsx & client.tsx (align OrderData types)
>    - app/src/components/BagDrawer.tsx (import BagItem from BagContext)
>    - app/src/components/panels/SellerPanel.tsx (null-check data.seller)
>    - app/src/modules/catalog/queries.ts (fix line 106 type error)
>    - app/src/components/ManualProductPanel.tsx (remove unused 'user' warning)
> 3) Verify: cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm check:assets && pnpm test:run MUST ALL EXIT 0. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `quota_exhausted (exit 42 -> failover to Cline CLI free)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-236`)

### SA-236 · 2026-12-19 08:26 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/mimo-v2.6-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p2-search-suggest) · Target: `worktree:p2-search-suggest`

**Delegated Prompt (verbatim):**

> Implement P2-03 (Typo-tolerant English + Bangla + Banglish search & typeahead /api/search/suggest) on branch feat/p2-search-suggest:
>
> 1. Create pure helper module app/src/lib/search-normalize.ts:
>    - Export normalizeSearchQuery(raw: string): { normalized: string; expandedTerms: string[] }
>    - Map common Banglish / transliteration & typo variants to canonical English/Bangla craft terms (e.g., shari/sari/sharee -> saree, jamdani/jamdanee -> jamdani, kansha/kasha/kansa -> kansa, nakshi/nokshi/naksha -> nakshi, kantha/katha -> kantha, teracota/terracota/mati -> terracotta, panjabi/punjabi -> panjabi, tangail/tangile -> tangail, rajshahi -> rajshahi, sylhet/sylheti -> sylhet, cha/tea -> tea, honey/modhu -> honey, pottery/mitti -> pottery, leather/chamra -> leather, brass/pitol -> brass, muslin/moslin -> muslin, jewelry/goyna -> jewelry).
>    - Export scoreProductSearchMatch(query: string, item: { titleEn: string; titleBn: string; categoryNameEn?: string; categoryNameBn?: string; district?: string; slug?: string }): number for fast ranking + trigram/bigram fuzzy fallback when exact substring misses.
>
> 2. Create API route app/src/app/api/search/suggest/route.ts:
>    - GET ?q=...&limit=8: rate-limited via consumeRateLimit, Zod-validated query (1..80 chars).
>    - Query active approved products (via public catalog queries in app/src/modules/catalog/queries.ts) + rank with scoreProductSearchMatch, returning { suggestions: Array<{ id, slug, titleEn, titleBn, pricePaisa, heroUrl, categorySlug, sellerName }>, normalizedQuery }.
>    - Strict TypeScript, zero any, no PII.
>
> 3. Wire typeahead + Banglish normalization into app/src/components/ShopCatalog.tsx (without breaking existing SSR/filters):
>    - Use scoreProductSearchMatch in client filtering so Banglish/typo queries like "shari", "nokshi", "teracota", "kansha" match products cleanly.
>    - Add an accessible typeahead dropdown on the ShopCatalog search input (keyboard Escape / click-outside closes, clicking suggestion navigates to /products/[slug], debounced fetch to /api/search/suggest?q=..., CSS tokens only, zero raw hex colors).
>
> 4. Add unit tests in app/src/lib/__tests__/search-normalize.test.ts covering Banglish synonyms, typos, Bangla queries, and ranking.
>
> 5. Run cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run and fix any issues.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-239`)

### SA-239 · 2026-12-19 09:02 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/mimo-v2.6-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p2-search-suggest-r2) · Target: `worktree:p2-search-suggest-r2`

**Delegated Prompt (verbatim):**

> app/src/lib/search-normalize.ts is ALREADY fixed with createSearchQueryMatcher and tightened P1-1 thresholds. Do NOT modify search-normalize.ts unless a test fails. Complete only these 4 remaining edits:
>
> 1. app/src/modules/catalog/queries.ts: add lightweight `getPublicSearchIndex()` using `asAnon` returning only `{ id, slug, titleEn, titleBn, basePricePaisa, categorySlug, categoryNameEn, categoryNameBn, craftOriginEn, craftOriginBn, makerEn, heroUrl }` for active products of approved sellers (no variants, no inventory, no descriptions, no full images list). Fallback cleanly to demo catalog in isolated demo mode when DB fails or is skipped, matching existing queries.ts style.
>
> 2. app/src/app/api/search/suggest/route.ts: switch to `getPublicSearchIndex()` + `createSearchQueryMatcher(parsed.data.q)`. Set `Cache-Control: public, s-maxage=30, stale-while-revalidate=60` on 200 OK responses (keep `no-store` on 400/429/500). Wrap handler in top-level try/catch returning 500 JSON on unexpected errors.
>
> 3. app/src/components/ShopCatalog.tsx:
>    - Use `useMemo(() => createSearchQueryMatcher(searchQuery), [searchQuery])` for client filtering instead of calling `scoreProductSearchMatch` per item.
>    - Track focus/interaction state so initial `?q=` mount does not auto-open the typeahead dropdown until the user focuses/types.
>    - Close suggestions on blur (check `relatedTarget` inside wrapper so clicking a suggestion still works).
>    - Set `aria-controls="shop-search-suggestions"` only when open, guard `aria-activedescendant`, and add `maxLength={80}` on the search input.
>
> 4. app/src/lib/__tests__/search-normalize.test.ts: add negative precision tests against `ALL_DEMO_PRODUCTS` (from `demo-catalog-expanded.ts`): `"kansa"` returns < 25 items, `"tea"`/`"cha"` does NOT match Nakshi Kantha / Jhikargacha, `"indigo"` does NOT match Mustard Oil, `"mango"` does NOT match Kansa Bala, `"chat"` does NOT match `"tea"`.
>
> 5. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`. Do NOT create tmp diagnostic files.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-242`)

### SA-242 · 2026-12-19 09:21 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/mimo-v2.6-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p2-search-suggest-r3) · Target: `worktree:p2-search-suggest-r3`

**Delegated Prompt (verbatim):**

> Apply these 3 exact surgical fixes on branch feat/p2-search-suggest (do NOT touch unrelated files or create tmp files):
>
> 1. [P1-1: Token deduplication & cap] in app/src/lib/search-normalize.ts:
>    - Inside `prepareSearchQuery(raw: string)`: keep `phrase` from the original token order, but deduplicate and cap the scoring tokens: `const uniqueTokens = Array.from(new Set(tokens)).slice(0, 8);` and use `uniqueTokens` for both `tokens` and `variants` (preventing repeated-word CPU amplification like `"jamdani ".repeat(10)`).
>
> 2. [P1-2: Rethrow DB errors + first hero position] in app/src/modules/catalog/queries.ts (inside `getPublicSearchIndex()`):
>    - In `heroUrlByProductId`: populate with `if (!heroUrlByProductId.has(row.productId)) heroUrlByProductId.set(row.productId, row.url);` so the lowest `position` hero image wins instead of the last.
>    - Only return `staticPublicSearchIndex()` when `process.env.SKIP_ENV_VALIDATION === "1"` (do NOT silently serve demo products on an empty live DB outside `SKIP_ENV_VALIDATION === "1"`).
>    - In the `catch (err)` block: rethrow `err` when `process.env.SKIP_ENV_VALIDATION !== "1"` so `/api/search/suggest` returns HTTP 500 `Cache-Control: no-store` instead of caching empty 200 OK results for 90s!
>
> 3. [Regression test] in app/src/lib/__tests__/search-normalize.test.ts:
>    - Add a quick test verifying `"jamdani ".repeat(10)` completes fast and produces the same match score/result as `"jamdani"`.
>
> 4. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run` and report results.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-246`)

### SA-246 · 2026-12-19 09:43 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/mimo-v2.6-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p2-cart-sync) · Target: `worktree:p2-cart-sync`

**Delegated Prompt (verbatim):**

> Implement P2-05 / P3-11 (DB-backed cart sync API /api/cart/sync + per-seller ৳2,500 free-shipping progress bar in BagDrawer) on branch feat/p2-cart-sync:
>
> 1. Create pure helper + Zod schema in app/src/lib/cart-sync-schema.ts:
>    - Export `cartSyncItemSchema` (`{ variantId: z.string().uuid(), quantity: z.number().int().min(1).max(50) }`).
>    - Export `cartSyncRequestSchema` (`{ items: z.array(cartSyncItemSchema).max(50) }.strict()`).
>    - Export `FREE_SHIPPING_THRESHOLD_PAISA = 250000` (৳2,500).
>    - Export `computeSellerFreeShippingProgress(subtotalPaisa: number)` returning `{ remainingPaisa, percent, qualified }`.
>
> 2. Create API route app/src/app/api/cart/sync/route.ts:
>    - `GET`: auth() required (401 if unauthenticated), rate-limited via `consumeRateLimit`, reads caller cart via `asUser(userId, role)` (`carts` + `cartItems` joined with `productVariants`, `products`, `inventory`, `sellers`), returns `{ items: Array<{ variantId, productId, slug, titleEn, titleBn, variantLabelEn, variantLabelBn, sellerId, sellerNameEn, sellerNameBn, unitPricePaisa, quantity, available }> }` (never leaking private columns).
>    - `POST`: `assertSameOriginJson`, auth() required (401 if unauthenticated), rate-limited via `consumeRateLimit`, Zod-validates `cartSyncRequestSchema`. Inside `asUser(userId, role)` tx: get-or-create user cart, merge/upsert incoming items clamped to available stock (`Math.max(0, onHand - reserved)` — skip 0-stock items), return the merged cart items in the exact same shape as `GET` plus `{ clampedCount }`.
>    - Use `Cache-Control: no-store`, strict TypeScript, zero `any`.
>
> 3. Wire into `app/src/components/BagContext.tsx` and `app/src/components/BagDrawer.tsx`:
>    - Inspect `BagContext.tsx` and `BagDrawer.tsx` first; keep guest localStorage cart working seamlessly!
>    - In `BagDrawer.tsx`, show a clean token-styled per-seller **৳2,500 free-shipping progress bar** (using `computeSellerFreeShippingProgress` and `formatPaisaToBdt`, CSS tokens only, zero raw hex colors, bilingual EN/BN text via `messages/{en,bn}.json` or matching existing BagDrawer localization).
>    - Optionally provide a `syncWithServer()` helper on `BagContext` that calls `POST /api/cart/sync` safely (ignoring 401 when guest).
>
> 4. Add unit tests in `app/src/lib/__tests__/cart-sync-schema.test.ts` covering `cartSyncRequestSchema` bounds/strict mode and `computeSellerFreeShippingProgress` (0, partial, exact ৳2,500, over ৳2,500).
>
> 5. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run` and fix any issues. Commit with `[push]` on `feat/p2-cart-sync`. Do NOT create tmp files in the repo.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-249`)

### SA-249 · 2026-12-19 09:46 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/mimo-v2.6-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p2-cart-sync-fixes) · Target: `worktree:p2-cart-sync-fixes`

**Delegated Prompt (verbatim):**

> Fix BOTH P1 findings and the key P2 findings from the Senior Audit on branch feat/p2-cart-sync (do NOT create tmp files):
>
> 1. [P1-1: Unique user cart partial index + atomic get-or-create]
>    - Create idempotent migration `app/src/db/migrations/0010_unique_user_cart.sql` (recorded in `_haat_migrations`):
>      - Deduplicate any existing duplicate `carts` rows sharing the same non-null `user_id` (keep oldest/first, reassign/merge `cart_items` if needed, delete extras).
>      - Add `CREATE UNIQUE INDEX IF NOT EXISTS uq_carts_user_id ON public.carts (user_id) WHERE user_id IS NOT NULL;`
>    - Mirror the partial unique index in `app/src/db/schema.ts` on `carts` table definition.
>    - In `app/src/app/api/cart/sync/route.ts`:
>      - Replace SELECT-then-INSERT with atomic `INSERT ... ON CONFLICT DO NOTHING` (or catch/re-select) and add deterministic `.orderBy(asc(carts.updatedAt))` on cart lookup.
>
> 2. [P1-2 + P2-3: Delete stale OOS/hidden cart_items + active/approved filter]
>    - In `app/src/app/api/cart/sync/route.ts`:
>      - Add `eq(products.status, "active")` and `eq(sellers.status, "approved")` to both `readCartRows` and the `POST` variant lookup query so privileged roles cannot persist draft/suspended items.
>      - When `!row` OR `available <= 0` in `POST`, delete any pre-existing `cart_items` row for `(cartId, variantId)` before incrementing `clampedCount` and continuing!
>      - In `catch`, check `err.cause?.code` as well as `err.code`.
>    - In `app/src/components/BagContext.tsx`:
>      - Drop items when `!serverItem || !serverItem.available`.
>      - Guard against stale-response clobbering: only apply `serverItem.quantity` cap when `item.qty === sentQty` (track sent quantities in a Map captured before `fetch`).
>
> 3. [P2-5: Progress bar rounding cap]
>    - In `app/src/lib/cart-sync-schema.ts`: in `computeSellerFreeShippingProgress()`, use `Math.floor((safeSubtotal / FREE_SHIPPING_THRESHOLD_PAISA) * 100)` (or cap at `99` whenever `!qualified`) so `248_750` paisa never shows `100%` while `remainingPaisa > 0`.
>    - Add a unit test in `app/src/lib/__tests__/cart-sync-schema.test.ts` for `248_750` and `249_999` asserting `percent <= 99` and `qualified === false`.
>
> 4. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`, commit with `[push]` on `feat/p2-cart-sync`.

**Dispatch Status:** `quota_exhausted (exit 42 -> failover to Cline CLI free)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-250`)

### SA-250 · 2026-12-19 09:46 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/hy4-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p2-cart-sync-fixes) · Target: `worktree:p2-cart-sync-fixes`

**Delegated Prompt (verbatim):**

> Fix BOTH P1 findings and the key P2 findings from the Senior Audit on branch feat/p2-cart-sync (do NOT create tmp files):
>
> 1. [P1-1: Unique user cart partial index + atomic get-or-create]
>    - Create idempotent migration `app/src/db/migrations/0010_unique_user_cart.sql` (recorded in `_haat_migrations`):
>      - Deduplicate any existing duplicate `carts` rows sharing the same non-null `user_id` (keep oldest/first, reassign/merge `cart_items` if needed, delete extras).
>      - Add `CREATE UNIQUE INDEX IF NOT EXISTS uq_carts_user_id ON public.carts (user_id) WHERE user_id IS NOT NULL;`
>    - Mirror the partial unique index in `app/src/db/schema.ts` on `carts` table definition.
>    - In `app/src/app/api/cart/sync/route.ts`:
>      - Replace SELECT-then-INSERT with atomic `INSERT ... ON CONFLICT DO NOTHING` (or catch/re-select) and add deterministic `.orderBy(asc(carts.updatedAt))` on cart lookup.
>
> 2. [P1-2 + P2-3: Delete stale OOS/hidden cart_items + active/approved filter]
>    - In `app/src/app/api/cart/sync/route.ts`:
>      - Add `eq(products.status, "active")` and `eq(sellers.status, "approved")` to both `readCartRows` and the `POST` variant lookup query so privileged roles cannot persist draft/suspended items.
>      - When `!row` OR `available <= 0` in `POST`, delete any pre-existing `cart_items` row for `(cartId, variantId)` before incrementing `clampedCount` and continuing!
>      - In `catch`, check `err.cause?.code` as well as `err.code`.
>    - In `app/src/components/BagContext.tsx`:
>      - Drop items when `!serverItem || !serverItem.available`.
>      - Guard against stale-response clobbering: only apply `serverItem.quantity` cap when `item.qty === sentQty` (track sent quantities in a Map captured before `fetch`).
>
> 3. [P2-5: Progress bar rounding cap]
>    - In `app/src/lib/cart-sync-schema.ts`: in `computeSellerFreeShippingProgress()`, use `Math.floor((safeSubtotal / FREE_SHIPPING_THRESHOLD_PAISA) * 100)` (or cap at `99` whenever `!qualified`) so `248_750` paisa never shows `100%` while `remainingPaisa > 0`.
>    - Add a unit test in `app/src/lib/__tests__/cart-sync-schema.test.ts` for `248_750` and `249_999` asserting `percent <= 99` and `qualified === false`.
>
> 4. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`, commit with `[push]` on `feat/p2-cart-sync`.

**Dispatch Status:** `quota_exhausted (exit 42 -> failover to Cline CLI free)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-255`)

### SA-255 · 2026-12-19 11:39 (+06:00) · Harness: `OpenCode CLI (opencode v2.6.4)` · Model: `bifrost/tokenrouter/deepseek/deepseek-v4.1-flash-1214-free` · Effort: `Default` · Role: Tier-0A Builder (p3-coupons-earnings) · Target: `worktree:p3-coupons-earnings`

**Delegated Prompt (verbatim):**

> Implement P3-06 (Coupons EID15/BOISHAKH10 + Seller Earnings & COD Settlement Summary Dashboard) on branch feat/p3-coupons-earnings (do NOT create tmp files):
>
> 1. Pure helper + Zod schema in `app/src/lib/coupon-schema.ts`:
>    - Export `validateCouponRequestSchema` (`{ code: z.string().trim().toUpperCase().min(3).max(32), subtotalPaisa: z.number().int().min(0).max(500_000_000) }.strict()`).
>    - Export `computeCouponDiscountPaisa(coupon, subtotalPaisa)` computing exact integer `discountPaisa` (supporting `"percent"` and `"fixed"`), clamping to `subtotalPaisa` and enforcing `minSubtotalPaisa` and `maxDiscountPaisa`.
>    - Export `DEMO_COUPONS` fallback matching `EID15` (15% off, min ৳1,500, cap ৳1,000) and `BOISHAKH10` (10% off, min ৳1,000, cap ৳500).
>
> 2. Idempotent SQL migration `app/src/db/migrations/0011_coupons_seed_and_earnings.sql` (recorded in `public._haat_migrations`):
>    - Inspect `public.coupons` in `app/src/db/migrations/0000_init.sql` and `app/src/db/schema.ts` first so columns match exactly!
>    - Seed `EID15` and `BOISHAKH10` idempotently (`ON CONFLICT DO NOTHING`) if not already present.
>
> 3. API route `app/src/app/api/coupons/validate/route.ts`:
>    - `POST`: `assertSameOriginJson`, rate-limited via `consumeRateLimit` (`coupons:validate:ip:...`, 30/60s), Zod-validates `validateCouponRequestSchema`.
>    - Queries `public.coupons` via `asAnon()` (or falls back to `DEMO_COUPONS` only when `SKIP_ENV_VALIDATION === "1"`). Checks active window (`startsAt`/`expiresAt`), `usageLimit`, and `minSubtotalPaisa`. Returns `{ valid, code, discountPaisa, finalSubtotalPaisa, descriptionEn, descriptionBn }` or `{ valid: false, reason }` with `Cache-Control: no-store`. Zero `any`, zero PII.
>
> 4. Wire Seller Earnings & COD Settlement Summary in `app/src/modules/rbac/queries.ts` and `app/src/components/panels/SellerPanel.tsx`:
>    - Add `getSellerEarningsSummary(userId, role)` returning `{ grossSalesPaisa, deliveredPaisa, pendingCodPaisa, platformFeePaisa, netEarningsPaisa, shipmentCount }` computed from `shipments` inside `asUser()` (read-only, RLS-scoped).
>    - Display a compact token-styled Earnings & COD Settlement Summary card row in `SellerPanel.tsx` (CSS tokens only, zero raw hex colors, matching `en.json` / `bn.json` keys).
>
> 5. Add unit tests in `app/src/lib/__tests__/coupon-schema.test.ts` covering `EID15`, `BOISHAKH10`, min subtotal, max discount cap, invalid code bounds, and `computeCouponDiscountPaisa` clamping.
>
> 6. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run` and fix any issues. Commit with `[push]` on `feat/p3-coupons-earnings`.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-259`)

### SA-259 · 2026-12-19 11:44 (+06:00) · Harness: `OpenCode CLI (opencode v2.6.4)` · Model: `bifrost/tokenrouter/deepseek/deepseek-v4.1-flash-1214-free` · Effort: `Default` · Role: Tier-0A Builder (p3-coupons-earnings-fixes) · Target: `worktree:p3-coupons-earnings-fixes`

**Delegated Prompt (verbatim):**

> Fix ALL 3 P1 findings (plus quick SQL hardening) in `app/src/db/migrations/0011_coupons_seed_and_earnings.sql` on branch feat/p3-coupons-earnings (do NOT create tmp files):
>
> 1. [P1-1: Cross-tenant revenue leak & double-counting in `haat_seller_earnings_rows()`]
>    - In the `ELSE o.subtotal_paisa` fallback branch (when `itemsJson` is absent/non-array): ONLY fall back to `o.subtotal_paisa` when `(SELECT count(*) FROM public.shipments s2 WHERE s2.order_id = o.id) = 1`; otherwise return `0`!
>
> 2. [P1-2: Blanket `haat_app` read policy on `public.coupons`]
>    - Restrict `coupons_read_app` (`FOR SELECT TO haat_app`) so only `admin`/`manager` can see inactive/future/expired/exhausted coupons; all other `haat_app` principals only see active-window rows (`(starts_at IS NULL OR starts_at <= now()) AND (expires_at IS NULL OR expires_at >= now()) AND (usage_limit IS NULL OR used_count < usage_limit)`), matching `coupons_read_active_anon`.
>
> 3. [P1-3: Suspended-seller / RBAC gap in `vendor_staff` branch of `haat_seller_earnings_rows()`]
>    - Remove `vendor_staff` from `haat_seller_earnings_rows()` (since `ROLE_PERMISSIONS.vendor_staff` omits `seller:orders:read` and `PANEL_ACCESS.seller` excludes `vendor_staff`). Only allow `admin`, `manager`, `support`, and approved `seller` owners (`s.owner_id = public.haat_uid() AND s.status = 'approved'`).
>
> 4. [Quick SQL P2 hardening in the same file]
>    - Use `bigint` arithmetic when summing `itemsJson` (`::bigint * ::bigint` / `SUM(...)::bigint`) to prevent `int4` overflow.
>    - Add `SET search_path = public, pg_temp` on `haat_seller_earnings_rows()`.
>    - Add `REVOKE ALL ON public.coupons FROM PUBLIC;` before `GRANT SELECT`.
>    - Exclude `o.status IN ('cancelled', 'refunded')` from earnings rows (or return `0` for `sales_paisa`).
>
> 5. Re-apply `0011_coupons_seed_and_earnings.sql` twice against local Postgres (`docker exec -i ecommerceproject-postgres-1 psql -v ON_ERROR_STOP=1 -U haat -d haat < app/src/db/migrations/0011_coupons_seed_and_earnings.sql`), run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run && RUN_RLS_TESTS=1 DATABASE_URL=postgresql://haat:haat_local_dev@127.0.0.1:5433/haat pnpm test:rls`, and commit with `[push]` on `feat/p3-coupons-earnings`.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-262`)

### SA-262 · 2026-12-19 11:57 (+06:00) · Harness: `OpenCode CLI (opencode v2.6.4)` · Model: `bifrost/tokenrouter/deepseek/deepseek-v4.1-flash-1214-free` · Effort: `Default` · Role: Tier-0A Builder (p3-admin-staff) · Target: `worktree:p3-admin-staff`

**Delegated Prompt (verbatim):**

> Implement P3-13 (/admin vendor_staff assignment panel — assign/view/revoke vendor_staff users to approved sellers) on branch feat/p3-admin-staff (do NOT create tmp files):
>
> 1. Inspect `app/src/db/schema.ts` (`vendorStaffMembers`), `app/src/db/migrations/0006_rbac_multi_roles_and_staff.sql`, `app/src/app/api/admin/users/role/route.ts`, `app/src/modules/rbac/queries.ts`, and `app/src/components/panels/AdminPanel.tsx`.
>
> 2. Pure Zod schema in `app/src/lib/admin-staff-schema.ts`:
>    - Export `assignVendorStaffSchema` (`{ userId: z.string().uuid(), sellerId: z.string().uuid(), action: z.enum(["assign", "revoke"]) }.strict()`).
>    - Add unit tests in `app/src/lib/__tests__/admin-staff-schema.test.ts` covering valid assign/revoke, invalid UUIDs, invalid action, extra fields.
>
> 3. API route `app/src/app/api/admin/staff-assignments/route.ts`:
>    - `POST`: `assertSameOriginJson`, `auth()` required (`admin` or `manager` — verify live `profiles.role` inside `asUser()` tx), rate-limited via `consumeRateLimit`, Zod-validates `assignVendorStaffSchema`.
>    - For `"assign"`: verify target user has role `"vendor_staff"` (or reject 400/409) and target seller has `status === "approved"`; upsert `vendor_staff_members` with `status: "active"`.
>    - For `"revoke"`: update `vendor_staff_members` setting `status: "suspended"` (or delete, matching schema enum).
>    - Insert audit log row into `admin_audit_logs` inside the same transaction (respecting RLS policies in `0008_rls_security_hardening.sql`!).
>    - Return updated assignment with `Cache-Control: no-store`. Check `err.code ?? err.cause?.code`.
>
> 4. Query & UI:
>    - In `app/src/modules/rbac/queries.ts`, add `getAdminStaffAssignmentData(userId, role)` returning `{ staffUsers, approvedSellers, assignments }`.
>    - In `app/src/app/[locale]/admin/page.tsx` and `app/src/components/panels/AdminPanel.tsx`: add a clean token-styled **Vendor Staff Assignments** section (dropdown for `vendor_staff` user + approved seller + Assign button, table of current assignments with Revoke button, error/success banners, CSS tokens only, zero raw hex colors, matching `en.json` / `bn.json` keys).
>
> 5. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`, commit with `[push]` on `feat/p3-admin-staff`.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-266`)

### SA-266 · 2026-12-19 12:02 (+06:00) · Harness: `OpenCode CLI (opencode v2.6.4)` · Model: `bifrost/tokenrouter/deepseek/deepseek-v4.1-flash-1214-free` · Effort: `Default` · Role: Tier-0A Builder (p3-admin-staff-fix) · Target: `worktree:p3-admin-staff-fix`

**Delegated Prompt (verbatim):**

> Apply this 1-line P1 security fix on branch feat/p3-admin-staff (do NOT touch unrelated files):
>
> 1. In `app/src/app/api/admin/staff-assignments/route.ts`:
>    - Restrict BOTH role checks (lines ~54 and ~108) from allowing `"manager"` to strictly `!== "admin"` (matching `POST /api/admin/users/role/route.ts`, `PANEL_ACCESS.admin`, and Postgres RLS `vendor_staff_members_owner_admin`).
>    - Update the 403 error message to `"Forbidden: admin role required"`.
>    - Also (optional tiny P2-1 polish): in `app/src/components/panels/AdminPanel.tsx`, call `router.refresh()` after a successful assign/revoke so the `audits` timeline refreshes cleanly (import `useRouter` from `next/navigation` if not already imported).
>
> 2. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`, commit with `[push]` on `feat/p3-admin-staff`.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-268`)

### SA-268 · 2026-12-19 12:22 (+06:00) · Harness: `OpenCode CLI (opencode v2.6.4)` · Model: `bifrost/tokenrouter/deepseek/deepseek-v4.1-flash-1214-free` · Effort: `Default` · Role: Tier-0A Builder (p2-reviews-wishlist) · Target: `worktree:p2-reviews-wishlist`

**Delegated Prompt (verbatim):**

> Implement P2-09 (Wishlist toggle/list + Verified-Buyer Reviews API & UI) on branch feat/p2-reviews-wishlist (do NOT create tmp files):
>
> 1. Inspect `app/src/db/schema.ts`, `app/src/db/migrations/0000_init.sql`, and `app/src/db/migrations/0001_rls.sql` for existing `reviews` and `wishlist_items` (or `wishlists`) tables and RLS policies. Reuse existing tables/policies if present!
>
> 2. Pure Zod schemas in `app/src/lib/reviews-wishlist-schema.ts`:
>    - Export `createReviewSchema` (`{ productId: z.string().uuid(), rating: z.number().int().min(1).max(5), title: z.string().trim().min(2).max(120), body: z.string().trim().min(5).max(1500) }.strict()`).
>    - Export `toggleWishlistSchema` (`{ productId: z.string().uuid() }.strict()`).
>    - Add unit tests in `app/src/lib/__tests__/reviews-wishlist-schema.test.ts` covering valid payloads, rating bounds (0/6/float), short title/body, invalid UUIDs, extra fields.
>
> 3. API routes:
>    - `app/src/app/api/wishlist/route.ts`:
>      - `GET`: `auth()` required (401), rate-limited via `consumeRateLimit`, reads caller wishlist inside `asUser()` joined with active approved products, returns `{ items }` with `Cache-Control: no-store`. Zero private columns.
>      - `POST`: `assertSameOriginJson`, `auth()` required (401), rate-limited, Zod-validates `toggleWishlistSchema`. Inside `asUser()` tx: verify product is active & from approved seller; toggle (delete if exists, insert if not), return `{ wishlisted: boolean, productId }` with `Cache-Control: no-store`.
>    - `app/src/app/api/reviews/route.ts`:
>      - `GET ?productId=<uuid>`: public read via `asAnon()`, Zod-validates UUID, returns `{ reviews, averageRating, totalCount }` (never exposing reviewer email/PII, only display name + verifiedPurchase flag). `Cache-Control: public, s-maxage=30, stale-while-revalidate=60` on 200.
>      - `POST`: `assertSameOriginJson`, `auth()` required (401), rate-limited, Zod-validates `createReviewSchema`. Inside `asUser()` tx: verify product exists & is active/approved, insert review (set `verifiedPurchase` based on delivered order match if available, default false safely without crashing), return `201 Created` with `Cache-Control: no-store`. Check `err.code ?? err.cause?.code` (handle duplicate `23505` -> 409).
>
> 4. UI wiring (token-only CSS, zero raw hex colors, matching `en.json`/`bn.json` keys):
>    - Add a clean Wishlist heart toggle button and Reviews section (list + star rating + authenticated submit form) in `app/src/components/ProductDetailView.tsx` (fetching/submitting cleanly, handling 401 gracefully by prompting sign-in).
>
> 5. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`, commit with `[push]` on `feat/p2-reviews-wishlist`.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-269`)

### SA-269 · 2026-12-19 12:33 (+06:00) · Harness: `OpenCode CLI (opencode v2.6.4)` · Model: `bifrost/tokenrouter/deepseek/deepseek-v4.1-flash-1214-free` · Effort: `Default` · Role: Tier-0A Builder (p3-seller-orders) · Target: `worktree:p3-seller-orders`

**Delegated Prompt (verbatim):**

> Implement P3-04 (Seller Order Queue — view seller shipments, pick BD courier, enter tracking number, advance shipment status) on branch feat/p3-seller-orders (do NOT create tmp files):
>
> 1. Inspect `app/src/db/schema.ts` (`shipments`, `orders`), `app/src/db/migrations/0008_rls_security_hardening.sql` (`shipments_update_seller`), `app/src/modules/rbac/queries.ts` (`getSellerDashboard`), and `app/src/components/panels/SellerPanel.tsx`.
>
> 2. Pure Zod schema in `app/src/lib/seller-order-schema.ts`:
>    - Export `BD_COURIERS = ["pathao", "steadfast", "redx", "sundarban", "ecourier", "haat_express"] as const`.
>    - Export `updateShipmentStatusSchema` (`{ shipmentId: z.string().uuid(), status: z.enum(["pending", "packed", "shipped", "delivered", "cancelled"]), courier: z.enum(BD_COURIERS).optional(), trackingNumber: z.string().trim().min(3).max(64).optional() }.strict()`).
>    - Export `isAllowedShipmentTransition(from: string, to: string): boolean` enforcing valid state machine transitions (`pending -> packed|cancelled`, `packed -> shipped|cancelled`, `shipped -> delivered`, `delivered -> none`, `cancelled -> none`).
>    - Add unit tests in `app/src/lib/__tests__/seller-order-schema.test.ts` covering valid/invalid transitions, courier enum, tracking number bounds, and `.strict()`.
>
> 3. API route `app/src/app/api/seller/shipments/route.ts`:
>    - `POST`: `assertSameOriginJson`, `auth()` required (`seller` or `admin` — verify live `profiles.role` inside `asUser()` tx), rate-limited via `consumeRateLimit`, Zod-validates `updateShipmentStatusSchema`.
>    - Inside `asUser()` tx: select shipment locked with `.for("update")`; verify ownership (for `seller`, owning approved seller); verify `isAllowedShipmentTransition(current.status, parsed.status)` (return `409` if invalid); require `courier` & `trackingNumber` when advancing to `"shipped"` (return `400` if missing); update `shipments` row (status, courier, trackingNumber); return updated shipment with `Cache-Control: no-store`. Check `err.code ?? err.cause?.code`.
>
> 4. UI wiring in `app/src/components/panels/SellerPanel.tsx` (+ `en.json` / `bn.json` keys):
>    - Add a clean token-styled **Seller Order Queue** controls inside the existing shipments section so sellers/admins can select a BD courier, enter a tracking number, and click action buttons to advance valid states (`Pack`, `Ship`, `Mark Delivered`, `Cancel`), updating state immediately and calling `router.refresh()`. Show clear inline success/danger banners. Zero raw hex colors.
>
> 5. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`, commit with `[push]` on `feat/p3-seller-orders`.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-270`)

### SA-270 · 2026-12-19 12:38 (+06:00) · Harness: `OpenCode CLI (opencode v2.6.4)` · Model: `bifrost/tokenrouter/deepseek/deepseek-v4.1-flash-1214-free` · Effort: `Default` · Role: Tier-0A Builder (p3-daily-cron) · Target: `worktree:p3-daily-cron`

**Delegated Prompt (verbatim):**

> Implement P3-08 (Daily Maintenance Cron Route /api/cron/daily-maintenance authorized by CRON_SECRET) on branch feat/p3-daily-cron (do NOT create tmp files):
>
> 1. Inspect `app/src/db/schema.ts`, `app/src/db/raw.ts`, `app/src/lib/demo-guard.ts`, and `app/vercel.json` for existing cron config and env conventions.
>
> 2. Create pure helper `app/src/lib/cron-auth.ts`:
>    - Export `verifyCronBearer(authHeader: string | null, expectedSecret: string | undefined): boolean` using `node:crypto` `timingSafeEqual` on SHA-256 digests so it never leaks length or timing (returns `false` if secret missing/empty or `< 16` chars).
>    - Add unit tests in `app/src/lib/__tests__/cron-auth.test.ts` covering valid Bearer token, missing header, wrong token, malformed prefix, missing/short secret.
>
> 3. Create route `app/src/app/api/cron/daily-maintenance/route.ts`:
>    - `GET` (Vercel Cron default) and `POST`: verify `Authorization: Bearer <CRON_SECRET>` using `verifyCronBearer`; return `401 Unauthorized` with `Cache-Control: no-store` if invalid or missing.
>    - Using `rawDb`, perform safe, idempotent maintenance inside try/catch:
>      - Clean up expired `stock_reservations` (mark `released_at = now()` where `released_at IS NULL AND expires_at < now()`).
>      - Clean up expired `rate_limits` rows (inspect table name/columns in `0000_init.sql` / `rate-limit.ts` first!).
>    - Return JSON `{ ok: true, releasedReservations, deletedRateLimits, ranAt }` with `Cache-Control: no-store`. Zero secrets logged or returned.
>
> 4. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`, commit with `[push]` on `feat/p3-daily-cron`.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-271`)

### SA-271 · 2026-12-19 12:45 (+06:00) · Harness: `OpenCode CLI (opencode v2.6.4)` · Model: `bifrost/tokenrouter/deepseek/deepseek-v4.1-flash-1214-free` · Effort: `Default` · Role: Tier-0A Builder (p4-agent-ready) · Target: `worktree:p4-agent-ready`

**Delegated Prompt (verbatim):**

> Implement P4-06 (Agent-Ready Storefront: /.well-known/ucp, /llms.txt, /api/agent/v1/feed.json, /api/agent/v1/products) on branch feat/p4-agent-ready (do NOT create tmp files):
>
> 1. Inspect `app/src/modules/catalog/queries.ts` (`getPublicSearchIndex`), `app/src/lib/rate-limit.ts`, and `app/next.config.ts`.
>
> 2. Create `app/src/lib/agent-feed.ts` (pure helper):
>    - Export `buildUcpManifest(baseUrl: string)` returning the Universal Commerce Protocol discovery JSON (name, version, currency: "BDT", locale: ["en", "bn"], endpoints: feed, products, searchSuggest, capabilities: ["catalog_read", "search", "coupon_validate"]).
>    - Export `buildLlmsTxt(baseUrl: string, categories: Array<{ slug: string; nameEn: string; nameBn: string }>)` returning clean Markdown describing Haat, its craft categories, currency/delivery model, and machine-readable API links.
>    - Add unit tests in `app/src/lib/__tests__/agent-feed.test.ts` validating both helpers (zero raw hex, valid URLs, no secrets/PII).
>
> 3. Create Next.js route handlers (public read-only, zero PII, zero private columns):
>    - `app/src/app/.well-known/ucp/route.ts` (`GET`, returns `buildUcpManifest` JSON, `Cache-Control: public, s-maxage=300, stale-while-revalidate=600`).
>    - `app/src/app/llms.txt/route.ts` (`GET`, returns `text/plain; charset=utf-8` from `buildLlmsTxt`, `Cache-Control: public, s-maxage=300, stale-while-revalidate=600`).
>    - `app/src/app/api/agent/v1/feed.json/route.ts` (`GET`, rate-limited via `consumeRateLimit`, reads `getPublicSearchIndex()`, returns `{ version: "1.0", currency: "BDT", count, items }` with public fields only + `Cache-Control: public, s-maxage=60, stale-while-revalidate=120`).
>    - `app/src/app/api/agent/v1/products/route.ts` (`GET ?q=&category=&limit=`, rate-limited, Zod-validated query, uses `getPublicSearchIndex()` + `createSearchQueryMatcher`, returns `{ items, total, normalizedQuery }` with `Cache-Control: public, s-maxage=30, stale-while-revalidate=60`).
>
> 4. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`, commit with `[push]` on `feat/p4-agent-ready`.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-272`)

### SA-272 · 2026-12-19 12:53 (+06:00) · Harness: `OpenCode CLI (opencode v2.6.4)` · Model: `bifrost/tokenrouter/deepseek/deepseek-v4.1-flash-1214-free` · Effort: `Default` · Role: Tier-0A Builder (p4-smart-fit) · Target: `worktree:p4-smart-fit`

**Delegated Prompt (verbatim):**

> Implement P4-11 (South Asian Smart Fit & Size Predictor "My Exact Fit" — deterministic <1ms TS model + Dhaka-summer fabric shrink tip + UI widget + tests) on branch feat/p4-smart-fit (do NOT create tmp files):
>
> 1. Create pure module `app/src/lib/smart-fit.ts`:
>    - Export `SMART_FIT_SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const`.
>    - Export `smartFitInputSchema` (`{ heightCm: z.number().min(130).max(220), weightKg: z.number().min(30).max(160), chestCm: z.number().min(65).max(150).optional(), fitPreference: z.enum(["slim", "regular", "relaxed"]).default("regular"), fabric: z.enum(["cotton", "muslin", "jamdani", "silk", "linen", "jute"]).default("cotton") }.strict()`).
>    - Export `predictSmartFit(input)` returning `{ recommendedSize, alternateSize, confidence, chestEstimateCm, shrinkTipEn, shrinkTipBn, reasonEn, reasonBn }` deterministically in <1ms (zero external API calls, zero `any`).
>    - Add unit tests in `app/src/lib/__tests__/smart-fit.test.ts` covering XS–XXL ranges, fit preference shift, chest override, fabric shrink tips EN/BN, and Zod bounds.
>
> 2. Create clean token-styled client component `app/src/components/SmartFitWidget.tsx`:
>    - Compact collapsible/expandable "My Exact Fit" card with height (cm), weight (kg), fit preference, and fabric selector.
>    - Computes result instantly client-side using `predictSmartFit()`, shows recommended size, confidence badge, alternate size, and Dhaka-summer fabric care/shrink tip in EN or BN (`locale` prop). Zero raw hex colors (CSS tokens only).
>    - Wire `<SmartFitWidget locale={locale} />` cleanly into `app/src/components/ProductDetailView.tsx` for apparel/fashion products (or all products with a clean toggle).
>
> 3. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`, commit with `[push]` on `feat/p4-smart-fit`.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-273`)

### SA-273 · 2026-12-19 13:00 (+06:00) · Harness: `OpenCode CLI (opencode v2.6.4)` · Model: `bifrost/tokenrouter/deepseek/deepseek-v4.1-flash-1214-free` · Effort: `Default` · Role: Tier-0A Builder (p4-dor-dam) · Target: `worktree:p4-dor-dam`

**Delegated Prompt (verbatim):**

> Implement P4-08 (AI Dor-Dam Bangladeshi Haat Bargain Negotiator — deterministic floor-clamped 3-round negotiation engine + API route + tests) on branch feat/p4-dor-dam (do NOT create tmp files):
>
> 1. Create pure module `app/src/lib/dor-dam.ts`:
>    - Export `bargainRequestSchema` (`{ productId: z.string().uuid(), offerPaisa: z.number().int().min(100).max(500_000_000), round: z.number().int().min(1).max(3).default(1), locale: z.enum(["en", "bn"]).default("en") }.strict()`).
>    - Export `evaluateDorDamOffer({ basePricePaisa, minNegotiablePricePaisa, offerPaisa, round, locale })` implementing a strict, deterministic 3-round Bangladeshi *Haat* bargaining engine:
>      - NEVER reveals `minNegotiablePricePaisa` in any field or message!
>      - Clamps every counter-offer and accepted price to `>= floorPaisa` (where `floorPaisa = Math.max(100, Math.min(basePricePaisa, minNegotiablePricePaisa))`).
>      - If `offerPaisa >= basePricePaisa`: accept at `basePricePaisa`.
>      - If `offerPaisa >= floorPaisa`: accept on round 3 or if within 5% of base; otherwise counter gently between offer and base.
>      - If `offerPaisa < floorPaisa`: polite Bangladeshi refusal/counter in EN or BN without ever exposing the floor price.
>      - Returns `{ status: "accepted" | "counter" | "declined", counterOfferPaisa: number | null, discountPaisa: number, message: string, finalRound: boolean }`.
>    - Add unit tests in `app/src/lib/__tests__/dor-dam.test.ts` verifying: floor never leaked, counter/accepted always >= floor, offer >= base accepted at base, round 3 finalization, EN/BN messages, Zod strictness.
>
> 2. Create API route `app/src/app/api/bargain/route.ts`:
>    - `POST`: `assertSameOriginJson`, rate-limited via `consumeRateLimit` (`bargain:ip:${ip}`, 20/60s), Zod-validates `bargainRequestSchema`.
>    - Fetches authoritative `basePricePaisa` and `minNegotiablePricePaisa` from Postgres via `rawDb` (ONLY for `status = "active"` products of `"approved"` sellers; fallback to `ALL_DEMO_PRODUCTS` with 90% default floor ONLY when `SKIP_ENV_VALIDATION === "1"`).
>    - Returns `{ status, counterOfferPaisa, discountPaisa, message, finalRound }` (NEVER returning `minNegotiablePricePaisa`!) with `Cache-Control: no-store`. Zero `any`, zero PII.
>
> 3. Run `cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run`, commit with `[push]` on `feat/p4-dor-dam`.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-284`)

### SA-284 · 2026-12-21 10:27 (+06:00) · Harness: `OpenCode CLI (opencode v2.6.4)` · Model: `bifrost/tokenrouter/deepseek/deepseek-v4.1-flash-1214-free` · Effort: `Default` · Role: Tier-0A Builder (header-portals-concierge) · Target: `worktree:header-portals-concierge`

**Delegated Prompt (verbatim):**

> Implement the following exact changes in this repo (zero raw hex colors — use only Tailwind CSS design tokens like bg-bg, bg-surface, bg-surface-warm, bg-primary, text-primary-fg, text-ink, text-ink-muted, border-border, bg-marigold, text-danger, bg-danger/10):
>
> 1. CREATE app/src/components/PortalAccountMenu.tsx ("use client"):
> - Props: { locale: "en" | "bn"; userRole?: HaatRole | null }
> - Uses useTranslations("nav"), useTranslations("roles"), signOut from "next-auth/react", Link from "@/i18n/routing", getPanelRouteForRole & isHaatRole from "@/lib/rbac", PORTAL_LOGIN_ROUTES & STAFF_PORTAL_KEYS from "@/lib/portals", and lucide-react icons (ChevronDown, LogIn, LogOut, LayoutDashboard, UserRound, ShieldCheck, Store, Megaphone, Package, ClipboardList, MessageSquare).
> - Manages open state with click-outside (useRef + mousedown) and Escape key close.
> - When SIGNED OUT (role is null):
>   - Compact rounded-full pill button: icon LogIn + label tNav("login") + ChevronDown.
>   - Dropdown panel (absolute right-0 mt-2 w-64 rounded-2xl border border-border bg-surface p-2 shadow-lg z-50):
>     - Link to /login: Customer Sign In (bilingual label: "ক্রেতা সাইন ইন" / "Customer Sign In").
>     - Divider (border-t border-border my-1.5).
>     - Header label: "পার্টনার ও স্টাফ পোর্টাল" / "Partner & Staff Portals" with link to /portals ("সব দেখুন" / "View Hub").
>     - Links for all 6 STAFF_PORTAL_KEYS using PORTAL_LOGIN_ROUTES[key] and tRoles(key) with matching icons.
> - When SIGNED IN (role is a valid HaatRole):
>   - Compact rounded-full pill button: icon UserRound (or role icon) + tRoles(role) + ChevronDown (styled cleanly with border-primary/40 bg-surface text-primary).
>   - Dropdown panel:
>     - Shows active role label ("সক্রিয় ভূমিকা" / "Signed in as").
>     - Link to getPanelRouteForRole(role): "আমার পোর্টাল" / "My Portal" with LayoutDashboard icon.
>     - Link to /account: tNav("account") with UserRound icon.
>     - Divider.
>     - Button calling signOut({ callbackUrl: role === "customer" ? `/${locale}/login` : `/${locale}/portals` }): "লগ আউট" / "Log out" with LogOut icon, styled in text-danger hover:bg-danger/10.
>
> 2. UPDATE app/src/components/SiteHeader.tsx:
> - Streamline the nav links to EXACTLY 4 links: shop, makers, sell, track (remove home, dashboard, account, login from the nav array so the header is clean and uncluttered; BrandWordmark already links home).
> - Import and render <PortalAccountMenu locale={locale} userRole={role} /> inside the right-hand controls div (before LocaleSwitcher, ThemeToggle, and Bag button).
> - Keep the mobile nav bar with the same 4 links.
>
> 3. UPDATE app/src/components/VisualDemoStorefront.tsx:
> - Import PortalAccountMenu from "./PortalAccountMenu".
> - In the top header right-hand controls div: replace the existing isHaatRole(userRole) ? <Link ...> : <Link href="/login" ...> block with <PortalAccountMenu locale={locale} userRole={userRole} />.
> - REMOVE the inline "Ask Haat" / tNav("openConcierge") button from the header right-hand controls div.
> - Add a sticky/fixed floating button on the RIGHT side of the viewport (right before the Concierge side drawer `{conciergeOpen && (`):
>   - className="haat-press fixed right-4 bottom-24 z-40 inline-flex min-h-[46px] items-center gap-2 rounded-full border border-primary/30 bg-primary px-4 text-xs font-semibold text-primary-fg shadow-lg hover:bg-primary-hover md:right-6 md:bottom-6"
>   - Contains <span className="h-2 w-2 rounded-full bg-marigold haat-badge-float" /> and {tNav("openConcierge")}.
>   - Calls onClick={() => setConciergeOpen(true)}.
>
> 4. UPDATE app/src/components/panels/PortalOptionsNav.tsx:
> - Import signOut from "next-auth/react" and LogOut from "lucide-react".
> - Add a compact "Log out" / "লগ আউট" button on the right side of the option pills bar calling signOut({ callbackUrl: role === "customer" ? `/${locale}/login` : `/${locale}/portals` }), styled cleanly with border-danger/30 bg-bg text-danger hover:bg-danger/10.
>
> After editing, run `cd app && npm run typecheck && npm run lint` to verify 0 errors. Do NOT commit or push.

**Dispatch Status:** `completed (exit 1)`
