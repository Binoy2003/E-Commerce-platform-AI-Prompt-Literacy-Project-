#!/usr/bin/env bash
# Tier-0 Free Worker Runner: OpenCode CLI -> opencode/deepseek-v4.1-flash-free
# Used FIRST for fitting low/mechanical builder tasks (scaffolding, Zod schemas,
# pure token UI, i18n JSON, seed fixtures, unit test boilerplate) per P-019.
#
# Exit codes:
#   0  -> Task completed cleanly (still requires Tier-3 Higher-Model Verifier!)
#   42 -> Free model rate/quota limit reached -> Orchestrator MUST fail over to
#         Antigravity lower model (`flash_lite` / `flash`)!
#   *  -> Other execution error
#
# Usage:
#   ./app/scripts/run-opencode-deepseek.sh <worktree-name> "<task prompt>"

set -uo pipefail

if [ "$#" -lt 2 ]; then
  echo "Usage: $0 <worktree-name> \"<task prompt>\"" >&2
  exit 2
fi

WORKTREE_NAME="$1"
TASK_PROMPT="$2"
MODEL="${HAAT_OPENCODE_MODEL:-opencode/deepseek-v4.1-flash-free}"
OPENCODE_BIN="${OPENCODE_BIN:-$(command -v opencode || echo "$HOME/.opencode/bin/opencode")}"

if [ ! -x "$OPENCODE_BIN" ]; then
  echo "[opencode-deepseek] OpenCode binary not found at '$OPENCODE_BIN'. Fail over to Antigravity model." >&2
  exit 42
fi

LOG_FILE="$(mktemp -t haat-opencode-XXXXXX.log)"
trap 'rm -f "$LOG_FILE"' EXIT

echo "[opencode-deepseek] Launching Tier-0 free worker ($MODEL) in worktree '$WORKTREE_NAME'..."
"$OPENCODE_BIN" run \
  --model "$MODEL" \
  --worktree "$WORKTREE_NAME" \
  --auto \
  "$TASK_PROMPT" >"$LOG_FILE" 2>&1
STATUS=$?

cat "$LOG_FILE"

if [ "$STATUS" -ne 0 ] && grep -qiE '(429|rate[ _-]?limit|quota|limit exceeded|too many requests|credit|usage limit)' "$LOG_FILE"; then
  echo "[opencode-deepseek] QUOTA_EXHAUSTED (exit 42) -> Fail over to Antigravity lower model (flash_lite/flash)." >&2
  exit 42
fi

exit "$STATUS"
