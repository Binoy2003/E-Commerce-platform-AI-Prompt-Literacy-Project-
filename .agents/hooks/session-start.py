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

    handoff = read_snippet(root / "docs" / "trackers" / "HANDOFF.md", 2200)
    status = read_snippet(root / "docs" / "trackers" / "STATUS.md", 900)
    remaining = read_snippet(root / "docs" / "trackers" / "REMAINING.md", 1600)
    lessons = read_snippet(root / "docs" / "trackers" / "LESSONS_LEARNED.md", 1800)

    parts = [
        "[HAAT CONTINUITY CONTEXT — injected on SessionStart]",
        f"Git branch: {branch}",
    ]
    if recent:
        parts.append("Recent commits:\n" + recent)
    if dirty:
        parts.append("Uncommitted files:\n" + dirty)
    if handoff:
        parts.append("--- HANDOFF.md ---\n" + handoff)
    if status:
        parts.append("--- STATUS.md ---\n" + status)
    if remaining:
        parts.append("--- REMAINING.md (unfinished work) ---\n" + remaining)
    if lessons:
        parts.append("--- LESSONS_LEARNED.md (DO NOT REPEAT THESE MISTAKES) ---\n" + lessons)
    parts.append(
        "--- Specialist Agents (docs/agents/) ---\n"
        "01-orchestrator-gemini-neon | 02-builder-lite (flash) | 03-builder-fullstack | "
        "04-ui-craftsman | 05-ai-concierge-engineer | 06-verifier-senior (pro, clean) | "
        "07-tester-qa (clean) | 08-bug-finder-security (pro, clean) | "
        "09-feature-finder (diff model, clean) | 10-autoresearch-scientist | "
        "11-benchmark-perf-engineer | 12-adversarial-council (4 seats, no yes guys). "
        "Full startup guide: docs/trackers/BOOT.md & docs/agents/README.md. All code lives in app/."
    )
    parts.append(
        "Mandatory reminders (AGENTS.md & docs/trackers/BRAND_ASSETS.md): "
        "SKILL-FIRST RULE (P-020): before starting ANY new task, check available skills first (incl. Superpowers & .agents/skills/) and use any matching skill! "
        "Log every user prompt verbatim in docs/prompts/PROMPTS_LOG.md, follow docs/trackers/BRAND_ASSETS.md "
        "(strictly zero generic AI design; get human approval on Pre-Frontend Visual Demo before full frontend), "
        "put ALL coding files in app/ and ALL .md files in docs/, "
        "never guess when uncertain (ask human first, Adversarial Council only if delegated), "
        "and commit + update docs/trackers/{HANDOFF,REMAINING,TODO,LESSONS_LEARNED}.md before stopping."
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
