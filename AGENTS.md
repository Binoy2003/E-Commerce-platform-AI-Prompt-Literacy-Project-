# AGENTS.md — Mandatory Rules for Every AI Agent & Model

*(Thin root auto-loader required by Antigravity / Codex. All project Markdown docs live in [`docs/`](./docs/README.md); all coding & deployment files live in `app/`.)*

## 0. Folder Discipline (`P-016`) & Skill-First Rule (`P-020`)
- **Skill-First Mandate (`P-020`):** Whenever you pick up ANY new task, **FIRST check all available skills** (workspace `.agents/skills/`, global/installed skills, Marketplace plugins like **Superpowers** `antigravity-plugins-partners/plugin/superpowers`). If a proper skill exists for the task, read its `SKILL.md` and follow it instead of improvising.
- Put **ALL Markdown documents** inside [`docs/`](./docs/README.md) (`plan/`, `trackers/`, `agents/`, `prompts/`, `autoresearch/`, `security/`, `decisions/`, `handoffs/`, `proposals/`, `benchmarks/`). Keep root clean (only `README.md`, `AGENTS.md`, `GEMINI.md`, `CLAUDE.md` stay at root for automatic tool discovery).
- Put **ALL application code, scripts, Dockerfiles, and deployment configs** inside `app/` (zero `.md` files inside `app/`).

## 1. Log Every Human & Sub-Agent Prompt Verbatim (Non-Negotiable)
1. Append every human prompt **verbatim** to [`docs/prompts/PROMPTS_LOG.md`](./docs/prompts/PROMPTS_LOG.md) at turn start and fill in its 1–3 line **Outcome** at turn end using a unique placeholder (`L-001`). Automation (OpenCode / Cline / Qwen / Antigravity): `python3 app/scripts/log-human-prompt.py --harness ... --model ... --effort ... --session ... --prompt ... --outcome ...` (uses `fcntl.flock`, auto-refreshes [`docs/prompts/by-category/`](./docs/prompts/by-category/README.md); see [`docs/prompts/PROMPT_LOGGING_RULE.md`](./docs/prompts/PROMPT_LOGGING_RULE.md), `opencode.json`, `.clinerules`).
2. Save **EVERY prompt delegated to ANY sub-agent or external CLI agent** (Antigravity `invoke_subagent`/`send_message`, OpenCode DeepSeek, Qwen Colab, Cline CLI) verbatim to [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](./docs/prompts/SUBAGENT_PROMPTS_LOG.md) (`P-021`, `P-022` — automated via `.agents/hooks/log-subagent-prompt.py` and `app/scripts/log-delegated-prompt.py`, both `fcntl.flock`-locked). `app/scripts/categorize_prompts.py` parses **both** logs into `by-category/{opencode,qwen-colab,cline,antigravity}.md` with human + delegated sections.
3. Export full session transcripts via `python3 app/scripts/export_ai_session.py --latest` into `docs/prompts/sessions/`.

