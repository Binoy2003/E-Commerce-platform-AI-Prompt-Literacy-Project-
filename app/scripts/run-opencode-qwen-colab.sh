#!/usr/bin/env bash
# Tier-0 Colab Worker Runner: OpenCode CLI -> Qwen4-35B-A3B served by vLLM on Colab A100 (P-029)
# Antigravity orchestrates + verifies; this Qwen worker does the actual builder jobs.
#
# Needs app/.env.qwen-colab (git-ignored) with the 4 lines printed by
# app/scripts/colab/qwen4_vllm_server.py:
#   QWEN_COLAB_BASE_URL=https://<random>.trycloudflare.com/v1
#   QWEN_COLAB_API_KEY=<key>
#   QWEN_COLAB_MODEL=qwen4-35b-a3b
#   QWEN_COLAB_CONTEXT=<max context the server started with>
#
# Exit codes:
#   0  -> Task completed (still requires the Antigravity Higher-Model Verifier!)
#   42 -> Colab worker unreachable / session ended / overloaded -> Orchestrator MUST
#         fail over to run-opencode-deepseek.sh -> run-cline-free.sh -> Antigravity flash.
#   *  -> Other execution error
#
# Usage:
#   ./app/scripts/run-opencode-qwen-colab.sh <worktree-name> "<task prompt>"

set -uo pipefail

if [ "$#" -lt 2 ]; then
  echo "Usage: $0 <worktree-name> \"<task prompt>\"" >&2
  exit 2
fi

WORKTREE_NAME="$1"
TASK_PROMPT="$2"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ENV_FILE="${QWEN_COLAB_ENV_FILE:-$REPO_ROOT/app/.env.qwen-colab}"
OPENCODE_BIN="${OPENCODE_BIN:-$(command -v opencode || echo "$HOME/.opencode/bin/opencode")}"

if [ -f "$ENV_FILE" ]; then
  set -a; . "$ENV_FILE"; set +a
fi
: "${QWEN_COLAB_MODEL:=qwen4-35b-a3b}"
: "${QWEN_COLAB_CONTEXT:=262144}"

fail_over() {
  echo "[qwen-colab] $1 -> exit 42, fail over to app/scripts/run-opencode-deepseek.sh." >&2
  exit 42
}

[ -x "$OPENCODE_BIN" ] || fail_over "OpenCode binary not found at '$OPENCODE_BIN'"
[ -n "${QWEN_COLAB_BASE_URL:-}" ] && [ -n "${QWEN_COLAB_API_KEY:-}" ] \
  || fail_over "QWEN_COLAB_BASE_URL / QWEN_COLAB_API_KEY missing (start the Colab cell, fill $ENV_FILE)"

# Liveness probe: Colab sessions die silently; the tunnel URL changes on every restart.
if ! curl -fsS -m 15 -H "Authorization: Bearer $QWEN_COLAB_API_KEY" \
     "$QWEN_COLAB_BASE_URL/models" >/dev/null 2>&1; then
  fail_over "Colab worker not reachable at $QWEN_COLAB_BASE_URL"
fi

# Ephemeral OpenCode config: custom OpenAI-compatible provider, key read from env (never on disk).
CFG_FILE="$(mktemp -t haat-opencode-qwen-XXXXXX.json)"
LOG_FILE="$(mktemp -t haat-opencode-qwen-XXXXXX.log)"
trap 'rm -f "$CFG_FILE" "$LOG_FILE"' EXIT
OUTPUT_LIMIT=$(( QWEN_COLAB_CONTEXT < 65536 ? QWEN_COLAB_CONTEXT / 4 : 32768 ))
cat >"$CFG_FILE" <<JSON
{
  "\$schema": "https://opencode.ai/config.json",
  "instructions": [
    "$REPO_ROOT/AGENTS.md",
    "$REPO_ROOT/docs/prompts/PROMPT_LOGGING_RULE.md"
  ],
  "provider": {
    "colab": {
      "npm": "@ai-sdk/openai-compatible",
      "name": "Colab vLLM (Qwen4)",
      "options": {
        "baseURL": "$QWEN_COLAB_BASE_URL",
        "apiKey": "{env:QWEN_COLAB_API_KEY}"
      },
      "models": {
        "$QWEN_COLAB_MODEL": {
          "name": "Qwen4 35B A3B (Colab A100)",
          "tool_call": true,
          "reasoning": true,
          "limit": { "context": $QWEN_COLAB_CONTEXT, "output": $OUTPUT_LIMIT }
        }
      }
    }
  }
}
JSON

OPENCODE_VER="$("$OPENCODE_BIN" --version 2>/dev/null | head -n1 || echo "opencode")"
MODEL="colab/$QWEN_COLAB_MODEL"
echo "[qwen-colab] Launching Tier-0 Colab worker ($MODEL, ctx=$QWEN_COLAB_CONTEXT) via $OPENCODE_VER in worktree '$WORKTREE_NAME'..."
OPENCODE_CONFIG="$CFG_FILE" "$OPENCODE_BIN" run \
  --standalone \
  --model "$MODEL" \
  --worktree="$WORKTREE_NAME" \
  --auto \
  "$TASK_PROMPT" >"$LOG_FILE" 2>&1
STATUS=$?

cat "$LOG_FILE"

DISPATCH_STATE="completed (exit $STATUS)"
if [ "$STATUS" -ne 0 ] && grep -qiE '(502|503|504|530|bad gateway|tunnel|connection (refused|reset)|ECONNREFUSED|timed? ?out|429|overloaded)' "$LOG_FILE"; then
  DISPATCH_STATE="worker_unavailable (exit 42 -> failover to OpenCode DeepSeek free)"
  STATUS=42
fi

python3 "$REPO_ROOT/app/scripts/log-delegated-prompt.py" \
  --harness "OpenCode CLI ($OPENCODE_VER · Colab A100 vLLM)" \
  --model "$MODEL (Colab A100 vLLM)" \
  --effort "${EFFORT:-Default}" \
  --role "Tier-0 Colab Qwen Builder ($WORKTREE_NAME)" \
  --target "worktree:$WORKTREE_NAME" \
  --status "$DISPATCH_STATE" \
  --prompt "$TASK_PROMPT" \
  --repo-root "$REPO_ROOT" || true

[ "$STATUS" -eq 42 ] && echo "[qwen-colab] WORKER_UNAVAILABLE (exit 42) -> run app/scripts/run-opencode-deepseek.sh next." >&2
exit "$STATUS"
