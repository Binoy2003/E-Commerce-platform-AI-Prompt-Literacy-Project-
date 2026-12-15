# Prompts & AI Sessions Archive (Faculty Audit Trail)

This folder documents **every prompt given to AI agents** and **every exported AI session transcript** used to plan, build, test, benchmark, and optimize **Haat**.

## Folder Structure

| Path | Contents |
|---|---|
| [`PROMPTS_LOG.md`](./PROMPTS_LOG.md) | Chronological, **verbatim** log of every human prompt (no edits or paraphrasing), with timestamps, session IDs, AI model names, and outcomes |
| [`SUBAGENT_PROMPTS_LOG.md`](./SUBAGENT_PROMPTS_LOG.md) | Chronological, **verbatim** log of every prompt delegated to Antigravity sub-agents (`invoke_subagent`/`send_message`), OpenCode DeepSeek, and Cline CLI free agents (auto-recorded by hooks & runners, `P-021`/`P-022`) |
| [`templates.md`](./templates.md) | Reusable prompt templates engineered for Haat's multi-agent workflow (spec, clean-session QA, bug hunt, feature scouting, adversarial council, autoresearch, handoff) |
| [`sessions/`](./sessions/) | Human-readable Markdown transcripts of every AI session (`<YYYY-MM-DD>_<conversation-id>.md`) |
| [`sessions/raw/`](./sessions/raw/) | Untouched raw `.jsonl` session transcripts exported directly from the agent runtime for full authenticity |

## How Sessions Are Exported

Run after each session (or automatically during handoff):

```bash
python3 scripts/export_ai_session.py --latest
```

## Session Index

| Date | Session ID | Phase | Primary Models | Summary | Readable Transcript | Raw Log |
|---|---|---|---|---|---|---|
| 2026-12-15 | `173c116f-8fb8-4949-8778-48780cdc7275` | Phase 0 — Planning | Gemini 4 Neon (Medium / XHigh), Claude Opus 5.5 (High) | PDF conversion, market & autoresearch study, 17 planning docs, 7 skills, Git & Antigravity hooks, handoff & prompts setup | [`2026-12-15_173c116f-8fb8-4949-8778-48780cdc7275.md`](./sessions/2026-12-15_173c116f-8fb8-4949-8778-48780cdc7275.md) | [`raw/2026-12-15_173c116f-8fb8-4949-8778-48780cdc7275.jsonl`](./sessions/raw/2026-12-15_173c116f-8fb8-4949-8778-48780cdc7275.jsonl) |
