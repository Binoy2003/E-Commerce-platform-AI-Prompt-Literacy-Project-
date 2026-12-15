#!/usr/bin/env python3
"""Export Antigravity AI session transcripts to prompts/sessions/ for faculty review.

Usage:
    python3 scripts/export_ai_session.py --latest
    python3 scripts/export_ai_session.py --conversation <conversation-id>
    python3 scripts/export_ai_session.py --file /path/to/transcript.jsonl

Writes:
  - prompts/sessions/<YYYY-MM-DD>_<conversation-id>.md   (readable audit log)
  - prompts/sessions/raw/<YYYY-MM-DD>_<conversation-id>.jsonl (sanitized raw JSONL:
    internal reasoning traces removed and secrets redacted)
"""

from __future__ import annotations

import argparse
import datetime
import json
import re
import sys
from pathlib import Path
from typing import Any

BRAIN_ROOTS = [
    Path.home() / ".gemini" / "antigravity" / "brain",
    Path.home() / ".gemini" / "antigravity-cli" / "brain",
    Path.home() / ".gemini" / "antigravity-ide" / "brain",
]

SECRET_PATTERNS = [
    re.compile(r"sk_(?:live|test)_[A-Za-z0-9]{12,}"),
    re.compile(r"gh[pousr]_[A-Za-z0-9]{20,}"),
    re.compile(r"AIza[0-9A-Za-z\-_]{20,}"),
    re.compile(r"sbp_[A-Za-z0-9]{20,}"),
    re.compile(r"eyJhbGciOi[A-Za-z0-9_\-\.]{30,}"),
]


def redact_secrets(text: str) -> str:
    result = text
    for pat in SECRET_PATTERNS:
        result = pat.sub("[REDACTED]", result)
    return result


def extract_user_requests(raw_content: str) -> list[str]:
    matches = re.findall(r"<USER_REQUEST>\s*(.*?)\s*</USER_REQUEST>", raw_content, re.DOTALL)
    if matches:
        return [redact_secrets(m) for m in matches]
    cleaned = re.sub(r"<ADDITIONAL_METADATA>.*?</ADDITIONAL_METADATA>", "", raw_content, flags=re.DOTALL)
    cleaned = re.sub(r"<USER_SETTINGS_CHANGE>.*?</USER_SETTINGS_CHANGE>", "", cleaned, flags=re.DOTALL)
    return [redact_secrets(cleaned.strip())] if cleaned.strip() else []


def find_transcript(conversation_id: str | None) -> tuple[Path, str]:
    candidates: list[tuple[float, Path, str]] = []
    for root in BRAIN_ROOTS:
        if not root.is_dir():
            continue
        if conversation_id:
            p = root / conversation_id / ".system_generated" / "logs" / "transcript.jsonl"
            if p.is_file():
                return p, conversation_id
        else:
            for p in root.glob("*/.system_generated/logs/transcript.jsonl"):
                conv = p.parent.parent.parent.name
                candidates.append((p.stat().st_mtime, p, conv))
    if not candidates:
        searched = ", ".join(str(r) for r in BRAIN_ROOTS)
        raise FileNotFoundError(
            f"No transcript.jsonl found (conversation={conversation_id or 'latest'}). Searched: {searched}"
        )
    candidates.sort(key=lambda x: x[0], reverse=True)
    _, best_path, best_conv = candidates[0]
    return best_path, best_conv


def sanitize_record(rec: dict[str, Any]) -> dict[str, Any]:
    """Remove internal reasoning traces and redact secrets from JSONL export."""
    clean: dict[str, Any] = {}
    for k, v in rec.items():
        if k == "thinking":
            continue
        if isinstance(v, str):
            clean[k] = redact_secrets(v)
        elif isinstance(v, list):
            clean[k] = [
                redact_secrets(item) if isinstance(item, str) else item
                for item in v
            ]
        else:
            clean[k] = v
    return clean


