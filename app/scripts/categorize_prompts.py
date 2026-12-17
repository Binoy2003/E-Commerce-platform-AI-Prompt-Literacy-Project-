#!/usr/bin/env python3
"""Categorize every delegated AI prompt from docs/prompts/SUBAGENT_PROMPTS_LOG.md
into dedicated Markdown files under docs/prompts/by-category/ (P-021 / P-022).

Reads (never modifies) docs/prompts/SUBAGENT_PROMPTS_LOG.md and writes:

  docs/prompts/by-category/opencode.md                (OpenCode CLI / DeepSeek)
  docs/prompts/by-category/qwen-colab.md              (OpenCode CLI -> Qwen on Colab A100)
  docs/prompts/by-category/cline.md                   (Cline CLI free agent)
  docs/prompts/by-category/antigravity-subagents.md   (invoke_subagent / send_message, with summary counts)
  docs/prompts/by-category/README.md                  (index with live counts per category)
  docs/prompts/by-category/other.md                   (only if an unknown harness appears)

Every entry is reproduced verbatim (original SA-NNN header line with timestamp,
harness, model, effort, role, target, the verbatim blockquoted prompt, and the
dispatch status line).

This script is the single source of truth for the by-category files. It is
invoked directly (`python3 app/scripts/categorize_prompts.py`) and automatically
by app/scripts/log-delegated-prompt.py after every new SA-NNN entry is appended.
"""

from __future__ import annotations

import argparse
import datetime
import os
import re
import tempfile
from dataclasses import dataclass, field
from pathlib import Path

# --------------------------------------------------------------------------- #
# Category registry
# --------------------------------------------------------------------------- #

CATEGORIES: list[dict[str, str]] = [
    {
        "key": "opencode",
        "slug": "opencode",
        "title": "OpenCode CLI / DeepSeek Prompts",
        "short": "OpenCode CLI / DeepSeek",
        "desc": "Prompts delegated to the free OpenCode CLI worker (`opencode/deepseek-v4.1-flash-free`, Tier-0A).",
    },
    {
        "key": "qwen-colab",
        "slug": "qwen-colab",
        "title": "Qwen on Colab A100 Prompts",
        "short": "Qwen Colab (Tier-0)",
        "desc": "Prompts delegated to Qwen3.5-35B-A3B served by vLLM on Colab A100 via the OpenCode CLI (Tier-0).",
    },
    {
        "key": "cline",
        "slug": "cline",
        "title": "Cline CLI Prompts",
        "short": "Cline CLI (Tier-0B)",
        "desc": "Prompts delegated to the free Cline CLI agent.",
    },
    {
        "key": "antigravity-subagents",
        "slug": "antigravity-subagents",
        "title": "Antigravity Sub-Agent Prompts",
        "short": "Antigravity sub-agents",
        "desc": "Prompts sent to Antigravity sub-agents via `invoke_subagent` and `send_message` (Orchestrator, Council seats, Photographers, Verifiers, QA Testers, Security Hunters, Feature Finders, replies).",
    },
    {
        "key": "other",
        "slug": "other",
        "title": "Other Delegated Prompts",
        "short": "Other / unclassified",
        "desc": "Entries whose harness did not match a known category.",
    },
]

CATEGORY_BY_KEY = {c["key"]: c for c in CATEGORIES}
PRIMARY_KEYS = [c["key"] for c in CATEGORIES if c["key"] != "other"]

HEADER_RE = re.compile(
    r"^### (?P<id>SA-\d+) · (?P<timestamp>.+?) · Harness: `(?P<harness>[^`]+)`"
    r" · Model: `(?P<model>[^`]+)` · Effort: `(?P<effort>[^`]+)`"
    r" · Role: (?P<role>.+?)"
    r"(?: · Target: `(?P<target>[^`]+)`)?"
    r"(?: \((?P<target_note>[^()]*)\))?$"
)
STATUS_RE = re.compile(r"^\*\*Dispatch Status:\*\* `(?P<status>.*)`\s*$")
PROMPT_MARKER = "**Delegated Prompt (verbatim):**"


