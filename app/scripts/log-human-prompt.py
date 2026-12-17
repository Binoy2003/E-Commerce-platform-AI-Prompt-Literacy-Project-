#!/usr/bin/env python3
"""Append a human (main-harness) prompt verbatim to docs/prompts/PROMPTS_LOG.md
as a P-NNN entry, then automatically refresh docs/prompts/by-category/.

Used by OpenCode, Cline, and Qwen sessions when they act as the main harness
(see opencode.json / .clinerules / docs/prompts/PROMPT_LOGGING_RULE.md).
The next P-NNN ID is allocated while holding an exclusive fcntl.flock on
docs/prompts/.prompt-logs.lock, so parallel calls never collide.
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

DEFAULT_HEADER = """# Verbatim Prompts Log

> **Rules (from [`AGENTS.md`](../../AGENTS.md)):**
> 1. Every user prompt is appended **verbatim** — no typo fixes, no paraphrasing.
> 2. Secrets (if any ever appear) are replaced with `[REDACTED]` and noted.
> 3. Never delete or rewrite earlier entries; corrections go in a new entry.
> 4. Full transcripts live in [`sessions/`](./sessions/).

---

"""


def redact(text: str) -> str:
    for pat in SECRET_PATTERNS:
        text = pat.sub("[REDACTED]", text)
    return text


def clean_inline(value: str) -> str:
    """Keep header fields single-line and backtick-safe."""
    return " ".join(str(value or "").replace("`", "'").split())


def next_id(log_text: str) -> int:
    nums = [int(m) for m in re.findall(r"^### P-(\d+)", log_text, flags=re.M)]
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
    """Regenerate docs/prompts/by-category/* from both prompt logs.

    Loads app/scripts/categorize_prompts.py in-process (fast, no extra Python
    startup) and never lets a categorization problem break prompt logging.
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


def default_session() -> str:
    for var in ("OPENCODE_SESSION_ID", "CLINE_SESSION_ID", "QWEN_SESSION_ID", "HAAT_SESSION_ID"):
        value = os.environ.get(var, "").strip()
        if value:
            return value
    return "unknown"


def build_entry(p_num: int, args: argparse.Namespace, prompt_text: str, outcome: str) -> str:
    tz = datetime.timezone(datetime.timedelta(hours=6))
    ts = datetime.datetime.now(tz).strftime("%Y-%m-%d %H:%M (+06:00)")
    harness = clean_inline(args.harness) or "unknown"
    model = clean_inline(args.model) or "unknown"
    effort = clean_inline(args.effort) or "Default"
    session = clean_inline(args.session) or default_session()

    clean_prompt = redact(prompt_text.strip())
    quoted = "\n".join(f"> {line}" if line.strip() else ">" for line in clean_prompt.splitlines())
    if not quoted:
        quoted = ">"

    raw_outcome = outcome.strip() if outcome else ""
    if not raw_outcome:
        raw_outcome = f"_pending_P{p_num:03d}_"
    else:
        raw_outcome = raw_outcome.replace("{id}", f"P-{p_num:03d}")
    clean_outcome = redact(raw_outcome)

    return (
        f"### P-{p_num:03d} · {ts} · Harness: `{harness}` · Model: `{model}` · "
        f"Effort: `{effort}` · Session `{session}`\n\n"
        f"**Prompt (verbatim):**\n\n"
        f"{quoted}\n\n"
        f"**Outcome:** {clean_outcome}\n"
    )


def main() -> None:
    p = argparse.ArgumentParser(
        description="Append a P-NNN human prompt to docs/prompts/PROMPTS_LOG.md and refresh by-category/."
    )
    p.add_argument("--harness", required=True, help="Harness name (e.g. 'OpenCode', 'Cline', 'Qwen on Colab A100')")
    p.add_argument("--model", required=True, help="Exact model name / ID used")
    p.add_argument("--effort", default="Default", help="Reasoning effort (e.g. Low, Medium, High, XHigh, Default)")
    p.add_argument("--session", default="", help="Session / conversation ID (defaults to env or 'unknown')")
    p.add_argument("--prompt", required=True, help="User prompt verbatim (use '-' to read from stdin)")
    p.add_argument("--outcome", default="", help="1-3 line outcome (defaults to _pending_P<NNN>_)")
    p.add_argument("--repo-root", type=Path, default=None)
    p.add_argument(
        "--no-categorize",
        action="store_true",
        help="Skip refreshing docs/prompts/by-category/ after appending the entry",
    )
    args = p.parse_args()

    prompt_text = sys.stdin.read() if args.prompt == "-" else args.prompt
    repo_root = args.repo_root or Path(__file__).resolve().parent.parent.parent
    log_path = repo_root / "docs" / "prompts" / "PROMPTS_LOG.md"

    with log_lock(repo_root):
        log_path.parent.mkdir(parents=True, exist_ok=True)
        if not log_path.is_file():
            log_path.write_text(DEFAULT_HEADER, encoding="utf-8")

        existing = log_path.read_text(encoding="utf-8")
        p_num = next_id(existing)
        entry = build_entry(p_num, args, prompt_text, args.outcome)

        if not existing.strip():
            sep = ""
        elif existing.rstrip().endswith("---"):
            # Fresh template already ends with a horizontal rule.
            sep = "" if existing.endswith("\n\n") else ("\n" if existing.endswith("\n") else "\n\n")
        elif existing.endswith("\n\n"):
            sep = "---\n\n"
        elif existing.endswith("\n"):
            sep = "\n---\n\n"
        else:
            sep = "\n\n---\n\n"

        with log_path.open("a", encoding="utf-8") as f:
            f.write(sep + entry)
            f.flush()
            os.fsync(f.fileno())
        print(f"[human-log] Recorded P-{p_num:03d} in docs/prompts/PROMPTS_LOG.md")

        if not args.no_categorize:
            refresh_categories(repo_root)


if __name__ == "__main__":
    main()
