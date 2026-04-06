#!/usr/bin/env python3
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from detect_runtime import detect_runtimes, format_runtime_failure
from render_xhs_cards import main as render_python_main

SCRIPT_DIR = Path(__file__).resolve().parent
NODE_RENDERER = SCRIPT_DIR / "render_xhs_cards_node.mjs"


def run_node_renderer(runtime_command: list[str], forwarded_args: list[str]) -> int:
    completed = subprocess.run(runtime_command + [str(NODE_RENDERER)] + forwarded_args, check=False)
    return completed.returncode


def main(argv: list[str] | None = None) -> int:
    forwarded_args = list(sys.argv[1:] if argv is None else argv)
    print_runtime_report = False
    if "--runtime-report" in forwarded_args:
        forwarded_args.remove("--runtime-report")
        print_runtime_report = True

    report = detect_runtimes()
    if print_runtime_report:
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return 0

    selected_runtime = report["selectedRuntime"]
    if selected_runtime == "node":
        return run_node_renderer(list(report["node"]["command"]), forwarded_args)
    if selected_runtime == "python":
        return render_python_main(forwarded_args)

    sys.stderr.write(format_runtime_failure(report) + "\n")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