@dataclass
class Entry:
    id: str
    timestamp: str
    harness: str
    model: str
    effort: str
    role: str
    target: str
    target_note: str
    status: str
    header_line: str
    body_lines: list[str] = field(default_factory=list)
    category: str = "other"

    @property
    def num(self) -> int:
        return int(self.id.split("-", 1)[1])

    @property
    def raw_block(self) -> str:
        """The entry exactly as it appears in SUBAGENT_PROMPTS_LOG.md."""
        return "\n".join([self.header_line, *self.body_lines]).rstrip() + "\n"


# --------------------------------------------------------------------------- #
# Parsing
# --------------------------------------------------------------------------- #


def categorize(harness: str, model: str) -> str:
    """Map a (harness, model) pair to a category key."""
    h = (harness or "").lower()
    m = (model or "").lower()
    if "colab" in h or "colab" in m or "colab/" in m or "qwen" in m:
        return "qwen-colab"
    if "cline" in h or "cline" in m:
        return "cline"
    if "opencode" in h or "opencode" in m or "deepseek" in m:
        return "opencode"
    if "antigravity" in h or "invoke_subagent" in h or "send_message" in h:
        return "antigravity-subagents"
    return "other"


def parse_entries(log_text: str) -> list[Entry]:
    lines = log_text.splitlines()
    starts = [i for i, line in enumerate(lines) if line.startswith("### SA-")]
    entries: list[Entry] = []
    for n, start in enumerate(starts):
        end = starts[n + 1] if n + 1 < len(starts) else len(lines)
        header = lines[start]
        m = HEADER_RE.match(header)
        if not m:
            raise ValueError(f"Unparseable entry header: {header[:160]!r}")
        body = lines[start + 1:end]
        # Strip the trailing "---" separator that belongs to the source layout.
        trimmed = list(body)
        while trimmed and trimmed[-1].strip() in ("", "---"):
            trimmed.pop()

        status = ""
        for line in trimmed:
            sm = STATUS_RE.match(line)
            if sm:
                status = sm.group("status")
                break

        entry = Entry(
            id=m.group("id"),
            timestamp=m.group("timestamp"),
            harness=m.group("harness"),
            model=m.group("model"),
            effort=m.group("effort"),
            role=m.group("role"),
            target=m.group("target") or "",
            target_note=m.group("target_note") or "",
            status=status,
            header_line=header,
            body_lines=trimmed,
        )
        entry.category = categorize(entry.harness, entry.model)
        entries.append(entry)
    entries.sort(key=lambda e: e.num)
    return entries


# --------------------------------------------------------------------------- #
# Helpers
# --------------------------------------------------------------------------- #


def md_cell(value: str) -> str:
    """Escape a value for a Markdown table cell."""
    return (value or "—").replace("|", "\\|").replace("\n", " ").strip() or "—"


def id_range(entries: list[Entry]) -> str:
    if not entries:
        return "—"
    first, last = entries[0].id, entries[-1].id
    return first if first == last else f"{first} – {last}"


def id_list(entries: list[Entry], limit: int = 8) -> str:
    ids = [e.id for e in entries]
    if len(ids) <= limit:
        return ", ".join(ids) if ids else "—"
    return ", ".join(ids[:limit]) + f", … (+{len(ids) - limit} more)"


def short_model(model: str) -> str:
    """Compact, stable model key for summary tables."""
    m = model.strip()
    extra = ""
    if " + Nano Banana" in m:
        m, tail = m.split(" + Nano Banana", 1)
        extra = " + Nano Banana"
        del tail
    if "/" in m and " (" in m:
        # Provider-prefixed model id (e.g. "colab/qwen3.5-35b-a3b-int4 (Colab A100 vLLM)"):
        # keep the actual id, drop the human-readable description.
        key = m.split(" (", 1)[0]
    else:
        ids = re.findall(r"\(([^()]+)\)\s*$", m)
        key = ids[-1] if ids else m
    return key.strip() + extra


