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
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
MODEL="${HAAT_OPENCODE_MODEL:-bifrost/tokenrouter/deepseek/deepseek-v4.1-flash-1214-free}"
OPENCODE_BIN="${OPENCODE_BIN:-$(command -v opencode || echo "$HOME/.opencode/bin/opencode")}"

if [ ! -x "$OPENCODE_BIN" ]; then
  echo "[opencode-deepseek] OpenCode binary not found at '$OPENCODE_BIN'. Fail over to Cline CLI / Antigravity." >&2
  exit 42
fi

LOG_FILE="$(mktemp -t haat-opencode-XXXXXX.log)"
trap 'rm -f "$LOG_FILE"' EXIT

OPENCODE_VER="$("$OPENCODE_BIN" --version 2>/dev/null | head -n1 || echo "opencode")"
echo "[opencode-deepseek] Launching Tier-0A free worker ($MODEL) via $OPENCODE_VER in '$REPO_ROOT' (tag: $WORKTREE_NAME)..."
(cd "$REPO_ROOT" && "$OPENCODE_BIN" run \
  --model "$MODEL" \
  --auto \
  "$TASK_PROMPT") >"$LOG_FILE" 2>&1
STATUS=$?

SAVED_LOG="/tmp/haat-opencode-${WORKTREE_NAME}.log"
cp "$LOG_FILE" "$SAVED_LOG" 2>/dev/null || true
if [ "${HAAT_VERBOSE_LOG:-0}" = "1" ]; then
  cat "$LOG_FILE"
else
  echo "[opencode-deepseek] Full log saved to $SAVED_LOG ($(wc -l < "$LOG_FILE") lines). Summary tail:"
  tail -n 30 "$LOG_FILE"
fi

DISPATCH_STATE="completed (exit $STATUS)"
if [ "$STATUS" -ne 0 ] && grep -qiE '(429|rate[ _-]?limit|quota|limit exceeded|too many requests|credit|usage limit)' "$LOG_FILE"; then
  DISPATCH_STATE="quota_exhausted (exit 42 -> failover to Cline CLI free)"
  STATUS=42
fi

python3 "$REPO_ROOT/app/scripts/log-delegated-prompt.py" \
  --harness "OpenCode CLI ($OPENCODE_VER)" \
  --model "$MODEL" \
  --effort "${EFFORT:-Default}" \
  --role "Tier-0A Builder ($WORKTREE_NAME)" \
  --target "worktree:$WORKTREE_NAME" \
  --status "$DISPATCH_STATE" \
  --prompt "$TASK_PROMPT" \
  --repo-root "$REPO_ROOT" || true

if [ "$STATUS" -eq 42 ]; then
  echo "[opencode-deepseek] QUOTA_EXHAUSTED (exit 42) -> Fail over to Tier-0B Cline CLI free (app/scripts/run-cline-free.sh)." >&2
fi

exit "$STATUS"
