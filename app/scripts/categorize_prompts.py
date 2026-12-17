#!/usr/bin/env python3
"""Categorize every human and delegated AI prompt from BOTH prompt logs into
dedicated Markdown files under docs/prompts/by-category/ (P-021 / P-022).

Reads (never modifies):

  docs/prompts/SUBAGENT_PROMPTS_LOG.md   (delegated prompts, SA-NNN)
  docs/prompts/PROMPTS_LOG.md            (human main-harness prompts, P-NNN)

Writes:

  docs/prompts/by-category/opencode.md    (OpenCode — human + delegated)
  docs/prompts/by-category/qwen-colab.md  (Qwen on Colab A100 — human + delegated)
  docs/prompts/by-category/cline.md       (Cline — human + delegated)
  docs/prompts/by-category/antigravity.md (Antigravity — human + delegated sub-agents)
  docs/prompts/by-category/README.md      (index with live counts per category)
  docs/prompts/by-category/other.md       (only if an unknown harness appears)

Every entry is reproduced verbatim with its source log id (P-NNN or SA-NNN),
timestamp, harness, model, effort, role/session/target/status, and verbatim
blockquoted prompt. Each category file splits entries into clear Human Prompts
and Delegated Prompts sections with counts, and tags every entry with its
canonical harness tag (OpenCode, Qwen, Cline, Antigravity).

This script is the single source of truth for the by-category files. It is
invoked directly (`python3 app/scripts/categorize_prompts.py`) and automatically
by app/scripts/log-delegated-prompt.py and app/scripts/log-human-prompt.py after
every new SA-NNN / P-NNN entry is appended.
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
        "tag": "OpenCode",
        "title": "OpenCode Prompts (Human + Delegated)",
        "short": "OpenCode",
        "desc": "All prompts for the OpenCode harness — human main-harness prompts (`P-NNN`) and delegated worker prompts (`SA-NNN`, `opencode/deepseek-v4.1-flash-free`, Tier-0A).",
    },
    {
        "key": "qwen-colab",
        "slug": "qwen-colab",
        "tag": "Qwen",
        "title": "Qwen (Colab A100) Prompts (Human + Delegated)",
        "short": "Qwen Colab (Tier-0)",
        "desc": "All prompts for the Qwen harness — Qwen3.5-35B-A3B served by vLLM on Colab A100 via the OpenCode CLI (human + delegated).",
    },
    {
        "key": "cline",
        "slug": "cline",
        "tag": "Cline",
        "title": "Cline Prompts (Human + Delegated)",
        "short": "Cline (Tier-0B)",
        "desc": "All prompts for the Cline harness — human main-harness prompts and delegated free Cline CLI worker prompts (Tier-0B).",
    },
    {
        "key": "antigravity",
        "slug": "antigravity",
        "tag": "Antigravity",
        "title": "Antigravity Prompts (Human + Delegated Sub-Agents)",
        "short": "Antigravity (human + sub-agents)",
        "desc": "All prompts for the Antigravity harness — human main-harness prompts (`P-NNN`) plus sub-agent prompts sent via `invoke_subagent` and `send_message` (`SA-NNN`: Orchestrator, Council seats, Photographers, Verifiers, QA Testers, Security Hunters, Feature Finders, replies).",
    },
    {
        "key": "other",
        "slug": "other",
        "tag": "Other",
        "title": "Other Prompts (Human + Delegated)",
        "short": "Other / unclassified",
        "desc": "Entries whose harness/model did not match a known category.",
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
HUMAN_HEADER_RE = re.compile(
    r"^### (?P<id>P-\d+) · (?P<timestamp>.+?) · Harness: `(?P<harness>[^`]+)`"
    r" · Model: `(?P<model>[^`]+)` · Effort: `(?P<effort>[^`]+)`"
    r"(?: · Session `(?P<session>[^`]*)`)?\s*$"
)
ENTRY_START_RE = re.compile(r"^### (?:SA|P)-\d+")
STATUS_RE = re.compile(r"^\*\*Dispatch Status:\*\* `(?P<status>.*)`\s*$")
OUTCOME_RE = re.compile(r"^\*\*Outcome:\*\*\s*(?P<outcome>.*)$")
PROMPT_MARKER = "**Delegated Prompt (verbatim):**"


@dataclass
class Entry:
    id: str
    source: str  # "human" (PROMPTS_LOG.md) | "delegated" (SUBAGENT_PROMPTS_LOG.md)
    timestamp: str
    harness: str
    model: str
    effort: str
    role: str = ""
    session: str = ""
    target: str = ""
    target_note: str = ""
    status: str = ""
    header_line: str = ""
    body_lines: list[str] = field(default_factory=list)
    category: str = "other"

    @property
    def num(self) -> int:
        return int(self.id.split("-", 1)[1])

    @property
    def is_human(self) -> bool:
        return self.source == "human"

    @property
    def source_label(self) -> str:
        return "Human prompt" if self.is_human else "Delegated prompt"

    @property
    def harness_tag(self) -> str:
        return CATEGORY_BY_KEY.get(self.category, CATEGORY_BY_KEY["other"])["tag"]

    @property
    def status_label(self) -> str:
        if self.status:
            return self.status
        return "logged (human prompt)" if self.is_human else "unknown"

    @property
    def raw_block(self) -> str:
        """The entry exactly as it appears in its source log."""
        return "\n".join([self.header_line, *self.body_lines]).rstrip() + "\n"


# --------------------------------------------------------------------------- #
# Parsing
# --------------------------------------------------------------------------- #


def categorize(harness: str, model: str) -> str:
    """Map a (harness, model) pair to a category key."""
    h = (harness or "").lower()
    m = (model or "").lower()
    if "colab" in h or "colab" in m or "colab/" in m or "qwen" in m or "qwen" in h:
        return "qwen-colab"
    if "cline" in h or "cline" in m:
        return "cline"
    if "opencode" in h or "opencode" in m or "deepseek" in m:
        return "opencode"
    if "antigravity" in h or "invoke_subagent" in h or "send_message" in h:
        return "antigravity"
    return "other"


def parse_entries(log_text: str, source: str = "delegated") -> list[Entry]:
    lines = log_text.splitlines()
    starts = [i for i, line in enumerate(lines) if ENTRY_START_RE.match(line)]
    entries: list[Entry] = []
    for n, start in enumerate(starts):
        end = starts[n + 1] if n + 1 < len(starts) else len(lines)
        header = lines[start]
        is_human = header.startswith("### P-")
        m = HUMAN_HEADER_RE.match(header) if is_human else HEADER_RE.match(header)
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

        entry_source = "human" if is_human else source
        entry = Entry(
            id=m.group("id"),
            source=entry_source,
            timestamp=m.group("timestamp"),
            harness=m.group("harness"),
            model=m.group("model"),
            effort=m.group("effort"),
            role=m.groupdict().get("role") or "",
            session=m.groupdict().get("session") or "",
            target=m.groupdict().get("target") or "",
            target_note=m.groupdict().get("target_note") or "",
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
        return key.strip() + extra
    if "/" in m:
        return m + extra
    ids = re.findall(r"\(([^()]+)\)\s*$", m)
    if ids:
        cand = ids[-1].strip()
        # Only treat the final parenthesis as a model ID when it looks like one
        # (lowercase slug containing a digit + hyphen), not an effort label like
        # "(Medium)" or "(High)" in human log model names.
        if re.search(r"\d", cand) and "-" in cand and cand == cand.lower():
            return cand + extra
    return m + extra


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
    human = [e for e in entries if e.is_human]
    delegated = [e for e in entries if not e.is_human]

    out: list[str] = []
    out.append("### Counts by source")
    out.append("")
    out.append("| Source | Entries |")
    out.append("|---|---:|")
    out.append(f"| Human prompts (`P-NNN`, `PROMPTS_LOG.md`) | {len(human)} |")
    out.append(f"| Delegated prompts (`SA-NNN`, `SUBAGENT_PROMPTS_LOG.md`) | {len(delegated)} |")
    out.append("")

    out.append("### Counts by model")
    out.append("")
    out.append("| Model | Entries |")
    out.append("|---|---:|")
    for model, count in count_by(entries, lambda e: short_model(e.model)):
        out.append(f"| `{md_cell(model)}` | {count} |")
    out.append("")

    out.append("### Counts by harness tag")
    out.append("")
    out.append("| Harness tag | Entries |")
    out.append("|---|---:|")
    for tag, count in count_by(entries, lambda e: e.harness_tag):
        out.append(f"| `{md_cell(tag)}` | {count} |")
    out.append("")

    if include_roles:
        out.append("### Counts by role (delegated prompts)")
        out.append("")
        out.append("_Dynamic suffixes such as `(from <id>)` and `(Round 2 Grilling)` are stripped so counts group cleanly; exact role text is preserved in each entry below._")
        out.append("")
        out.append("| Role | Entries |")
        out.append("|---|---:|")
        for role, count in count_by([e for e in delegated if e.role], lambda e: normalize_role(e.role)):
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

    out.append("### Counts by status")
    out.append("")
    out.append("| Status | Entries |")
    out.append("|---|---:|")
    for status, count in count_by(entries, lambda e: e.status_label):
        out.append(f"| `{md_cell(status)}` | {count} |")
    out.append("")
    return "\n".join(out)


def render_entry_section(entries: list[Entry], heading: str, intro: str, empty: str) -> list[str]:
    lines: list[str] = []
    lines.append(f"## {heading} — {len(entries)}")
    lines.append("")
    lines.append(intro)
    lines.append("")
    if not entries:
        lines.append(empty)
        lines.append("")
        return lines
    for entry in entries:
        lines.append("---")
        lines.append("")
        lines.append(
            f"**Harness tag:** `{entry.harness_tag}` · **Source:** {entry.source_label} (`{entry.id}`)"
        )
        lines.append("")
        lines.append(entry.raw_block.rstrip())
        lines.append("")
    return lines


def render_category_file(cat: dict[str, str], entries: list[Entry], stamp: str, total_all: int) -> str:
    human = [e for e in entries if e.is_human]
    delegated = [e for e in entries if not e.is_human]

    lines: list[str] = []
    lines.append(f"# {cat['title']}")
    lines.append("")
    lines.append(
        f"> **Auto-generated** by [`app/scripts/categorize_prompts.py`](../../../app/scripts/categorize_prompts.py) "
        "from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md) (human prompts) and "
        "[`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md) (delegated prompts). "
        "Do not edit by hand — re-run the script (or log a prompt via "
        "`app/scripts/log-human-prompt.py` / `app/scripts/log-delegated-prompt.py`, which refresh automatically)."
    )
    lines.append(">")
    lines.append(f"> {cat['desc']}")
    lines.append("")
    lines.append(f"- **Category:** {cat['short']}")
    lines.append(f"- **Harness tag:** `{cat['tag']}`")
    lines.append(f"- **Entries in this file:** {len(entries)}")
    lines.append(f"- **Human prompts (`P-NNN`):** {len(human)}")
    lines.append(f"- **Delegated prompts (`SA-NNN`):** {len(delegated)}")
    lines.append(f"- **Entry IDs:** {id_range(human)} (human) · {id_range(delegated)} (delegated)")
    lines.append(f"- **Share of all prompts:** {len(entries)} / {total_all}")
    lines.append(f"- **Generated:** {stamp}")
    lines.append(
        "- **Index:** [`README.md`](./README.md) · **Source logs:** "
        "[`../PROMPTS_LOG.md`](../PROMPTS_LOG.md) · [`../SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md)"
    )
    lines.append("")

    if not entries:
        lines.append("_No entries in this category yet._")
        lines.append("")
        return "\n".join(lines)

    lines.append("## Summary")
    lines.append("")
    lines.append(f"**Total entries: {len(entries)}** — {len(human)} human (`P-NNN`) + {len(delegated)} delegated (`SA-NNN`)")
    lines.append("")
    lines.append(render_summary_tables(entries, include_roles=(cat["key"] == "antigravity")))

    if cat["key"] == "antigravity" and delegated:
        lines.append("### Summary counts — roles × models (delegated)")
        lines.append("")
        combos = count_by(delegated, lambda e: f"{normalize_role(e.role)} | {short_model(e.model)}")
        lines.append("| Role | Model | Entries |")
        lines.append("|---|---|---:|")
        for combo, count in combos:
            role, model = combo.split(" | ", 1)
            lines.append(f"| {md_cell(role)} | `{md_cell(model)}` | {count} |")
        lines.append("")

    lines.extend(
        render_entry_section(
            human,
            "Human Prompts (`P-NNN`)",
            "_Main-harness user prompts copied verbatim from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md). Each entry preserves its original `P-NNN` header and verbatim prompt/outcome._",
            "_No human prompts recorded for this harness yet._",
        )
    )
    lines.extend(
        render_entry_section(
            delegated,
            "Delegated Prompts (`SA-NNN`)",
            "_Delegated prompts copied verbatim from [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md). Each entry preserves its original `SA-NNN` header (ID, timestamp, harness, model, effort, role, target), verbatim prompt, and dispatch status._",
            "_No delegated prompts recorded for this harness yet._",
        )
    )

    return "\n".join(lines)


def render_index(
    delegated_all: list[Entry],
    human_all: list[Entry],
    by_cat: dict[str, list[Entry]],
    stamp: str,
) -> str:
    total = len(delegated_all) + len(human_all)
    present = [c for c in CATEGORIES if c["key"] in PRIMARY_KEYS or by_cat.get(c["key"])]
    lines: list[str] = []
    lines.append("# AI Prompts — Categorized Index")
    lines.append("")
    lines.append(
        "> **Auto-generated** by [`app/scripts/categorize_prompts.py`](../../../app/scripts/categorize_prompts.py) "
        "from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md) (human prompts) and "
        "[`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md) (delegated prompts). "
        "Do not edit by hand — re-run the script (or log a prompt via "
        "`app/scripts/log-human-prompt.py` / `app/scripts/log-delegated-prompt.py`, which refresh automatically)."
    )
    lines.append("")
    lines.append(
        "This folder splits every recorded prompt — human main-harness prompts (`P-NNN`) and delegated "
        "sub-agent / CLI worker prompts (`SA-NNN`) — into one Markdown file per harness category, with "
        "clear Human and Delegated sections and counts. Every entry keeps its original header fields and "
        "verbatim prompt text."
    )
    lines.append("")
    lines.append(f"- **Total prompts:** {total} ({len(human_all)} human `P-NNN` + {len(delegated_all)} delegated `SA-NNN`)")
    lines.append(f"- **Human prompt IDs:** {id_range(human_all)} · **Delegated prompt IDs:** {id_range(delegated_all)}")
    lines.append(f"- **Generated:** {stamp}")
    lines.append(
        "- **Source logs (never modified here):** [`../PROMPTS_LOG.md`](../PROMPTS_LOG.md) · "
        "[`../SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md)"
    )
    lines.append("")

    lines.append("## Live counts per category")
    lines.append("")
    lines.append("| Category | Harness tag | File | Human | Delegated | Total | Entry IDs | Models |")
    lines.append("|---|---|---|---:|---:|---:|---|---|")
    for cat in present:
        entries = by_cat.get(cat["key"], [])
        human = [e for e in entries if e.is_human]
        delegated = [e for e in entries if not e.is_human]
        models = ", ".join(f"`{md_cell(m)}`" for m, _ in count_by(entries, lambda e: short_model(e.model))) or "—"
        ids = f"{id_range(human)} (P) · {id_range(delegated)} (SA)"
        lines.append(
            f"| {md_cell(cat['short'])} | `{cat['tag']}` | [`{cat['slug']}.md`](./{cat['slug']}.md) | "
            f"{len(human)} | {len(delegated)} | {len(entries)} | {ids} | {models} |"
        )
    lines.append(
        f"| **Total** | — | — | **{len(human_all)}** | **{len(delegated_all)}** | **{total}** | "
        f"{id_range(human_all)} (P) · {id_range(delegated_all)} (SA) | — |"
    )
    lines.append("")

    lines.append("## Category breakdown")
    lines.append("")
    for cat in present:
        entries = by_cat.get(cat["key"], [])
        human = [e for e in entries if e.is_human]
        delegated = [e for e in entries if not e.is_human]
        lines.append(
            f"### {cat['short']} — `{cat['slug']}.md` "
            f"({len(entries)} total: {len(human)} human + {len(delegated)} delegated)"
        )
        lines.append("")
        lines.append(f"{cat['desc']} See [`{cat['slug']}.md`](./{cat['slug']}.md).")
        lines.append("")
        if not entries:
            lines.append("_No entries yet._")
            lines.append("")
            continue
        lines.append("| Source | Entries | Entry IDs |")
        lines.append("|---|---:|---|")
        lines.append(f"| Human prompts (`P-NNN`) | {len(human)} | {id_list(human)} |")
        lines.append(f"| Delegated prompts (`SA-NNN`) | {len(delegated)} | {id_list(delegated)} |")
        lines.append("")
        lines.append("| Model | Entries |")
        lines.append("|---|---:|")
        for model, count in count_by(entries, lambda e: short_model(e.model)):
            lines.append(f"| `{md_cell(model)}` | {count} |")
        lines.append("")
        if cat["key"] == "antigravity" and delegated:
            lines.append("| Role (delegated) | Entries |")
            lines.append("|---|---:|")
            for role, count in count_by(delegated, lambda e: normalize_role(e.role)):
                lines.append(f"| {md_cell(role)} | {count} |")
            lines.append("")

    lines.append("## Regenerating")
    lines.append("")
    lines.append("```bash")
    lines.append("python3 app/scripts/categorize_prompts.py")
    lines.append("```")
    lines.append("")
    lines.append(
        "`app/scripts/log-delegated-prompt.py` and `app/scripts/log-human-prompt.py` call this script "
        "automatically after appending each new `SA-NNN` / `P-NNN` entry. The Antigravity `PostToolUse` hook "
        "`.agents/hooks/log-subagent-prompt.py` and the OpenCode / Qwen-Colab / Cline runners use "
        "`log-delegated-prompt.py`; direct OpenCode / Cline / Qwen main-harness sessions use `log-human-prompt.py` "
        "(configured in `opencode.json` and `.clinerules`)."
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


def generate(
    repo_root: Path,
    log_path: Path | None = None,
    out_dir: Path | None = None,
    human_log_path: Path | None = None,
) -> dict[str, int]:
    delegated_path = log_path or (repo_root / "docs" / "prompts" / "SUBAGENT_PROMPTS_LOG.md")
    human_path = human_log_path or (repo_root / "docs" / "prompts" / "PROMPTS_LOG.md")
    out_dir = out_dir or (repo_root / "docs" / "prompts" / "by-category")

    if not delegated_path.is_file() and not human_path.is_file():
        raise FileNotFoundError(
            f"Prompt logs not found: {delegated_path} and {human_path}"
        )

    delegated_entries = parse_entries(
        delegated_path.read_text(encoding="utf-8") if delegated_path.is_file() else "",
        source="delegated",
    )
    human_entries = parse_entries(
        human_path.read_text(encoding="utf-8") if human_path.is_file() else "",
        source="human",
    )

    all_entries = delegated_entries + human_entries
    by_cat: dict[str, list[Entry]] = {c["key"]: [] for c in CATEGORIES}
    for entry in all_entries:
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
        atomic_write(target, render_category_file(cat, cat_entries, stamp, len(all_entries)))
        counts[cat["key"]] = len(cat_entries)

    # Remove the legacy antigravity file name from older generated layouts.
    legacy = out_dir / "antigravity-subagents.md"
    if legacy.exists():
        legacy.unlink()

    atomic_write(out_dir / "README.md", render_index(delegated_entries, human_entries, by_cat, stamp))
    return counts


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("--repo-root", type=Path, default=None, help="Repository root (defaults to two levels above this script)")
    p.add_argument(
        "--log",
        type=Path,
        default=None,
        help="Path to SUBAGENT_PROMPTS_LOG.md (defaults to <repo-root>/docs/prompts/SUBAGENT_PROMPTS_LOG.md)",
    )
    p.add_argument(
        "--human-log",
        type=Path,
        default=None,
        help="Path to PROMPTS_LOG.md (defaults to <repo-root>/docs/prompts/PROMPTS_LOG.md)",
    )
    p.add_argument("--out-dir", type=Path, default=None, help="Output directory (defaults to <repo-root>/docs/prompts/by-category)")
    p.add_argument("--quiet", action="store_true", help="Suppress the summary line")
    args = p.parse_args()

    repo_root = args.repo_root or Path(__file__).resolve().parent.parent.parent
    counts = generate(repo_root, log_path=args.log, out_dir=args.out_dir, human_log_path=args.human_log)
    if not args.quiet:
        total = sum(counts.values())
        parts = ", ".join(f"{k}={v}" for k, v in counts.items() if v or k != "other")
        out_dir = args.out_dir or (repo_root / "docs" / "prompts" / "by-category")
        print(f"[categorize-prompts] {total} entries -> {out_dir} ({parts})")


if __name__ == "__main__":
    main()
