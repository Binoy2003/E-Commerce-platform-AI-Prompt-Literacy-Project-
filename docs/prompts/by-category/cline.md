# Cline Prompts (Human + Delegated)

> **Auto-generated** by [`app/scripts/categorize_prompts.py`](../../../app/scripts/categorize_prompts.py) from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md) (human prompts) and [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md) (delegated prompts). Do not edit by hand — re-run the script (or log a prompt via `app/scripts/log-human-prompt.py` / `app/scripts/log-delegated-prompt.py`, which refresh automatically).
>
> All prompts for the Cline harness — human main-harness prompts and delegated free Cline CLI worker prompts (Tier-0B).

- **Category:** Cline (Tier-0B)
- **Harness tag:** `Cline`
- **Entries in this file:** 1
- **Human prompts (`P-NNN`):** 0
- **Delegated prompts (`SA-NNN`):** 1
- **Entry IDs:** — (human) · SA-182 (delegated)
- **Share of all prompts:** 1 / 263
- **Generated:** 2026-12-17 12:12 (+06:00)
- **Index:** [`README.md`](./README.md) · **Source logs:** [`../PROMPTS_LOG.md`](../PROMPTS_LOG.md) · [`../SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md)

## Summary

**Total entries: 1** — 0 human (`P-NNN`) + 1 delegated (`SA-NNN`)

### Counts by source

| Source | Entries |
|---|---:|
| Human prompts (`P-NNN`, `PROMPTS_LOG.md`) | 0 |
| Delegated prompts (`SA-NNN`, `SUBAGENT_PROMPTS_LOG.md`) | 1 |

### Counts by model

| Model | Entries |
|---|---:|
| `cline-default-free` | 1 |

### Counts by harness tag

| Harness tag | Entries |
|---|---:|
| `Cline` | 1 |

### Counts by harness

| Harness | Entries |
|---|---:|
| `Cline CLI (v3.0.76)` | 1 |

### Counts by effort

| Effort | Entries |
|---|---:|
| `Default` | 1 |

### Counts by status

| Status | Entries |
|---|---:|
| `completed (exit 0)` | 1 |

## Human Prompts (`P-NNN`) — 0

_Main-harness user prompts copied verbatim from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md). Each entry preserves its original `P-NNN` header and verbatim prompt/outcome._

_No human prompts recorded for this harness yet._

## Delegated Prompts (`SA-NNN`) — 1

_Delegated prompts copied verbatim from [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md). Each entry preserves its original `SA-NNN` header (ID, timestamp, harness, model, effort, role, target), verbatim prompt, and dispatch status._

---

**Harness tag:** `Cline` · **Source:** Delegated prompt (`SA-182`)

### SA-182 · 2026-12-17 12:12 (+06:00) · Harness: `Cline CLI (v3.0.76)` · Model: `cline-default-free` · Effort: `Default` · Role: Tier-0B Builder (p1-5-product-variants) · Target: `worktree:p1-5-product-variants`

**Delegated Prompt (verbatim):**

> Add rich, category-appropriate multiple variants (colors, sizes, weights, finishes) to EVERY product in the 108-product catalog AND make them interactive in every product modal & PDP:
> 1) DB MIGRATION: Create idempotent app/src/db/migrations/0007_multi_variants_catalog.sql that adds 2-3 additional realistic variants + inventory rows to all 108 active products (so every product has 3-4 total variants with distinct SKU, bilingual EN/BN label, options jsonb, BDT price_paisa adjustment, and stock):
>    - Sarees/Shawls/Dupattas/Stoles -> Color/Border variants (e.g., Crimson-Gold, Indigo-Ivory, Emerald-Brass)
>    - Panjabi/Kurta/Apparel -> Size variants (S, M, L, XL)
>    - Kantha/Bedspreads/Mats/Throws -> Size variants (Single, Queen, King / Standard, Large)
>    - Tea/Honey/Jaggery/Oil/Rice/Food -> Weight/Pack variants (250g, 500g, 1kg or 500ml, 1L)
>    - Brass/Kansa/Terracotta/Pottery/Jewelry/Leather/Gifting -> Finish/Edition variants (e.g., Antique Brass, Burnished Kansa, Gift-Boxed)
>    Apply 0007_multi_variants_catalog.sql to ecommerceproject-postgres-1 and record in _haat_migrations.
> 2) FALLBACK & QUERIES: Update app/src/modules/catalog/demo-catalog.ts & demo-catalog-expanded.ts so static fallback products also include 3-4 matching variants per product. Verify queries.ts returns all variants ordered cleanly with stock.
> 3) UI (MODAL + PDP + BAG): Inspect VisualDemoStorefront.tsx, ShopCatalog.tsx, and ProductDetailView.tsx. Ensure every product quick-view modal AND the dedicated PDP (/products/[slug]) renders interactive variant chips (showing color/size/weight/finish), updates the displayed BDT price & stock count dynamically when clicked, and adds the selected variant to the Bag drawer.
> 4) VERIFY: Run cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm check:assets && pnpm test:run. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `completed (exit 0)`
