# Qwen (Colab A100) Prompts (Human + Delegated)

> **Auto-generated** by [`app/scripts/categorize_prompts.py`](../../../app/scripts/categorize_prompts.py) from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md) (human prompts) and [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md) (delegated prompts). Do not edit by hand — re-run the script (or log a prompt via `app/scripts/log-human-prompt.py` / `app/scripts/log-delegated-prompt.py`, which refresh automatically).
>
> All prompts for the Qwen harness — Qwen3.5-35B-A3B served by vLLM on Colab A100 via the OpenCode CLI (human + delegated).

- **Category:** Qwen Colab (Tier-0)
- **Harness tag:** `Qwen`
- **Entries in this file:** 5
- **Human prompts (`P-NNN`):** 0
- **Delegated prompts (`SA-NNN`):** 5
- **Entry IDs:** — (human) · SA-100 – SA-192 (delegated)
- **Share of all prompts:** 5 / 281
- **Generated:** 2026-12-17 13:05 (+06:00)
- **Index:** [`README.md`](./README.md) · **Source logs:** [`../PROMPTS_LOG.md`](../PROMPTS_LOG.md) · [`../SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md)

## Summary

**Total entries: 5** — 0 human (`P-NNN`) + 5 delegated (`SA-NNN`)

### Counts by source

| Source | Entries |
|---|---:|
| Human prompts (`P-NNN`, `PROMPTS_LOG.md`) | 0 |
| Delegated prompts (`SA-NNN`, `SUBAGENT_PROMPTS_LOG.md`) | 5 |

### Counts by model

| Model | Entries |
|---|---:|
| `colab/qwen3.5-35b-a3b-int4` | 5 |

### Counts by harness tag

| Harness tag | Entries |
|---|---:|
| `Qwen` | 5 |

### Counts by harness

| Harness | Entries |
|---|---:|
| `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` | 5 |

### Counts by effort

| Effort | Entries |
|---|---:|
| `Default` | 5 |

### Counts by status

| Status | Entries |
|---|---:|
| `completed (exit 0)` | 3 |
| `completed (exit 1)` | 1 |
| `worker_unavailable (exit 42 -> failover to OpenCode DeepSeek free)` | 1 |

## Human Prompts (`P-NNN`) — 0

_Main-harness user prompts copied verbatim from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md). Each entry preserves its original `P-NNN` header and verbatim prompt/outcome._

_No human prompts recorded for this harness yet._

## Delegated Prompts (`SA-NNN`) — 5

_Delegated prompts copied verbatim from [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md). Each entry preserves its original `SA-NNN` header (ID, timestamp, harness, model, effort, role, target), verbatim prompt, and dispatch status._

---

**Harness tag:** `Qwen` · **Source:** Delegated prompt (`SA-100`)

### SA-100 · 2026-12-17 09:11 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` · Model: `colab/qwen3.5-35b-a3b-int4 (Qwen4-35B-A3B on Colab A100 80GB)` · Effort: `Default` · Role: Tier-0 Colab Qwen Builder (qwen-colab-smoke) · Target: `worktree:qwen-colab-smoke`

**Delegated Prompt (verbatim):**

> Inspect app/src/lib/ and existing Vitest unit tests under app/src/. Add a concise Vitest edge-case test (or test file) for an existing pure utility in app/src/lib/, run 'cd app && npm run test:run' to verify all tests pass, and report the modified file and test count.

**Dispatch Status:** `completed (exit 1)`

---

**Harness tag:** `Qwen` · **Source:** Delegated prompt (`SA-101`)

### SA-101 · 2026-12-17 09:17 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` · Model: `colab/qwen3.5-35b-a3b-int4 (Colab A100 vLLM)` · Effort: `Default` · Role: Tier-0 Colab Qwen Builder (qwen-colab-smoke) · Target: `worktree:qwen-colab-smoke`

**Delegated Prompt (verbatim):**

> Inspect app/src/lib/ and existing Vitest unit tests under app/src/. Add a concise Vitest edge-case test (or test file) for an existing pure utility in app/src/lib/, run 'cd app && npm run test:run' to verify all tests pass, and report the modified file and test count.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `Qwen` · **Source:** Delegated prompt (`SA-181`)

### SA-181 · 2026-12-17 12:07 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` · Model: `colab/qwen3.5-35b-a3b-int4 (Colab A100 vLLM)` · Effort: `Default` · Role: Tier-0 Colab Qwen Builder (wake-smoke-test) · Target: `worktree:wake-smoke-test`

**Delegated Prompt (verbatim):**

> Reply with exactly: QWEN_AUTOWAKE_OK

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `Qwen` · **Source:** Delegated prompt (`SA-189`)

### SA-189 · 2026-12-17 12:33 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` · Model: `colab/qwen3.5-35b-a3b-int4 (Colab A100 vLLM)` · Effort: `Default` · Role: Tier-0 Colab Qwen Builder (p1-5-qwen-fix-images) · Target: `worktree:p1-5-qwen-fix-images`

**Delegated Prompt (verbatim):**

> Audit and fix mismatched product images in app/public/assets/products/ using app/scripts/fetch_unique_product_images.py and app/public/assets/products/.openverse-credits.json:
> 1) Inspect app/public/assets/products/.openverse-credits.json and app/src/modules/catalog/demo-catalog-expanded.ts. Identify every product whose Openverse image query/title poorly matches its actual product titleEn (for example: generic 1-word queries like 'brass', 'kurta', 'craft', or off-topic Openverse matches).
> 2) Improve app/scripts/fetch_unique_product_images.py with tighter, product-specific multi-word queries + strict title/tag relevance filtering (rejecting off-topic results like random portraits, unrelated buildings, or generic textures) and re-fetch ONLY the mismatched products (keeping unique URLs & hashes, 900x900 -hero.webp and -macro.webp, <= 80,000 bytes each).
> 3) Also write a concise manifest docs/benchmarks/image-audit-mismatches.md listing which products were replaced and any remaining products queued for Nano Banana once its 2h17m cooldown resets.
> 4) Verify: cd app && pnpm check:assets && pnpm lint && pnpm typecheck && pnpm test:run. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `worker_unavailable (exit 42 -> failover to OpenCode DeepSeek free)`

---

**Harness tag:** `Qwen` · **Source:** Delegated prompt (`SA-192`)

### SA-192 · 2026-12-17 13:03 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` · Model: `colab/qwen3.5-35b-a3b-int4 (Colab A100 vLLM)` · Effort: `Default` · Role: Tier-0 Colab Qwen Builder (p1-5-qwen-bd-delivery-test) · Target: `worktree:p1-5-qwen-bd-delivery-test`

**Delegated Prompt (verbatim):**

> Inspect app/src/lib/bd-delivery.ts and write comprehensive Vitest unit tests in app/src/lib/__tests__/bd-delivery.test.ts covering all BD delivery zones, free-shipping thresholds, second-seller discount, and edge cases. Run cd app && pnpm test:run -- src/lib/__tests__/bd-delivery.test.ts && pnpm lint && pnpm typecheck to verify. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `completed (exit 0)`
