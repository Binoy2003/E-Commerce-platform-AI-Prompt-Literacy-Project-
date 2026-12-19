#!/usr/bin/env python3
"""Antigravity SessionStart hook: injects HANDOFF.md, STATUS.md, and git state
so any new AI agent or different AI model resumes from the exact stop point."""

import json
import os
import subprocess
import sys
from pathlib import Path


def run_git(cwd: Path, *args: str) -> str:
    try:
        res = subprocess.run(
            ["git", *args],
            cwd=str(cwd),
            capture_output=True,
            text=True,
            timeout=4,
            check=False,
        )
        return res.stdout.strip()
    except Exception:
        return ""


def read_snippet(path: Path, max_chars: int) -> str:
    if not path.is_file():
        return ""
    text = path.read_text(encoding="utf-8", errors="replace").strip()
    if len(text) > max_chars:
        text = text[:max_chars] + "\n... [truncated; read full file]"
    return text


def main() -> None:
    try:
        payload = json.load(sys.stdin)
    except Exception:
        print("{}")
        return

    workspace = payload.get("cwd") or (payload.get("workspacePaths") or [os.getcwd()])[0]
    root = Path(workspace)

    branch = run_git(root, "branch", "--show-current") or "(not initialized / detached)"
    recent = run_git(root, "log", "-n", "3", "--oneline")
    dirty = run_git(root, "status", "--short")

    parts = [
        f"[HAAT CONTEXT] branch={branch}",
    ]
    if recent:
        parts.append("HEAD:\n" + recent)
    if dirty:
        parts.append("Dirty:\n" + dirty)
    parts.append(
        "Read only what your task needs: docs/trackers/{BOOT,HANDOFF,STATUS,REMAINING,LESSONS_LEARNED}.md, "
        "docs/trackers/BRAND_ASSETS.md, AGENTS.md. "
        "Rules: log prompts verbatim (app/scripts/log-human-prompt.py), code in app/, docs in docs/, "
        "route coding to Bifrost DeepSeek (app/scripts/run-opencode-deepseek.sh), zero raw hex colors, commit+push before stopping."
    )

    out = {
        "injectSteps": [
            {
                "systemMessage": {
                    "systemMessage": "\n\n".join(parts)
                }
            }
        ]
    }
    print(json.dumps(out))


if __name__ == "__main__":
    main()