def render_markdown(records: list[dict[str, Any]], conv_id: str, date_str: str) -> str:
    models = sorted({str(r.get("model")) for r in records if r.get("model")})
    total_in = sum(int(r.get("input_tokens") or 0) for r in records)
    total_out = sum(int(r.get("output_tokens") or 0) for r in records)

    lines: list[str] = [
        f"# AI Session Transcript — `{conv_id}`",
        "",
        f"- **Date:** {date_str}",
        f"- **Models observed:** {', '.join(f'`{m}`' for m in models) if models else 'unknown'}",
        f"- **Steps logged:** {len(records)}",
        f"- **Tokens (cumulative reported):** {total_in:,} input / {total_out:,} output",
        "- **Sanitization:** Secrets redacted; internal model reasoning traces omitted.",
        "",
        "---",
        "",
    ]

    turn_num = 0
    for rec in records:
        rtype = rec.get("type")
        ts = rec.get("created_at", "")
        step = rec.get("step_index", "?")

        if rtype == "USER_INPUT":
            prompts = extract_user_requests(str(rec.get("content") or ""))
            for p in prompts:
                turn_num += 1
                lines.append(f"## Turn {turn_num} — User Prompt (`step {step}`, `{ts}`)")
                lines.append("")
                for pline in p.splitlines():
                    lines.append(f"> {pline}" if pline.strip() else ">")
                lines.append("")

        elif rtype == "PLANNER_RESPONSE":
            model = rec.get("model", "unknown")
            tcalls = rec.get("tool_calls") or []
            content = redact_secrets(str(rec.get("content") or "")).strip()

            if tcalls:
                lines.append(f"### Agent Actions (`step {step}`, `{model}`, `{ts}`)")
                lines.append("")
                for tc in tcalls:
                    tname = tc.get("name", "unknown_tool")
                    args = tc.get("args") or {}
                    hint = (
                        args.get("toolSummary")
                        or args.get("Path")
                        or args.get("query")
                        or args.get("url")
                        or args.get("Role")
                        or ""
                    )
                    hint_str = redact_secrets(str(hint)).strip('"')
                    if len(hint_str) > 120:
                        hint_str = hint_str[:117] + "..."
                    suffix = f" — `{hint_str}`" if hint_str else ""
                    lines.append(f"- `{tname}`{suffix}")
                lines.append("")

            if content:
                lines.append(f"### Assistant Response (`step {step}`, `{model}`, `{ts}`)")
                lines.append("")
                lines.append(content)
                lines.append("")

    return "\n".join(lines).rstrip() + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description="Export Antigravity session transcripts to prompts/sessions/.")
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--latest", action="store_true", help="Export the most recently updated transcript")
    group.add_argument("--conversation", type=str, help="Export a specific conversation ID")
    group.add_argument("--file", type=Path, help="Export from an explicit transcript.jsonl path")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent.parent
    sessions_dir = repo_root / "docs" / "prompts" / "sessions"
    raw_dir = sessions_dir / "raw"
    sessions_dir.mkdir(parents=True, exist_ok=True)
    raw_dir.mkdir(parents=True, exist_ok=True)

    if args.file:
        src = args.file
        conv_id = src.parent.parent.parent.name
    else:
        src, conv_id = find_transcript(args.conversation if args.conversation else None)

    records: list[dict[str, Any]] = []
    with src.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                records.append(json.loads(line))
            except json.JSONDecodeError:
                continue

    if not records:
        print(f"Transcript at {src} is empty.", file=sys.stderr)
        return 1

    first_ts = str(records[0].get("created_at") or "")
    date_str = first_ts[:10] if re.match(r"\d{4}-\d{2}-\d{2}", first_ts) else datetime.date.today().isoformat()

    md_path = sessions_dir / f"{date_str}_{conv_id}.md"
    raw_path = raw_dir / f"{date_str}_{conv_id}.jsonl"

    md_text = render_markdown(records, conv_id, date_str)
    md_path.write_text(md_text, encoding="utf-8")

    with raw_path.open("w", encoding="utf-8") as out:
        for r in records:
            out.write(json.dumps(sanitize_record(r), ensure_ascii=False) + "\n")

    print(f"Exported readable transcript: {md_path.relative_to(repo_root)}")
    print(f"Exported sanitized raw JSONL: {raw_path.relative_to(repo_root)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
