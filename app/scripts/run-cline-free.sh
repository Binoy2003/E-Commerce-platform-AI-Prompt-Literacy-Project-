#!/usr/bin/env bash
# Tier-0B Free Worker Runner: Cline CLI (`cline 3.x`) -> Free Cline AI Model
# Used SECOND (after Tier-0A OpenCode DeepSeek hits its free limit, exit 42)
# for capability-matched builder tasks per P-021. Automatically logs every
# delegated prompt verbatim to docs/prompts/SUBAGENT_PROMPTS_LOG.md (P-022).
#
# Exit codes:
#   0  -> Task completed cleanly (still requires Tier-3 Higher-Model Verifier!)
#   42 -> Cline free limit / auth / quota reached -> Orchestrator MUST fail over
#         to Tier-1 Antigravity lower model (`flash_lite` / `flash`)!
#   *  -> Other execution error
#
# Usage:
#   ./app/scripts/run-cline-free.sh <task-label> "<task prompt>"
# Optional env:
#   HAAT_CLINE_MODEL="<free-model-id>"   # omit to use Cline CLI's configured free model

set -uo pipefail

if [ "$#" -lt 2 ]; then
  echo "Usage: $0 <task-label> \"<task prompt>\"" >&2
  exit 2
fi

TASK_LABEL="$1"
TASK_PROMPT="$2"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
CLINE_BIN="${CLINE_BIN:-$(command -v cline || echo "/usr/bin/cline")}"
MODEL_LABEL="${HAAT_CLINE_MODEL:-cline-default-free}"

if [ ! -x "$CLINE_BIN" ]; then
  echo "[cline-free] Cline binary not found at '$CLINE_BIN'. Fail over to Antigravity model." >&2
  exit 42
fi

LOG_FILE="$(mktemp -t haat-cline-XXXXXX.log)"
trap 'rm -f "$LOG_FILE"' EXIT

CLINE_VER="$("$CLINE_BIN" --version 2>/dev/null | head -n1 || echo "3.x")"
echo "[cline-free] Launching Tier-0B free worker ($MODEL_LABEL) via Cline CLI v$CLINE_VER in isolated worktree for '$TASK_LABEL'..."
CMD=("$CLINE_BIN" -P cline --worktree --cwd "$REPO_ROOT" --auto-approve true)
if [ -n "${HAAT_CLINE_MODEL:-}" ]; then
  CMD+=(-m "$HAAT_CLINE_MODEL")
fi
CMD+=("$TASK_PROMPT")

"${CMD[@]}" >"$LOG_FILE" 2>&1
STATUS=$?

cat "$LOG_FILE"

DISPATCH_STATE="completed (exit $STATUS)"
if [ "$STATUS" -ne 0 ] && grep -qiE '(429|rate[ _-]?limit|quota|limit exceeded|too many requests|credit|balance|usage limit|unauthorized|not authenticated)' "$LOG_FILE"; then
  DISPATCH_STATE="quota_or_auth_limit (exit 42 -> failover to Antigravity)"
  STATUS=42
fi

python3 "$REPO_ROOT/app/scripts/log-delegated-prompt.py" \
  --harness "Cline CLI (v$CLINE_VER)" \
  --model "$MODEL_LABEL" \
  --effort "${EFFORT:-Default}" \
  --role "Tier-0B Builder ($TASK_LABEL)" \
  --target "worktree:$TASK_LABEL" \
  --status "$DISPATCH_STATE" \
  --prompt "$TASK_PROMPT" \
  --repo-root "$REPO_ROOT" || true

if [ "$STATUS" -eq 42 ]; then
  echo "[cline-free] QUOTA_EXHAUSTED (exit 42) -> Fail over to Antigravity lower model (flash_lite/flash)." >&2
fi

exit "$STATUS"