## 2. Multi-Agent Orchestration & 5-Tier Model Routing
Full spec: [`docs/plan/17-multi-agent-orchestration.md`](./docs/plan/17-multi-agent-orchestration.md) · Roster: [`docs/agents/README.md`](./docs/agents/README.md) · Cold-start: [`docs/trackers/BOOT.md`](./docs/trackers/BOOT.md).
- **Gemini Neon** is Main Orchestrator. **Free-First Model Routing (`P-029`, `P-063`, `P-070`, `P-090`, `P-091`):** Route **1st → free OpenCode DeepSeek** (`opencode/deepseek-v4.1-flash-free` via `app/scripts/run-opencode-deepseek.sh`), **2nd → free Cline CLI** (`app/scripts/run-cline-free.sh`), **3rd → Colab Qwen** (`Qwen3.5-35B-A3B-GPTQ-Int4` via `app/scripts/run-opencode-qwen-colab.sh`, auto-waking via `wake-qwen-colab.mjs` on `exit 42`, [`docs/plan/27-colab-qwen4-worker.md`](./docs/plan/27-colab-qwen4-worker.md)), and **4th → Antigravity lower models** (`flash_lite`/`flash`) on `exit 42` limit failover. **ALL higher-standard final evaluations/checks** MUST use **Antigravity higher/capable models** (`pro`/frontier).
- **Clean-session sub-agents** (NEVER reuse builder context): **Tester** (`docs/agents/07-tester-qa.md`), **Bug Finder** (`docs/agents/08-bug-finder-security.md`), and **different-model New Feature Finder** (`docs/agents/09-feature-finder.md`).
- **Parallel tasks = separate branches.** Merge to `main` ONLY after lint + typecheck + build + Higher-Model Verifier + Clean-Session Tester + Clean-Session Bug Finder (0 P0/P1).
- **Strict Token-Saver & Qwen-First Mode (`P-033`, `P-063`, ACTIVE):** Do **NOT** spend Antigravity tokens on coding, scaffolding, refactoring, i18n, seed, test, script, or doc-writing work that Qwen can do. Offload ALL such jobs FIRST to `run-opencode-qwen-colab.sh` (`BypassSandbox: true`, falling back to `run-opencode-deepseek.sh` → `run-cline-free.sh` only on `exit 42`). Keep Antigravity strictly for lean orchestration, user replies, and final merge-gate verification: bounded `StartLine`/`EndLine` reads, terse responses, zero redundant re-reads, and one 3-agent clean-session gate per feature/PR.

## 3. Zero-Guessing + Adversarial Council ("No Yes Guys")
- **Never guess.** Ask the human first on any ambiguity.
- Only if the human cannot decide or delegates it, convene the 4-seat Adversarial Council (`.agents/skills/adversarial-council/SKILL.md`, [`docs/agents/12-adversarial-council.md`](./docs/agents/12-adversarial-council.md)) and record verdict + dissent in `docs/decisions/DEC-NNN.md`.

## 4. Continuity, Mistake Memory, Git Identity & Hooks
- Before stopping or hitting a session limit, **commit on your branch** (`wip(handoff): <summary> [push]`) and update [`docs/trackers/HANDOFF.md`](./docs/trackers/HANDOFF.md), [`docs/trackers/STATUS.md`](./docs/trackers/STATUS.md), [`docs/trackers/TODO.md`](./docs/trackers/TODO.md), and [`docs/trackers/REMAINING.md`](./docs/trackers/REMAINING.md).
- Whenever ANY bug, hook failure, doc drift, or mistake occurs, append an `L-NNN` entry to [`docs/trackers/LESSONS_LEARNED.md`](./docs/trackers/LESSONS_LEARNED.md) immediately.
- Git config (`./app/scripts/setup-git.sh`): `ShahriarHasan <shahriarhasantasin85@gmail.com>`, `.githooks/{pre-commit,post-commit}` (secret guard + auto-push every 3 commits), `.agents/hooks.json` (`SessionStart`, `PreInvocation`, `PreToolUse`, `Stop`).

## 5. Engineering, Brand & Portability Rules
- Strict TypeScript (`app/`), Zod validation, `import "server-only"`, **ADR-008** unified Postgres 16 + Auth.js v5 + RLS (`db.asUser()` + column guards), 100% pull-and-run Docker & \$0 free-tier cloud parity.
- Strictly follow [`docs/trackers/BRAND_ASSETS.md`](./docs/trackers/BRAND_ASSETS.md) & [`docs/plan/22-visual-media-market-research.md`](./docs/plan/22-visual-media-market-research.md): **zero generic AI design**, CSS tokens only, human approval on the **Phase 1.5 Pre-Frontend Visual Demo** before building full frontend.
- Workspace skills live in `.agents/skills/`: `log-ai-session`, `orchestrator-workflow`, `adversarial-council`, `session-handoff`, `autoresearch-loop`, `benchmark-runner`, `design-review`.
