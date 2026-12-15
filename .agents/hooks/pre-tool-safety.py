#!/usr/bin/env python3
"""Antigravity PreToolUse safety hook:
- Blocks force-pushes to main (`git push -f` / `--force`).
- Blocks editing frozen `evals/`, `benchmarks/`, or `program.md` while on an `autoresearch/*` branch.
- Blocks explicitly staging `.env` files via `git add`.
Strictly follows Antigravity protojson PreToolUse contract."""

import json
import os
import re
import subprocess
import sys
from pathlib import Path


def current_branch(root: Path) -> str:
    try:
        res = subprocess.run(
            ["git", "branch", "--show-current"],
            cwd=str(root),
            capture_output=True,
            text=True,
            timeout=3,
            check=False,
        )
        return res.stdout.strip()
    except Exception:
        return ""


def deny(reason: str) -> None:
    print(json.dumps({"decision": "deny", "reason": reason}))
    sys.exit(0)


def main() -> None:
    try:
        payload = json.load(sys.stdin)
    except Exception:
        print(json.dumps({"decision": "allow"}))
        return

    workspace = payload.get("cwd") or (payload.get("workspacePaths") or [os.getcwd()])[0]
    root = Path(workspace)
    tc = payload.get("toolCall") or {}
    name = str(tc.get("name") or "")
    args = tc.get("args") or {}

    if name == "run_command":
        cmd = str(args.get("CommandLine") or "")
        # 1. Block force push (especially to main)
        if re.search(r"\bgit\s+push\b.*(--force\b|-f\b|--force-with-lease\b)", cmd):
            deny(
                "[HAAT SAFETY GUARD] Force-pushing is blocked by workspace policy. "
                "Resolve divergence cleanly via rebase/merge on a feature branch."
            )
        # 2. Block explicitly staging .env files
        if re.search(r"\bgit\s+add\b.*\s\.env(\.[A-Za-z0-9_-]+)?(\s|$)", cmd) and ".env.example" not in cmd:
            deny(
                "[HAAT SAFETY GUARD] Staging .env files is blocked to prevent leaking secrets."
            )

    if name in ("write_file", "edit_file"):
        target = str(args.get("Path") or "")
        branch = current_branch(root)
        if branch.startswith("autoresearch/"):
            norm = target.replace("\\", "/")
            if any(seg in norm for seg in ("/evals/", "/benchmarks/", "/program.md")):
                deny(
                    f"[HAAT AUTORESEARCH GUARD] Branch '{branch}' cannot modify frozen evaluators "
                    f"or program.md ({target}). Edit only the allowed surface defined in program.md."
                )

    print(json.dumps({"decision": "allow"}))


if __name__ == "__main__":
    main()
