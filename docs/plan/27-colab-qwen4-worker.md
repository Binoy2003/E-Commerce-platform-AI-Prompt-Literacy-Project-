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
1. **Colab (manual or via `colab-mcp`):** A100 + High-RAM runtime, then run `app/scripts/colab/qwen4_vllm_server.py` (auto-unassigns runtime after `QWEN_IDLE_TIMEOUT_S=900`s / 15m idle once Drive backup completes).
2. **40 GB vs 80 GB A100:** `Qwen/Qwen4-35B-A3B-FP8` is **56.03 GiB** (requires 80 GB A100). On **40 GB A100**, set `QWEN_QUANT=int4`, `QWEN_INT4_REPO=Qwen/Qwen3.5-35B-A3B-GPTQ-Int4` (**22.74 GiB**), `QWEN_SERVED_NAME=qwen3.5-35b-a3b-int4`, `QWEN_CTX_LADDER=262144,131072,65536,32768`.
3. **Laptop:** copy the 4 printed `QWEN_COLAB_*` lines into `app/.env.qwen-colab` (git-ignored).
4. **Benchmark:** `python3 app/scripts/qwen-colab-check.py --label int4-40gb`.
5. **Orchestrator dispatches:** `./app/scripts/run-opencode-qwen-colab.sh <worktree> "<task>"` (`BypassSandbox: true` in Antigravity; uses `--standalone` so OpenCode v2.5.1 loads `OPENCODE_CONFIG`, and auto-logs to `docs/prompts/SUBAGENT_PROMPTS_LOG.md`).

## Verified 40 GB A100 numbers (`docs/benchmarks/qwen-colab/int4-40gb.json`)
- **Hardware:** `NVIDIA A100-SXM4-40GB` (40 GiB VRAM, 83 GiB RAM), `vllm 0.35.0`, `ctx=262,144`, `kv=auto`, `mtp=2`, `tool-call-parser=qwen3_coder`.
- **Throughput & quality:** `240.8 tok/s` decode, `1.26s` TTFT, `tool_call_ok: True`, `116,887`-token needle PASS (`6,237.7 tok/s` prefill), `10/12` coding tasks passed.
- **Real project task (`SA-101`):** `run-opencode-qwen-colab.sh` added 22 Vitest edge-case tests to `app/src/lib/__tests__/format.test.ts` (`37 passed, 7 skipped`).
