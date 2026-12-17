#!/usr/bin/env bash
# Reproducible local Git identity and auto-push hook installer for Haat.
# Usage:
#   ./scripts/setup-git.sh
#   ./scripts/setup-git.sh https://github.com/<owner>/<repo>.git

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$REPO_ROOT"

if [ ! -d ".git" ]; then
  git init -b main
fi

git config user.name "ShahriarHasan"
git config user.email "shahriarhasantasin85@gmail.com"
git config core.hooksPath .githooks

chmod +x .githooks/pre-commit .githooks/post-commit app/scripts/setup-git.sh app/scripts/export_ai_session.py \
  app/scripts/docker-entrypoint.sh app/scripts/docker-allinone-entrypoint.sh app/scripts/security/check-headers.mjs \
  app/scripts/run-opencode-deepseek.sh app/scripts/run-cline-free.sh app/scripts/log-delegated-prompt.py \
  app/scripts/log-human-prompt.py app/scripts/categorize_prompts.py \
  .agents/hooks/session-start.py .agents/hooks/prompt-log-guard.py \
  .agents/hooks/session-limit-guard.py .agents/hooks/pre-tool-safety.py \
  .agents/hooks/log-subagent-prompt.py .agents/hooks/stop-checkpoint.py

if [ "${1:-}" != "" ]; then
  REMOTE_URL="$1"
  if git remote get-url origin >/dev/null 2>&1; then
    git remote set-url origin "$REMOTE_URL"
  else
    git remote add origin "$REMOTE_URL"
  fi
  echo "Configured origin -> $REMOTE_URL"
fi

echo "Git setup complete:"
echo "  user.name      = $(git config user.name)"
echo "  user.email     = $(git config user.email)"
echo "  core.hooksPath = $(git config core.hooksPath)"
echo "  origin         = $(git remote get-url origin 2>/dev/null || echo '(not set yet)')"
