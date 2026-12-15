# 27 — Tier-0 Colab Worker: Qwen4-35B-A3B on A100 80 GB (P-029)

**Goal:** save Antigravity tokens. Qwen4-35B-A3B on the user's Colab A100 80 GB does the builder work. Antigravity models only **orchestrate** (write tasks) and **verify** (lint, typecheck, build, Higher-Model Verifier, clean-session Tester and Bug Finder).

```mermaid
flowchart LR
  AG["Antigravity orchestrator"] -->|"task prompt"| SH["run-opencode-qwen-colab.sh"]
  SH --> OC["OpenCode CLI (laptop)"]
  OC -->|"HTTPS + API key"| CF["Cloudflare quick tunnel"]
  CF --> V["vLLM on Colab A100 80GB<br/>Qwen4-35B-A3B FP8 + MTP"]
  OC -->|"edits worktree"| WT["git worktree"]
  WT --> VER["Antigravity verifier gates"]
```

## Files
| File | Purpose |
|---|---|
| `app/scripts/colab/qwen4_vllm_server.py` | Paste into one Colab cell. Installs vLLM and cloudflared, keeps a one-time weight copy in Drive (`MyDrive/haat-models/`, loaded via local SSD), steps down the context ladder (1M → 512K → 256K → 128K) and the KV-cache ladder (fp8 → auto), turns on MTP speculative decoding, then prints the URL and key |
| `app/scripts/run-opencode-qwen-colab.sh` | Tier-0 runner (same interface as `run-opencode-deepseek.sh`). Returns **exit 42** when the Colab worker is down, which fails over to DeepSeek, then Cline, then Antigravity flash |
| `app/scripts/qwen-colab-check.py` | Speed and quality harness: decode tok/s, TTFT, long-context needle and prefill, tool-call validity, 6 coding tasks with hidden tests. Writes `docs/benchmarks/qwen-colab/<label>.json` |
| `app/.env.qwen-colab` | **Git-ignored.** Holds the 4 lines printed by the Colab cell. The URL changes on every Colab restart |

## Quantization ladder (user rule: go as low as possible until output quality degrades)
1. **FP8 (default, baseline):** official `Qwen/Qwen4-35B-A3B-FP8`. Fits on 80 GB with room left for a long context. The A100 has no native FP8 compute, so vLLM uses weight-only FP8 kernels.
2. **Int4 (AWQ/GPTQ):** set the `QWEN_QUANT=int4` and `QWEN_INT4_REPO=<repo>` secrets, restart, then run
   `python3 app/scripts/qwen-colab-check.py --label int4 --compare docs/benchmarks/qwen-colab/fp8.json`.
   Adopt int4 **only** if the verdict says `ADOPT int4`: code pass-rate within 1 task of FP8, needle and tool-call still pass, and faster. MoE 4-bit quants often degrade on agentic coding even when general benchmarks look fine.
3. Never go below 4-bit for builder work.

## Session runbook
1. Colab: A100 + High-RAM runtime, then paste and run `qwen4_vllm_server.py`. Keep the tab open.
2. Laptop: copy the printed lines into `app/.env.qwen-colab`. Install OpenCode if `opencode` isn't on `PATH`.
3. First time only: `python3 app/scripts/qwen-colab-check.py --label fp8` for the baseline speed and quality.
4. Orchestrator dispatches: `./app/scripts/run-opencode-qwen-colab.sh <worktree> "<task>"`. Antigravity's sandbox has no network, so this command needs network approval.
5. **Stop the Colab runtime when done.** An A100 burns about 11–13 compute units per hour whether it's idle or busy (200 units ≈ 15–18 h).

## Known unknowns (record the real numbers after the first run)
- Whether the full 1M context fits on 80 GB with FP8 KV on Ampere. The ladder finds the largest that fits automatically.
- vLLM tool and reasoning parser names for Qwen4. The cell detects them (`qwen4` → `qwen3_coder` → `hermes`) and they can be overridden with the `QWEN_TOOL_PARSER` / `QWEN_REASONING_PARSER` secrets.
- Real tok/s. Pre-run estimates for a single stream on an A100 80 GB with FP8 and MTP: about 120–200 tok/s decode on short prompts, about 50–100 tok/s near a very long context. Prefilling a ~1M-token prompt can take minutes.
- Colab terms of use and session limits for tunneled servers. Check the Colab FAQ for your plan.
