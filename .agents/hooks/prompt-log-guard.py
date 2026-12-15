#!/usr/bin/env python3
"""Antigravity PreInvocation hook (turn-start only, invocationNum == 0):
Automatically reminds the agent to log the new user prompt verbatim into
prompts/PROMPTS_LOG.md so the human never has to remind it."""

import json
import os
import re
import sys
from pathlib import Path


def main() -> None:
    try:
        payload = json.load(sys.stdin)
    except Exception:
        print("{}")
        return

    # Fire strictly once per user turn (invocationNum == 0) to avoid noise across tool rounds
    if int(payload.get("invocationNum") or 0) != 0:
        print("{}")
        return

    raw_input = str(payload.get("lastUserInput") or "").strip()
    if not raw_input:
        print("{}")
        return

    # Extract clean snippet for presence check
    m = re.search(r"<USER_REQUEST>\s*(.*?)\s*</USER_REQUEST>", raw_input, re.DOTALL)
    user_text = (m.group(1) if m else raw_input).strip()
    snippet = " ".join(user_text.split())[:48]
    if len(snippet) < 6:
        print("{}")
        return

    workspace = payload.get("cwd") or (payload.get("workspacePaths") or [os.getcwd()])[0]
    log_path = Path(workspace) / "docs" / "prompts" / "PROMPTS_LOG.md"
    if log_path.is_file():
        existing = " ".join(log_path.read_text(encoding="utf-8", errors="replace").split())
        if snippet in existing:
            print("{}")
            return

    out = {
        "injectSteps": [
            {
                "systemMessage": {
                    "systemMessage": (
                        "[HAAT PROMPT-LOG GUARD] Remember AGENTS.md Rule 1: append this turn's "
                        "user prompt VERBATIM to docs/prompts/PROMPTS_LOG.md now, and fill in its "
                        "1-3 line Outcome before ending the turn."
                    )
                }
            }
        ],
        "terminationBehavior": "",
    }
    print(json.dumps(out))


if __name__ == "__main__":
    main()
