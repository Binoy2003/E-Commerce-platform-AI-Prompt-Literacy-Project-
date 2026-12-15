---
name: session-handoff
description: Use before a session limit ends, before pausing/stopping work, when switching AI models/agents, or at the start of a fresh session to resume work seamlessly. Guarantees a git commit, updated HANDOFF.md and STATUS.md, archived handoff snapshot, and exported session transcript so zero progress is lost across models.
---

# session-handoff

Full protocol: `docs/17-multi-agent-orchestration.md` §6–7.

## When starting or resuming a session (any AI model/agent)

1. Read `HANDOFF.md`, `STATUS.md`, and `AGENTS.md` first (usually injected automatically by `.agents/hooks/session-start.py`).
2. Run `git status` and `git log -n 5 --oneline` to verify the actual repository state matches `HANDOFF.md`.
3. Log the user's new prompt verbatim to `prompts/PROMPTS_LOG.md` (`log-ai-session` skill).
4. Continue directly from the **"Exact Next Steps"** section in `HANDOFF.md` — do NOT redo completed work.

## Before stopping or when approaching a session limit

Trigger this checklist whenever:
- The `PreInvocation` session-limit guard warns you, OR
- You finish a milestone/turn, OR
- You are about to hand work to another agent/model or pause for human input.

### Mandatory 6-Step Handoff Checklist

1. **Check workspace cleanliness:** run `git status --short` and `git diff --stat`. Ensure no syntax-broken half-edits or secrets are left in tracked files.
2. **Update `HANDOFF.md`** with:
   - Timestamp, session ID, model name, active branch, and latest commit hash
   - **Completed since last handoff** (files created/modified + requirement IDs)
   - **In progress / partially done** (exact files, functions, remaining TODOs)
   - **Verification state** (exact tests/commands run and pass/fail results)
   - **Blockers / open questions awaiting human**
   - **Exact Next Steps** (numbered, copy-pasteable commands and file paths for the next agent/model)
3. **Update `STATUS.md`** (phase status, active branches, merge-gate checklist).
4. **Update `prompts/PROMPTS_LOG.md`** with the turn's outcome.
5. **Archive snapshot & export transcript** (at end of session):
   - Copy `HANDOFF.md` to `docs/handoffs/<YYYY-MM-DD>_<short-session-id>.md` (adjusting root relative links `./` → `../../` for the subfolder).
   - Run `python3 scripts/export_ai_session.py --latest`.
6. **Commit (and trigger auto-push):**
   - Stage all intentional files and commit on the active branch:
     - If work is a clean milestone: `docs|feat|fix(<scope>): <summary> [push]`
     - If stopping mid-task before session limit: `wip(handoff): <summary of exact stop point> [push]`
   - The `.githooks/post-commit` hook will automatically push to `origin` when `[push]` / `handoff` is present (or every 3 commits).

## Emergency failsafe

If a hard `MAX_INVOCATIONS` or `MAX_TOKEN_BUDGET_EXCEEDED` cutoff happens before you complete step 6, `.agents/hooks/stop-checkpoint.py` creates an automatic `wip(auto-checkpoint): ...` commit and appends an emergency note to `HANDOFF.md` so the next model still sees every file you touched.
