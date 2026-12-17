#!/usr/bin/env python3
"""Antigravity PostToolUse hook (matcher: invoke_subagent|send_message):
Automatically appends every prompt sent to Antigravity sub-agents verbatim into
docs/prompts/SUBAGENT_PROMPTS_LOG.md (P-021 / P-022 / P-032) with Harness name,
resolved Model name, and secret redaction."""

import json
import os
import subprocess
import sys
from pathlib import Path

MODEL_LABELS = {
    "gemini-4-neon-medium": "Gemini 4 Neon (Medium) (gemini-4-neon-medium)",
    "gemini-4-neon-xhigh": "Gemini 4 Neon (XHigh) (gemini-4-neon-xhigh)",
    "gemini-4-hydrogen-medium": "Gemini 4 Hydrogen (Medium) (gemini-4-hydrogen-medium)",
    "gemini-4-hydrogen-high": "Gemini 4 Hydrogen (High) (gemini-4-hydrogen-high)",
    "gemini-4-hydrogen-xhigh": "Gemini 4 Hydrogen (XHigh) (gemini-4-hydrogen-xhigh)",
    "claude-opus-5-5-high": "Claude Opus 5.5 (High) (claude-opus-5-5-high)",
    "gemini-4-hydrogen-tiered-xhigh": "Gemini 4 Pro / Hydrogen Tiered XHigh (gemini-4-hydrogen-tiered-xhigh)",
    "gemini-4-hydrogen-tiered-high": "Gemini 4 Flash / Hydrogen Tiered High (gemini-4-hydrogen-tiered-high)",
    "gemini-3.5-flash-lite": "Gemini 3.5 Flash Lite (gemini-3.5-flash-lite)",
    "pro": "Gemini 4 Pro / Hydrogen Tiered XHigh (gemini-4-hydrogen-tiered-xhigh)",
    "flash": "Gemini 4 Flash / Hydrogen Tiered High (gemini-4-hydrogen-tiered-high)",
    "flash_lite": "Gemini 3.5 Flash Lite (gemini-3.5-flash-lite)",
}


def format_model(raw: str) -> str:
    clean = (raw or "").strip()
    if not clean:
        return "unknown"
    return MODEL_LABELS.get(clean, clean)


def infer_effort(model_str: str) -> str:
    low = (model_str or "").lower()
    if "xhigh" in low:
        return "XHigh"
    if "high" in low:
        return "High"
    if "medium" in low:
        return "Medium"
    if "low" in low:
        return "Low"
    return "Default"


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
    caller_model = str(payload.get("modelName") or "").strip()
    caller_conv = str(payload.get("conversationId") or "").strip()

    if name == "invoke_subagent":
        prompt_text = str(args.get("Prompt") or "").strip()
        role = str(args.get("Role") or args.get("TypeName") or "subagent")
        type_name = str(args.get("TypeName") or "unknown")
        req_model = str(args.get("Model") or "inherit")
        if req_model == "inherit":
            if type_name == "image-generator":
                model = f"{MODEL_LABELS['flash']} + Nano Banana (generate_image)"
            else:
                model = format_model(caller_model or "inherit")
        else:
            model = format_model(req_model)
        harness = "Antigravity (invoke_subagent)"
        target = f"type:{type_name} workspace:{args.get('Workspace', 'inherit')}"
    elif name == "send_message":
        prompt_text = str(args.get("Message") or "").strip()
        recipient = str(args.get("Recipient") or "unknown")
        role = f"subagent message (from {caller_conv[:8]})" if caller_conv else "follow-up message"
        model = format_model(caller_model or "existing-subagent")
        harness = "Antigravity (send_message)"
        target = f"recipient:{recipient}"
    else:
        print("{}")
        return

    if prompt_text:
        status = f"error ({err})" if err else "dispatched"
        effort = infer_effort(model)
        try:
            subprocess.run(
                [
                    "python3",
                    str(logger),
                    "--harness",
                    harness,
                    "--model",
                    model,
                    "--effort",
                    effort,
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
