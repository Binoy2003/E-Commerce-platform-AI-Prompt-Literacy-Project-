#!/usr/bin/env python3
"""Antigravity PostToolUse hook (matcher: invoke_subagent|send_message):
Automatically appends every prompt sent to Antigravity sub-agents verbatim into
docs/prompts/SUBAGENT_PROMPTS_LOG.md (P-021 / P-022) with secret redaction."""

import json
import os
import subprocess
import sys
from pathlib import Path


def main() -> None:
    try:
        payload = json.load(sys.stdin)
    except Exception:
        print("{}")
        return

    workspace = payload.get("cwd") or (payload.get("workspacePaths") or [os.getcwd()])[0]
    root = Path(workspace)
    logger = root / "app" / "scripts" / "log-delegated-prompt.py"
    if not logger.is_file():
        print("{}")
        return

    tc = payload.get("toolCall") or {}
    name = str(tc.get("name") or "")
    args = tc.get("args") or {}
    err = str(payload.get("error") or "")

    if name == "invoke_subagent":
        prompt_text = str(args.get("Prompt") or "").strip()
        role = str(args.get("Role") or args.get("TypeName") or "subagent")
        model = str(args.get("Model") or "inherit")
        target = f"type:{args.get('TypeName', 'unknown')} workspace:{args.get('Workspace', 'inherit')}"
    elif name == "send_message":
        prompt_text = str(args.get("Message") or "").strip()
        role = "follow-up message"
        model = "existing-subagent"
        target = f"recipient:{args.get('Recipient', 'unknown')}"
    else:
        print("{}")
        return

    if prompt_text:
        status = f"error ({err})" if err else "dispatched"
        try:
            subprocess.run(
                [
                    "python3",
                    str(logger),
                    "--engine",
                    f"antigravity:{name}",
                    "--model",
                    model,
                    "--role",
                    role,
                    "--target",
                    target,
                    "--status",
                    status,
                    "--prompt",
                    prompt_text,
                    "--repo-root",
                    str(root),
                ],
                cwd=str(root),
                capture_output=True,
                timeout=6,
                check=False,
            )
        except Exception:
            pass

    print("{}")


if __name__ == "__main__":
    main()
