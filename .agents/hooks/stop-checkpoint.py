#!/usr/bin/env python3
"""Antigravity Stop hook:
1. On hard session cutoffs (MAX_INVOCATIONS / MAX_TOKEN_BUDGET_EXCEEDED / MAX_FORCED_INVOCATIONS),
   automatically writes an emergency snapshot to HANDOFF.md and creates a failsafe git commit
   so zero work is ever lost across sessions/models.
2. On normal stops (NO_TOOL_CALL) with uncommitted changes (and not already continued),
   asks the agent once to commit and update HANDOFF.md before finishing."""

import datetime
import json
import os
import subprocess
import sys
from pathlib import Path

HARD_STOP_REASONS = {
    "MAX_INVOCATIONS",
    "MAX_TOKEN_BUDGET_EXCEEDED",
    "MAX_FORCED_INVOCATIONS",
}


def run_git(cwd: Path, *args: str) -> subprocess.CompletedProcess:
    return subprocess.run(
        ["git", *args],
        cwd=str(cwd),
        capture_output=True,
        text=True,
        timeout=10,
        check=False,
    )


def main() -> None:
    try:
        payload = json.load(sys.stdin)
    except Exception:
        print(json.dumps({"decision": "stop"}))
        return

    workspace = payload.get("cwd") or (payload.get("workspacePaths") or [os.getcwd()])[0]
    root = Path(workspace)
    reason = str(payload.get("terminationReason") or "")
    continuation_active = bool(payload.get("continuationActive", False))
    fully_idle = bool(payload.get("fullyIdle", True))
    conv_id = str(payload.get("conversationId") or "unknown")
    model = str(payload.get("modelName") or "unknown")

    # Never interrupt while background subagents/tasks are actively running
    if reason == "NO_TOOL_CALL" and not fully_idle:
        print(json.dumps({"decision": "stop"}))
        return

    # Skip handoff commit guard inside read-only / delegated subagents (parent owns workspace commits)
    if payload.get("parentConversationId") or payload.get("isSubagent"):
        print(json.dumps({"decision": "stop"}))
        return

    if not (root / ".git").exists():
        print(json.dumps({"decision": "stop"}))
        return

    status = run_git(root, "status", "--porcelain").stdout.strip()
    if not status:
        print(json.dumps({"decision": "stop"}))
        return

    branch = run_git(root, "branch", "--show-current").stdout.strip() or "detached"

    # Hard session limit hit: perform failsafe local checkpoint commit automatically
    if reason in HARD_STOP_REASONS:
        ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
        handoff_path = root / "docs" / "trackers" / "HANDOFF.md"
        note = (
            f"\n\n---\n\n## Emergency Auto-Checkpoint ({ts})\n\n"
            f"- **Reason:** `{reason}` (hard session limit)\n"
            f"- **Session:** `{conv_id}` · **Model:** `{model}` · **Branch:** `{branch}`\n"
            f"- **Files captured automatically:**\n\n```\n{status}\n```\n\n"
            "Next agent: inspect `git show --stat HEAD`, review the diff, and continue from the task above.\n"
        )
        try:
            with handoff_path.open("a", encoding="utf-8") as f:
                f.write(note)
            run_git(root, "add", "-A")
            run_git(
                root,
                "commit",
                "-m",
                f"wip(auto-checkpoint): emergency save on {reason} ({conv_id[:8]}) [push]",
            )
        except Exception:
            pass
        print(json.dumps({"decision": "stop"}))
        return

    # Normal turn completion with uncommitted work: ask agent once to commit + update HANDOFF.md
    if reason == "NO_TOOL_CALL" and not continuation_active:
        print(
            json.dumps(
                {
                    "decision": "continue",
                    "reason": (
                        f"[HAAT HANDOFF GUARD] Uncommitted changes remain on branch `{branch}`:\n"
                        f"{status}\n\n"
                        "Per AGENTS.md Rule 4, update docs/trackers/{HANDOFF,STATUS,REMAINING,TODO}.md "
                        "and docs/prompts/PROMPTS_LOG.md (as applicable) and create a git commit before ending the turn."
                    ),
                }
            )
        )
        return

    print(json.dumps({"decision": "stop"}))


if __name__ == "__main__":
    main()