def normalize_role(role: str) -> str:
    """Strip dynamic suffixes so role counts are meaningful."""
    r = re.sub(r"\s*\(from [0-9a-fA-F]+\)\s*$", "", role)
    r = re.sub(r"\s*\(Round \d+[^)]*\)\s*$", "", r)
    r = re.sub(r"\s*\(DEC-\d+[^)]*\)\s*$", "", r)
    return r.strip() or role


def count_by(items: list[Entry], keyfn) -> list[tuple[str, int]]:
    counts: dict[str, int] = {}
    for item in items:
        k = keyfn(item)
        counts[k] = counts.get(k, 0) + 1
    return sorted(counts.items(), key=lambda kv: (-kv[1], kv[0].lower()))


def now_stamp() -> str:
    tz = datetime.timezone(datetime.timedelta(hours=6))
    return datetime.datetime.now(tz).strftime("%Y-%m-%d %H:%M (+06:00)")


def atomic_write(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=f".{path.name}.", suffix=".tmp", dir=str(path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(content)
        os.chmod(tmp_name, 0o644)
        os.replace(tmp_name, path)
    except BaseException:
        try:
            os.unlink(tmp_name)
        except OSError:
            pass
        raise


# --------------------------------------------------------------------------- #
# Rendering
# --------------------------------------------------------------------------- #


def render_summary_tables(entries: list[Entry], include_roles: bool) -> str:
    out: list[str] = []
    out.append("| Model | Entries |")
    out.append("|---|---:|")
    for model, count in count_by(entries, lambda e: short_model(e.model)):
        out.append(f"| `{md_cell(model)}` | {count} |")
    out.append("")

    if include_roles:
        out.append("### Counts by role")
        out.append("")
        out.append("_Dynamic suffixes such as `(from <id>)` and `(Round 2 Grilling)` are stripped so counts group cleanly; exact role text is preserved in each entry below._")
        out.append("")
        out.append("| Role | Entries |")
        out.append("|---|---:|")
        for role, count in count_by(entries, lambda e: normalize_role(e.role)):
            out.append(f"| {md_cell(role)} | {count} |")
        out.append("")

    out.append("### Counts by harness")
    out.append("")
    out.append("| Harness | Entries |")
    out.append("|---|---:|")
    for harness, count in count_by(entries, lambda e: e.harness):
        out.append(f"| `{md_cell(harness)}` | {count} |")
    out.append("")

    out.append("### Counts by effort")
    out.append("")
    out.append("| Effort | Entries |")
    out.append("|---|---:|")
    for effort, count in count_by(entries, lambda e: e.effort):
        out.append(f"| `{md_cell(effort)}` | {count} |")
    out.append("")

    out.append("### Counts by dispatch status")
    out.append("")
    out.append("| Status | Entries |")
    out.append("|---|---:|")
    for status, count in count_by(entries, lambda e: e.status or "unknown"):
        out.append(f"| `{md_cell(status)}` | {count} |")
    out.append("")
    return "\n".join(out)


def render_category_file(cat: dict[str, str], entries: list[Entry], stamp: str, total_all: int) -> str:
    is_antigravity = cat["key"] == "antigravity-subagents"
    lines: list[str] = []
    lines.append(f"# {cat['title']}")
    lines.append("")
    lines.append(
        f"> **Auto-generated** by [`app/scripts/categorize_prompts.py`](../../../app/scripts/categorize_prompts.py) "
        "from [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md). "
        "Do not edit by hand — re-run the script (or log a prompt via "
        "`app/scripts/log-delegated-prompt.py`, which refreshes automatically)."
    )
    lines.append(">")
    lines.append(f"> {cat['desc']}")
    lines.append("")
    lines.append(f"- **Category:** {cat['short']}")
    lines.append(f"- **Entries in this file:** {len(entries)}")
    lines.append(f"- **Entry IDs:** {id_range(entries)}")
    lines.append(f"- **Share of all delegated prompts:** {len(entries)} / {total_all}")
    lines.append(f"- **Generated:** {stamp}")
    lines.append(f"- **Index:** [`README.md`](./README.md) · **Source log:** [`../SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md)")
    lines.append("")

    if not entries:
        lines.append("_No entries in this category yet._")
        lines.append("")
        return "\n".join(lines)

    lines.append("## Summary")
    lines.append("")
    lines.append(f"**Total entries: {len(entries)}** ({id_range(entries)})")
    lines.append("")
    lines.append(render_summary_tables(entries, include_roles=is_antigravity))

    if is_antigravity:
        lines.append("### Summary counts — roles × models")
        lines.append("")
        combos = count_by(entries, lambda e: f"{normalize_role(e.role)} | {short_model(e.model)}")
        lines.append("| Role | Model | Entries |")
        lines.append("|---|---|---:|")
        for combo, count in combos:
            role, model = combo.split(" | ", 1)
            lines.append(f"| {md_cell(role)} | `{md_cell(model)}` | {count} |")
        lines.append("")

    lines.append("## Entries")
    lines.append("")
    lines.append("_Each entry below reproduces the original `SA-NNN` header (ID, timestamp, harness, model, effort, role, target), the verbatim blockquoted prompt, and the dispatch status exactly as recorded in the source log._")
    lines.append("")
    for entry in entries:
        lines.append("---")
        lines.append("")
        lines.append(entry.raw_block.rstrip())
        lines.append("")
    return "\n".join(lines)


def render_index(all_entries: list[Entry], by_cat: dict[str, list[Entry]], stamp: str) -> str:
    total = len(all_entries)
    present = [c for c in CATEGORIES if c["key"] in PRIMARY_KEYS or by_cat.get(c["key"])]
    lines: list[str] = []
    lines.append("# Delegated AI Prompts — Categorized Index")
    lines.append("")
    lines.append(
        "> **Auto-generated** by [`app/scripts/categorize_prompts.py`](../../../app/scripts/categorize_prompts.py) "
        "from [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md). "
        "Do not edit by hand — re-run the script (or log a prompt via "
        "`app/scripts/log-delegated-prompt.py`, which refreshes automatically)."
    )
    lines.append("")
    lines.append(
        "This folder splits every delegated prompt (`SA-NNN`) recorded in the source log into one Markdown file per "
        "agent category. Every entry keeps its original ID, timestamp, harness, model, effort, role, target, dispatch "
        "status, and verbatim prompt text."
    )
    lines.append("")
    lines.append(f"- **Total delegated prompts:** {total} ({id_range(all_entries)})")
    lines.append(f"- **Generated:** {stamp}")
    lines.append("- **Source log (never modified here):** [`../SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md)")
    lines.append("")

    lines.append("## Live counts per category")
    lines.append("")
    lines.append("| Category | File | Entries | Entry IDs | Models |")
    lines.append("|---|---|---:|---|---|")
    for cat in present:
        entries = by_cat.get(cat["key"], [])
        models = ", ".join(f"`{md_cell(m)}`" for m, _ in count_by(entries, lambda e: short_model(e.model))) or "—"
        lines.append(
            f"| {md_cell(cat['short'])} | [`{cat['slug']}.md`](./{cat['slug']}.md) | {len(entries)} | {id_list(entries)} | {models} |"
        )
    lines.append(f"| **Total** | — | **{total}** | {id_range(all_entries)} | — |")
    lines.append("")

    lines.append("## Category breakdown")
    lines.append("")
    for cat in present:
        entries = by_cat.get(cat["key"], [])
        lines.append(f"### {cat['short']} — `{cat['slug']}.md` ({len(entries)})")
        lines.append("")
        lines.append(f"{cat['desc']} See [`{cat['slug']}.md`](./{cat['slug']}.md).")
        lines.append("")
        if not entries:
            lines.append("_No entries yet._")
            lines.append("")
            continue
        lines.append("| Model | Entries |")
        lines.append("|---|---:|")
        for model, count in count_by(entries, lambda e: short_model(e.model)):
            lines.append(f"| `{md_cell(model)}` | {count} |")
        lines.append("")
        if cat["key"] == "antigravity-subagents":
            lines.append("| Role | Entries |")
            lines.append("|---|---:|")
            for role, count in count_by(entries, lambda e: normalize_role(e.role)):
                lines.append(f"| {md_cell(role)} | {count} |")
            lines.append("")

    lines.append("## Regenerating")
    lines.append("")
    lines.append("```bash")
    lines.append("python3 app/scripts/categorize_prompts.py")
    lines.append("```")
    lines.append("")
    lines.append(
        "`app/scripts/log-delegated-prompt.py` (used by the Antigravity `PostToolUse` hook "
        "`.agents/hooks/log-subagent-prompt.py` and by the OpenCode / Qwen-Colab / Cline runners) calls this script "
        "automatically after appending each new `SA-NNN` entry."
    )
    lines.append("")
    lines.append("---")
    lines.append("")
    lines.append("_Category files in this folder:_ " + " · ".join(f"[`{c['slug']}.md`](./{c['slug']}.md)" for c in present))
    lines.append("")
    return "\n".join(lines)


# --------------------------------------------------------------------------- #
# Entry point
# --------------------------------------------------------------------------- #


def generate(repo_root: Path, log_path: Path | None = None, out_dir: Path | None = None) -> dict[str, int]:
    log_path = log_path or (repo_root / "docs" / "prompts" / "SUBAGENT_PROMPTS_LOG.md")
    out_dir = out_dir or (repo_root / "docs" / "prompts" / "by-category")
    if not log_path.is_file():
        raise FileNotFoundError(f"Source log not found: {log_path}")

    entries = parse_entries(log_path.read_text(encoding="utf-8"))
    by_cat: dict[str, list[Entry]] = {c["key"]: [] for c in CATEGORIES}
    for entry in entries:
        by_cat.setdefault(entry.category, []).append(entry)

    stamp = now_stamp()
    out_dir.mkdir(parents=True, exist_ok=True)

    counts: dict[str, int] = {}
    for cat in CATEGORIES:
        cat_entries = by_cat.get(cat["key"], [])
        target = out_dir / f"{cat['slug']}.md"
        if cat["key"] == "other" and not cat_entries:
            # Keep the folder clean unless an unknown harness actually appears.
            if target.exists():
                target.unlink()
            counts[cat["key"]] = 0
            continue
        atomic_write(target, render_category_file(cat, cat_entries, stamp, len(entries)))
        counts[cat["key"]] = len(cat_entries)

    atomic_write(out_dir / "README.md", render_index(entries, by_cat, stamp))
    return counts


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("--repo-root", type=Path, default=None, help="Repository root (defaults to two levels above this script)")
    p.add_argument("--log", type=Path, default=None, help="Path to SUBAGENT_PROMPTS_LOG.md (defaults to <repo-root>/docs/prompts/SUBAGENT_PROMPTS_LOG.md)")
    p.add_argument("--out-dir", type=Path, default=None, help="Output directory (defaults to <repo-root>/docs/prompts/by-category)")
    p.add_argument("--quiet", action="store_true", help="Suppress the summary line")
    args = p.parse_args()

    repo_root = args.repo_root or Path(__file__).resolve().parent.parent.parent
    counts = generate(repo_root, log_path=args.log, out_dir=args.out_dir)
    if not args.quiet:
        total = sum(counts.values())
        parts = ", ".join(f"{k}={v}" for k, v in counts.items() if v or k != "other")
        out_dir = args.out_dir or (repo_root / "docs" / "prompts" / "by-category")
        print(f"[categorize-prompts] {total} entries -> {out_dir} ({parts})")


if __name__ == "__main__":
    main()
