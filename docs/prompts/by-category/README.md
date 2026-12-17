# Delegated AI Prompts — Categorized Index

> **Auto-generated** by [`app/scripts/categorize_prompts.py`](../../../app/scripts/categorize_prompts.py) from [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md). Do not edit by hand — re-run the script (or log a prompt via `app/scripts/log-delegated-prompt.py`, which refreshes automatically).

This folder splits every delegated prompt (`SA-NNN`) recorded in the source log into one Markdown file per agent category. Every entry keeps its original ID, timestamp, harness, model, effort, role, target, dispatch status, and verbatim prompt text.

- **Total delegated prompts:** 174 (SA-001 – SA-173)
- **Generated:** 2026-12-17 11:26 (+06:00)
- **Source log (never modified here):** [`../SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md)

## Live counts per category

| Category | File | Entries | Entry IDs | Models |
|---|---|---:|---|---|
| OpenCode CLI / DeepSeek | [`opencode.md`](./opencode.md) | 6 | SA-128, SA-129, SA-130, SA-131, SA-132, SA-173 | `opencode/deepseek-v4.1-flash-free` |
| Qwen Colab (Tier-0) | [`qwen-colab.md`](./qwen-colab.md) | 2 | SA-100, SA-101 | `colab/qwen3.5-35b-a3b-int4` |
| Cline CLI (Tier-0B) | [`cline.md`](./cline.md) | 0 | — | — |
| Antigravity sub-agents | [`antigravity-subagents.md`](./antigravity-subagents.md) | 166 | SA-001, SA-002, SA-003, SA-004, SA-005, SA-006, SA-007, SA-008, … (+158 more) | `Gemini 4 Flash / Hydrogen Tiered High + Nano Banana`, `Gemini 4 Flash / Hydrogen Tiered High`, `Gemini 4 Pro / Hydrogen Tiered XHigh`, `gemini-4-hydrogen-medium`, `gemini-3.5-flash-lite`, `gemini-4-neon-xhigh` |
| **Total** | — | **174** | SA-001 – SA-173 | — |

## Category breakdown

### OpenCode CLI / DeepSeek — `opencode.md` (6)

Prompts delegated to the free OpenCode CLI worker (`opencode/deepseek-v4.1-flash-free`, Tier-0A). See [`opencode.md`](./opencode.md).

| Model | Entries |
|---|---:|
| `opencode/deepseek-v4.1-flash-free` | 6 |

### Qwen Colab (Tier-0) — `qwen-colab.md` (2)

Prompts delegated to Qwen3.5-35B-A3B served by vLLM on Colab A100 via the OpenCode CLI (Tier-0). See [`qwen-colab.md`](./qwen-colab.md).

| Model | Entries |
|---|---:|
| `colab/qwen3.5-35b-a3b-int4` | 2 |

### Cline CLI (Tier-0B) — `cline.md` (0)

Prompts delegated to the free Cline CLI agent. See [`cline.md`](./cline.md).

_No entries yet._

### Antigravity sub-agents — `antigravity-subagents.md` (166)

Prompts sent to Antigravity sub-agents via `invoke_subagent` and `send_message` (Orchestrator, Council seats, Photographers, Verifiers, QA Testers, Security Hunters, Feature Finders, replies). See [`antigravity-subagents.md`](./antigravity-subagents.md).

| Model | Entries |
|---|---:|
| `Gemini 4 Flash / Hydrogen Tiered High + Nano Banana` | 69 |
| `Gemini 4 Flash / Hydrogen Tiered High` | 47 |
| `Gemini 4 Pro / Hydrogen Tiered XHigh` | 40 |
| `gemini-4-hydrogen-medium` | 6 |
| `gemini-3.5-flash-lite` | 2 |
| `gemini-4-neon-xhigh` | 2 |

| Role | Entries |
|---|---:|
| subagent reply | 46 |
| subagent message | 45 |
| Council - Devil's Advocate | 2 |
| Council - Pragmatist | 2 |
| Council - Security Critic | 2 |
| Council - Systems Architect | 2 |
| Category Photographer - Festival Gifting | 1 |
| Category Photographer - Handloom | 1 |
| Category Photographer - Living | 1 |
| Category Photographer - Metal & Clay | 1 |
| Category Photographer - Regional Pantry | 1 |
| Chrome Visual Design Reviewer | 1 |
| Clean-Session Bug & Security Hunter | 1 |
| Clean-Session Higher-Model Verifier | 1 |
| Clean-Session QA Tester | 1 |
| Clean-Session QA Tester #2 | 1 |
| Clean-Session QA Tester #2 (P-025 Final) | 1 |
| Clean-Session QA Tester #3 | 1 |
| Clean-Session QA Tester (P-025 Assets) | 1 |
| Clean-Session Security Hunter #2 | 1 |
| Clean-Session Security Hunter #3 | 1 |
| Clean-Session Security Hunter #4 | 1 |
| Clean-Session Security Hunter (P-025 Assets) | 1 |
| Clean-Session Verifier #2 | 1 |
| Clean-Session Verifier #2 (P-025 Final) | 1 |
| Clean-Session Verifier #3 | 1 |
| Clean-Session Verifier (P-025 Assets) | 1 |
| Colab Browser Setup Helper | 1 |
| Different-Model Feature Finder Scout #1 | 1 |
| GitHub Device Auth Browser Helper | 1 |
| Hero Editorial Photographer | 1 |
| Jewelry Category Generator | 1 |
| Leather Category Generator | 1 |
| Logo Image Generator | 1 |
| Macro Photographer - Dhamrai Brass | 1 |
| Macro Photographer - Kantha Throw | 1 |
| Macro Photographer - Sundarbans Honey | 1 |
| Macro Photographer - Terracotta & Tea | 1 |
| Macro Texture Photographer - Jamdani | 1 |
| Macro Texture Photographer - Panjabi | 1 |
| Maker Photographer - Dhamrai Brass | 1 |
| Maker Story Photographer - Kantha | 1 |
| Maker Story Photographer - Loom | 1 |
| Pottery Category Generator | 1 |
| Product 1 Generator | 1 |
| Product 2 Generator | 1 |
| Product 3 Generator | 1 |
| Product 4 Generator | 1 |
| Product 5 Generator | 1 |
| Product 6 Generator | 1 |
| Product Img 01 | 1 |
| Product Img 02 | 1 |
| Product Img 03 | 1 |
| Product Img 04 | 1 |
| Product Img 05 | 1 |
| Product Img 06 | 1 |
| Product Img 07 | 1 |
| Product Img 08 | 1 |
| Product Img 09 | 1 |
| Product Img 10 | 1 |
| Product Img 11 | 1 |
| Product Img 12 | 1 |
| Product Img 13 | 1 |
| Product Img 14 | 1 |
| Product Img 15 | 1 |
| Product Img 16 | 1 |
| Product Photographer - Dhamrai Brass | 1 |
| Product Photographer - Jamdani | 1 |
| Product Photographer - Kantha Throw | 1 |
| Product Photographer - Panjabi | 1 |
| Product Photographer - Sundarbans Honey | 1 |
| Product Photographer - Sylhet Tea | 1 |
| Tier-1 Builder Lite (BD Geo & Tests) | 1 |

## Regenerating

```bash
python3 app/scripts/categorize_prompts.py
```

`app/scripts/log-delegated-prompt.py` (used by the Antigravity `PostToolUse` hook `.agents/hooks/log-subagent-prompt.py` and by the OpenCode / Qwen-Colab / Cline runners) calls this script automatically after appending each new `SA-NNN` entry.

---

_Category files in this folder:_ [`opencode.md`](./opencode.md) · [`qwen-colab.md`](./qwen-colab.md) · [`cline.md`](./cline.md) · [`antigravity-subagents.md`](./antigravity-subagents.md)
