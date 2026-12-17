#!/usr/bin/env python3
"""Append a delegated sub-agent or external CLI agent prompt verbatim to
docs/prompts/SUBAGENT_PROMPTS_LOG.md (P-021 / P-022 / P-032) with Harness,
exact Model name, and recursive secret redaction.

Safe under parallel invocations: the next SA-NNN ID is allocated while holding
an exclusive fcntl.flock on docs/prompts/.prompt-logs.lock, so two workers can
never claim the same ID or interleave writes.
"""

from __future__ import annotations

import argparse
import datetime
import fcntl
import importlib.util
import os
import re
import sys
from contextlib import contextmanager
from pathlib import Path

SECRET_PATTERNS = [
    re.compile(r"sk_(?:live|test)_[A-Za-z0-9]{12,}"),
    re.compile(r"gh[pousr]_[A-Za-z0-9]{20,}"),
    re.compile(r"AIza[0-9A-Za-z\-_]{20,}"),
    re.compile(r"sbp_[A-Za-z0-9]{20,}"),
    re.compile(r"eyJhbGciOi[A-Za-z0-9_\-\.]{30,}"),
]


def redact(text: str) -> str:
    for pat in SECRET_PATTERNS:
        text = pat.sub("[REDACTED]", text)
    return text


def next_id(log_text: str) -> int:
    nums = [int(m) for m in re.findall(r"^### SA-(\d+)", log_text, flags=re.M)]
    return (max(nums) + 1) if nums else 1


@contextmanager
def log_lock(repo_root: Path):
    """Cross-process exclusive lock shared by both prompt log writers."""
    lock_path = repo_root / "docs" / "prompts" / ".prompt-logs.lock"
    lock_path.parent.mkdir(parents=True, exist_ok=True)
    with lock_path.open("a+", encoding="utf-8") as lock_file:
        fcntl.flock(lock_file.fileno(), fcntl.LOCK_EX)
        try:
            yield
        finally:
            fcntl.flock(lock_file.fileno(), fcntl.LOCK_UN)


def refresh_categories(repo_root: Path) -> None:
    """Regenerate docs/prompts/by-category/* from the updated logs.

    Loads app/scripts/categorize_prompts.py in-process (fast, no extra Python
    startup inside the hook timeout) and never lets a categorization problem
    break prompt logging.
    """
    script = repo_root / "app" / "scripts" / "categorize_prompts.py"
    if not script.is_file():
        return
    try:
        spec = importlib.util.spec_from_file_location("haat_categorize_prompts", script)
        if spec is None or spec.loader is None:
            return
        module = importlib.util.module_from_spec(spec)
        # Register before exec so dataclasses can resolve the module (PEP 563).
        sys.modules[spec.name] = module
        spec.loader.exec_module(module)
        module.generate(repo_root)
        print("[categorize-prompts] Refreshed docs/prompts/by-category/")
    except Exception as exc:  # pragma: no cover - defensive: never block logging
        print(f"[categorize-prompts] WARNING: refresh skipped ({exc})")


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument(
        "--harness",
        "--engine",
        dest="harness",
        required=True,
        help="Harness name (e.g. 'Antigravity (invoke_subagent)', 'OpenCode CLI (v2.5.1)', 'Cline CLI (v3.0.76)')",
    )
    p.add_argument("--model", required=True, help="Exact model name / ID used")
    p.add_argument("--effort", default="Default", help="Reasoning effort (e.g. Low, Medium, High, XHigh, Default)")
    p.add_argument("--role", required=True)
    p.add_argument("--target", default="", help="worktree / branch / recipient conversationId")
    p.add_argument("--status", default="dispatched")
    p.add_argument("--prompt", required=True)
    p.add_argument("--repo-root", type=Path, default=None)
    p.add_argument(
        "--no-categorize",
        action="store_true",
        help="Skip refreshing docs/prompts/by-category/ after appending the entry",
    )
    args = p.parse_args()

    repo_root = args.repo_root or Path(__file__).resolve().parent.parent.parent
    log_path = repo_root / "docs" / "prompts" / "SUBAGENT_PROMPTS_LOG.md"

    with log_lock(repo_root):
        log_path.parent.mkdir(parents=True, exist_ok=True)
        if not log_path.is_file():
            log_path.write_text("# Sub-Agent & External CLI Agent Prompts Log\n\n---\n", encoding="utf-8")

        existing = log_path.read_text(encoding="utf-8")
        sa_num = next_id(existing)
        tz = datetime.timezone(datetime.timedelta(hours=6))
        ts = datetime.datetime.now(tz).strftime("%Y-%m-%d %H:%M (+06:00)")

        clean_prompt = redact(args.prompt.strip())
        quoted = "\n".join(f"> {line}" if line.strip() else ">" for line in clean_prompt.splitlines())
        target_part = f" · Target: `{args.target}`" if args.target else ""

        entry = (
            f"\n---\n\n"
            f"### SA-{sa_num:03d} · {ts} · Harness: `{args.harness}` · Model: `{args.model}` · Effort: `{args.effort}` · Role: {args.role}{target_part}\n\n"
            f"**Delegated Prompt (verbatim):**\n\n"
            f"{quoted}\n\n"
            f"**Dispatch Status:** `{args.status}`\n"
        )
        with log_path.open("a", encoding="utf-8") as f:
            f.write(entry)
            f.flush()
            os.fsync(f.fileno())
        print(f"[subagent-log] Recorded SA-{sa_num:03d} in docs/prompts/SUBAGENT_PROMPTS_LOG.md")

        if not args.no_categorize:
            refresh_categories(repo_root)


if __name__ == "__main__":
    main()
