# Qwen on Colab A100 Prompts

> **Auto-generated** by [`app/scripts/categorize_prompts.py`](../../../app/scripts/categorize_prompts.py) from [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md). Do not edit by hand — re-run the script (or log a prompt via `app/scripts/log-delegated-prompt.py`, which refreshes automatically).
>
> Prompts delegated to Qwen3.5-35B-A3B served by vLLM on Colab A100 via the OpenCode CLI (Tier-0).

- **Category:** Qwen Colab (Tier-0)
- **Entries in this file:** 2
- **Entry IDs:** SA-100 – SA-101
- **Share of all delegated prompts:** 2 / 132
- **Generated:** 2026-12-17 10:29 (+06:00)
- **Index:** [`README.md`](./README.md) · **Source log:** [`../SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md)

## Summary

**Total entries: 2** (SA-100 – SA-101)

| Model | Entries |
|---|---:|
| `colab/qwen3.5-35b-a3b-int4` | 2 |

### Counts by harness

| Harness | Entries |
|---|---:|
| `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` | 2 |

### Counts by effort

| Effort | Entries |
|---|---:|
| `Default` | 2 |

### Counts by dispatch status

| Status | Entries |
|---|---:|
| `completed (exit 0)` | 1 |
| `completed (exit 1)` | 1 |

## Entries

_Each entry below reproduces the original `SA-NNN` header (ID, timestamp, harness, model, effort, role, target), the verbatim blockquoted prompt, and the dispatch status exactly as recorded in the source log._

---

### SA-100 · 2026-12-17 09:11 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` · Model: `colab/qwen3.5-35b-a3b-int4 (Qwen4-35B-A3B on Colab A100 80GB)` · Effort: `Default` · Role: Tier-0 Colab Qwen Builder (qwen-colab-smoke) · Target: `worktree:qwen-colab-smoke`

**Delegated Prompt (verbatim):**

> Inspect app/src/lib/ and existing Vitest unit tests under app/src/. Add a concise Vitest edge-case test (or test file) for an existing pure utility in app/src/lib/, run 'cd app && npm run test:run' to verify all tests pass, and report the modified file and test count.

**Dispatch Status:** `completed (exit 1)`

---

### SA-101 · 2026-12-17 09:17 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` · Model: `colab/qwen3.5-35b-a3b-int4 (Colab A100 vLLM)` · Effort: `Default` · Role: Tier-0 Colab Qwen Builder (qwen-colab-smoke) · Target: `worktree:qwen-colab-smoke`

**Delegated Prompt (verbatim):**

> Inspect app/src/lib/ and existing Vitest unit tests under app/src/. Add a concise Vitest edge-case test (or test file) for an existing pure utility in app/src/lib/, run 'cd app && npm run test:run' to verify all tests pass, and report the modified file and test count.

**Dispatch Status:** `completed (exit 0)`
