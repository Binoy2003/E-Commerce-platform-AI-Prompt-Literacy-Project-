# Qwen (Colab A100) Prompts (Human + Delegated)

> **Auto-generated** by [`app/scripts/categorize_prompts.py`](../../../app/scripts/categorize_prompts.py) from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md) (human prompts) and [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md) (delegated prompts). Do not edit by hand — re-run the script (or log a prompt via `app/scripts/log-human-prompt.py` / `app/scripts/log-delegated-prompt.py`, which refresh automatically).
>
> All prompts for the Qwen harness — Qwen3.5-35B-A3B served by vLLM on Colab A100 via the OpenCode CLI (human + delegated).

- **Category:** Qwen Colab (Tier-0)
- **Harness tag:** `Qwen`
- **Entries in this file:** 3
- **Human prompts (`P-NNN`):** 0
- **Delegated prompts (`SA-NNN`):** 3
- **Entry IDs:** — (human) · SA-100 – SA-181 (delegated)
- **Share of all prompts:** 3 / 263
- **Generated:** 2026-12-17 12:12 (+06:00)
- **Index:** [`README.md`](./README.md) · **Source logs:** [`../PROMPTS_LOG.md`](../PROMPTS_LOG.md) · [`../SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md)

## Summary

**Total entries: 3** — 0 human (`P-NNN`) + 3 delegated (`SA-NNN`)

### Counts by source

| Source | Entries |
|---|---:|
| Human prompts (`P-NNN`, `PROMPTS_LOG.md`) | 0 |
| Delegated prompts (`SA-NNN`, `SUBAGENT_PROMPTS_LOG.md`) | 3 |

### Counts by model

| Model | Entries |
|---|---:|
| `colab/qwen3.5-35b-a3b-int4` | 3 |

### Counts by harness tag

| Harness tag | Entries |
|---|---:|
| `Qwen` | 3 |

### Counts by harness

| Harness | Entries |
|---|---:|
| `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` | 3 |

### Counts by effort

| Effort | Entries |
|---|---:|
| `Default` | 3 |

### Counts by status

| Status | Entries |
|---|---:|
| `completed (exit 0)` | 2 |
| `completed (exit 1)` | 1 |

## Human Prompts (`P-NNN`) — 0

_Main-harness user prompts copied verbatim from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md). Each entry preserves its original `P-NNN` header and verbatim prompt/outcome._

_No human prompts recorded for this harness yet._

## Delegated Prompts (`SA-NNN`) — 3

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
