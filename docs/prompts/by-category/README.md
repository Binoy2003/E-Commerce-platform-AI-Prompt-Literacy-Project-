# AI Prompts — Categorized Index

> **Auto-generated** by [`app/scripts/categorize_prompts.py`](../../../app/scripts/categorize_prompts.py) from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md) (human prompts) and [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md) (delegated prompts). Do not edit by hand — re-run the script (or log a prompt via `app/scripts/log-human-prompt.py` / `app/scripts/log-delegated-prompt.py`, which refresh automatically).

This folder splits every recorded prompt — human main-harness prompts (`P-NNN`) and delegated sub-agent / CLI worker prompts (`SA-NNN`) — into one Markdown file per harness category, with clear Human and Delegated sections and counts. Every entry keeps its original header fields and verbatim prompt text.

- **Total prompts:** 453 (168 human `P-NNN` + 285 delegated `SA-NNN`)
- **Human prompt IDs:** P-001 – P-167 · **Delegated prompt IDs:** SA-001 – SA-284
- **Generated:** 2026-12-21 11:20 (+06:00)
- **Source logs (never modified here):** [`../PROMPTS_LOG.md`](../PROMPTS_LOG.md) · [`../SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md)

## Live counts per category

| Category | Harness tag | File | Human | Delegated | Total | Entry IDs | Models |
|---|---|---|---:|---:|---:|---|---|
| OpenCode | `OpenCode` | [`opencode.md`](./opencode.md) | 17 | 27 | 44 | P-109 – P-135 (P) · SA-128 – SA-284 (SA) | `bifrost/tokenrouter/deepseek/deepseek-v4.1-flash-1214-free`, `opencode/deepseek-v4.1-flash-free`, `mimo-v2.6-flash-free`, `opencode/mimo-v2.6-flash-free`, `tokenrouter/deepseek/deepseek-v4.1-flash-1214-free`, `DeepSeek V4.1 Flash 1214 Free (Bifrost)`, `deepseek-v4.1-flash-free`, `DeepSeek V4.1 Flash 1214 Free`, `deepseek-v4.1-flash-1214-free`, `deepseek/deepseek-v4.1-flash-1214-free`, `opencode/hy4-flash-free` |
| Qwen Colab (Tier-0) | `Qwen` | [`qwen-colab.md`](./qwen-colab.md) | 0 | 12 | 12 | — (P) · SA-100 – SA-229 (SA) | `colab/qwen3.5-35b-a3b-int4` |
| Cline (Tier-0B) | `Cline` | [`cline.md`](./cline.md) | 0 | 2 | 2 | — (P) · SA-182 – SA-202 (SA) | `cline-default-free` |
| Antigravity (human + sub-agents) | `Antigravity` | [`antigravity.md`](./antigravity.md) | 151 | 244 | 395 | P-001 – P-167 (P) · SA-001 – SA-283 (SA) | `Gemini 4 Flash / Hydrogen Tiered High`, `Gemini 4 Flash / Hydrogen Tiered High + Nano Banana`, `Gemini 4 Pro / Hydrogen Tiered XHigh`, `Gemini 4 Hydrogen (Medium)`, `gemini-helium`, `gemini-4-neon-xhigh`, `gemini-neon`, `Gemini Helium`, `gemini-4-hydrogen-medium`, `gemini-helium-tiered-xhigh`, `claude-opus-5-5-high`, `gemini-3.5-flash-lite`, `Gemini 4 Neon (High)`, `Gemini 4 Neon (Medium)`, `gemini-4-neon-medium` |
| **Total** | — | — | **168** | **285** | **453** | P-001 – P-167 (P) · SA-001 – SA-284 (SA) | — |

## Category breakdown

### OpenCode — `opencode.md` (44 total: 17 human + 27 delegated)

All prompts for the OpenCode harness — human main-harness prompts (`P-NNN`) and delegated worker prompts (`SA-NNN`, `opencode/deepseek-v4.1-flash-free`, Tier-0A). See [`opencode.md`](./opencode.md).

| Source | Entries | Entry IDs |
|---|---:|---|
| Human prompts (`P-NNN`) | 17 | P-109, P-110, P-111, P-114, P-117, P-120, P-121, P-123, … (+9 more) |
| Delegated prompts (`SA-NNN`) | 27 | SA-128, SA-129, SA-130, SA-131, SA-132, SA-173, SA-174, SA-179, … (+19 more) |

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

### Qwen Colab (Tier-0) — `qwen-colab.md` (12 total: 0 human + 12 delegated)

All prompts for the Qwen harness — Qwen3.5-35B-A3B served by vLLM on Colab A100 via the OpenCode CLI (human + delegated). See [`qwen-colab.md`](./qwen-colab.md).

| Source | Entries | Entry IDs |
|---|---:|---|
| Human prompts (`P-NNN`) | 0 | — |
| Delegated prompts (`SA-NNN`) | 12 | SA-100, SA-101, SA-181, SA-189, SA-192, SA-199, SA-200, SA-203, … (+4 more) |

| Model | Entries |
|---|---:|
| `colab/qwen3.5-35b-a3b-int4` | 12 |

### Cline (Tier-0B) — `cline.md` (2 total: 0 human + 2 delegated)

All prompts for the Cline harness — human main-harness prompts and delegated free Cline CLI worker prompts (Tier-0B). See [`cline.md`](./cline.md).

| Source | Entries | Entry IDs |
|---|---:|---|
| Human prompts (`P-NNN`) | 0 | — |
| Delegated prompts (`SA-NNN`) | 2 | SA-182, SA-202 |

| Model | Entries |
|---|---:|
| `cline-default-free` | 2 |

### Antigravity (human + sub-agents) — `antigravity.md` (395 total: 151 human + 244 delegated)

All prompts for the Antigravity harness — human main-harness prompts (`P-NNN`) plus sub-agent prompts sent via `invoke_subagent` and `send_message` (`SA-NNN`: Orchestrator, Council seats, Photographers, Verifiers, QA Testers, Security Hunters, Feature Finders, replies). See [`antigravity.md`](./antigravity.md).

| Source | Entries | Entry IDs |
|---|---:|---|
| Human prompts (`P-NNN`) | 151 | P-001, P-002, P-003, P-004, P-005, P-006, P-007, P-008, … (+143 more) |
| Delegated prompts (`SA-NNN`) | 244 | SA-001, SA-002, SA-003, SA-004, SA-005, SA-006, SA-007, SA-008, … (+236 more) |

| Model | Entries |
|---|---:|
| `Gemini 4 Flash / Hydrogen Tiered High` | 84 |
| `Gemini 4 Flash / Hydrogen Tiered High + Nano Banana` | 70 |
| `Gemini 4 Pro / Hydrogen Tiered XHigh` | 64 |
| `Gemini 4 Hydrogen (Medium)` | 60 |
| `gemini-helium` | 28 |
| `gemini-4-neon-xhigh` | 26 |
| `gemini-neon` | 15 |
| `Gemini Helium` | 14 |
| `gemini-4-hydrogen-medium` | 11 |
| `gemini-helium-tiered-xhigh` | 11 |
| `claude-opus-5-5-high` | 7 |
| `gemini-3.5-flash-lite` | 2 |
| `Gemini 4 Neon (High)` | 1 |
| `Gemini 4 Neon (Medium)` | 1 |
| `gemini-4-neon-medium` | 1 |

| Role (delegated) | Entries |
|---|---:|
| subagent message | 88 |
| subagent reply | 46 |
| Council - Devil's Advocate | 2 |
| Council - Pragmatist | 2 |
| Council - Security Critic | 2 |
| Council - Systems Architect | 2 |
| Category Photographer - Festival Gifting | 1 |
| Category Photographer - Handloom | 1 |
| Category Photographer - Living | 1 |
| Category Photographer - Metal & Clay | 1 |
| Category Photographer - Regional Pantry | 1 |
| Checkout Bag Catalog Fixer | 1 |
| Chrome Visual Design Reviewer | 1 |
| Clean-Session Bug & Security Hunter | 1 |
| Clean-Session Bug Finder | 1 |
| Clean-Session Bug Finder & Verifier | 1 |
| Clean-Session Bug Finder R2 | 1 |
| Clean-Session Bug Finder R3 | 1 |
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
| Clean-Session Tester QA | 1 |
| Clean-Session Tester QA R2 | 1 |
| Clean-Session Tester QA R3 | 1 |
| Clean-Session Verifier #2 | 1 |
| Clean-Session Verifier #2 (P-025 Final) | 1 |
| Clean-Session Verifier #3 | 1 |
| Clean-Session Verifier & Bug Finder R2 | 1 |
| Clean-Session Verifier & Bug Finder R3 | 1 |
| Clean-Session Verifier & Bug Finder R4 | 1 |
| Clean-Session Verifier (P-025 Assets) | 1 |
| Colab Browser Setup Helper | 1 |
| Colab Qwen Auto-Waker | 1 |
| Different-Model Feature Finder Scout #1 | 1 |
| Drive & Colab Inspector | 1 |
| EGM Goldfish Ad Market Auditor | 1 |
| EGM Goldfish Auth & Header Auditor | 1 |
| Feature & Gap Finder | 1 |
| GitHub Device Auth Browser Helper | 1 |
| Hero Editorial Photographer | 1 |
| Jewelry Category Generator | 1 |
| Lazy Loading Builder | 1 |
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
| Multi-Variant Catalog Builder | 1 |
| Nano Banana Quota Probe | 1 |
| P2-03 R2 Verifier & Bug Finder | 1 |
| P2-03 R3 Verifier | 1 |
| P2-03 Verifier & Bug Finder | 1 |
| P2-05/P3-11 R2 Verifier | 1 |
| P2-05/P3-11 Surgical Fixer | 1 |
| P2-05/P3-11 Verifier & Bug Finder | 1 |
| P3-03 Surgical Fixer | 1 |
| P3-06 R2 Verifier | 1 |
| P3-06 Verifier & Bug Finder | 1 |
| P3-13 R2 Verifier | 1 |
| P3-13 Verifier & Bug Finder | 1 |
| Pottery Category Generator | 1 |
| Product 1 Generator | 1 |
| Product 2 Generator | 1 |
| Product 3 Generator | 1 |
| Product 4 Generator | 1 |
| Product 5 Generator | 1 |
| Product 6 Generator | 1 |
| Product Image Mismatch Auditor | 1 |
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
| RLS and API Security Fixer | 1 |
| Smooth Scroll Builder | 1 |
| Tier-1 Builder Lite (BD Geo & Tests) | 1 |
| UX Goldfish Ads & Dashboards Auditor | 1 |
| UX Goldfish Storefront Auditor | 1 |

## Regenerating

```bash
python3 app/scripts/categorize_prompts.py
```

`app/scripts/log-delegated-prompt.py` and `app/scripts/log-human-prompt.py` call this script automatically after appending each new `SA-NNN` / `P-NNN` entry. The Antigravity `PostToolUse` hook `.agents/hooks/log-subagent-prompt.py` and the OpenCode / Qwen-Colab / Cline runners use `log-delegated-prompt.py`; direct OpenCode / Cline / Qwen main-harness sessions use `log-human-prompt.py` (configured in `opencode.json` and `.clinerules`).

---

_Category files in this folder:_ [`opencode.md`](./opencode.md) · [`qwen-colab.md`](./qwen-colab.md) · [`cline.md`](./cline.md) · [`antigravity.md`](./antigravity.md)
