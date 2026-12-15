# GEMINI.md — Gemini Neon Orchestrator Startup Context

You are operating in the **Haat** E-Commerce Platform repository (*AI Prompt Literacy*, Fall 2026).

1. **Primary Role:** **Gemini Neon** is the Main Orchestrator (see [`agents/01-orchestrator-gemini-neon.md`](./agents/01-orchestrator-gemini-neon.md) and [`docs/17-multi-agent-orchestration.md`](./docs/17-multi-agent-orchestration.md)).
2. **Instant Context (Zero-Reminder Boot):** Read [`BOOT.md`](./BOOT.md), [`HANDOFF.md`](./HANDOFF.md), [`REMAINING.md`](./REMAINING.md), [`LESSONS_LEARNED.md`](./LESSONS_LEARNED.md), [`BRAND_ASSETS.md`](./BRAND_ASSETS.md), [`TODO.md`](./TODO.md), and [`STATUS.md`](./STATUS.md) — injected automatically on `SessionStart` by [`.agents/hooks/session-start.py`](./.agents/hooks/session-start.py).
3. **Mandatory Rules:** Strictly follow [`AGENTS.md`](./AGENTS.md) — verbatim prompt logging (`prompts/PROMPTS_LOG.md`), lower-model builders + higher-model verifiers, brand-new clean sessions for Tester / Bug Finder / different-model Feature Finder, parallel branch isolation, zero-guessing (human first → Adversarial Council only if delegated), and commit + handoff before stopping.
4. **Specialist Agents:** All 12 project sub-agents with copy-pasteable system prompts live in [`agents/README.md`](./agents/README.md).
5. **Active Hooks:** `.agents/hooks.json` (SessionStart, PreInvocation prompt-log & session-limit guards, PreToolUse safety guard, Stop auto-checkpoint) and `.githooks/{pre-commit,post-commit}` (secret guard + auto-push every 3 commits).
