#!/usr/bin/env python3
from __future__ import annotations

import json
import platform
import shutil
import subprocess
import sys

NODE_PLAYWRIGHT_CHECK = (
    "import('playwright')"
    ".then(() => console.log('playwright-ok'))"
    ".catch((error) => { console.error(error && error.message ? error.message : String(error)); process.exit(1); })"
)
PYTHON_PLAYWRIGHT_CHECK = "import playwright; print(playwright.__file__)"
NODE_CANDIDATES = [["node"]]
PYTHON_CANDIDATES = []

for candidate in ([sys.executable], ["python3"], ["python"], ["py", "-3"]):
    if candidate and candidate not in PYTHON_CANDIDATES:
        PYTHON_CANDIDATES.append(candidate)


def run_probe(command: list[str], extra_args: list[str], timeout_seconds: int = 8) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        command + extra_args,
        capture_output=True,
        text=True,
        timeout=timeout_seconds,
        check=False,
    )


def normalize_output(completed: subprocess.CompletedProcess[str]) -> str:
    text = (completed.stdout or "").strip()
    if text:
        return text
    return (completed.stderr or "").strip()


def detect_command(candidates: list[list[str]]) -> dict[str, object]:
    first_available: dict[str, object] | None = None
    for command in candidates:
        executable = shutil.which(command[0])
        if not executable:
            continue
        try:
            result = run_probe(command, ["--version"])
        except OSError as exc:
            info = {
                "available": False,
                "command": command,
                "executable": executable,
                "version": None,
                "adapterReady": False,
                "adapterIssue": str(exc),
            }
            if first_available is None:
                first_available = info
            continue
        if result.returncode == 0:
            info = {
                "available": True,
                "command": command,
                "executable": executable,
                "version": normalize_output(result),
                "adapterReady": False,
                "adapterIssue": None,
            }
            if first_available is None:
                first_available = info
            continue

    if first_available is not None:
        return first_available

    return {
        "available": False,
        "command": None,
        "executable": None,
        "version": None,
        "adapterReady": False,
        "adapterIssue": "runtime not found",
    }


def probe_adapter(runtime_name: str, info: dict[str, object]) -> dict[str, object]:
    if not info["available"]:
        return info

    command = list(info["command"])
    try:
        if runtime_name == "node":
            result = run_probe(command, ["-e", NODE_PLAYWRIGHT_CHECK])
        else:
            result = run_probe(command, ["-c", PYTHON_PLAYWRIGHT_CHECK])
    except (OSError, subprocess.SubprocessError) as exc:
        info["adapterReady"] = False
        info["adapterIssue"] = str(exc)
        return info

    if result.returncode == 0:
        info["adapterReady"] = True
        info["adapterIssue"] = None
    else:
        info["adapterReady"] = False
        info["adapterIssue"] = normalize_output(result) or "adapter dependency check failed"
    return info


def detect_best_runtime(runtime_name: str, candidates: list[list[str]]) -> dict[str, object]:
    best_available: dict[str, object] | None = None
    for candidate in candidates:
        info = probe_adapter(runtime_name, detect_command([candidate]))
        if info["adapterReady"]:
            return info
        if info["available"] and best_available is None:
            best_available = info

    if best_available is not None:
        return best_available
    return probe_adapter(runtime_name, detect_command(candidates))


def install_guidance() -> dict[str, list[str]]:
    system = platform.system().lower()
    if system == "windows":
        return {
            "runtime": [
                "Install Node.js LTS from the official Windows installer, or install Python 3 and enable the launcher.",
                "After installing Python, make sure `python` or `py -3` works in a new terminal.",
            ],
            "nodeAdapter": [
                "Run `npm install playwright` in the skill directory.",
                "Run `npx playwright install chromium` to install the browser.",
            ],
            "pythonAdapter": [
                "Run `python -m pip install playwright` or `py -3 -m pip install playwright`.",
                "Run `python -m playwright install chromium` or `py -3 -m playwright install chromium`.",
            ],
        }
    if system == "darwin":
        return {
            "runtime": [
                "Install Node.js LTS or Python 3 with Homebrew or the official installers.",
                "Open a new terminal after installation so the commands are on PATH.",
            ],
            "nodeAdapter": [
                "Run `npm install playwright` in the skill directory.",
                "Run `npx playwright install chromium` to install the browser.",
            ],
            "pythonAdapter": [
                "Run `python3 -m pip install playwright`.",
                "Run `python3 -m playwright install chromium`.",
            ],
        }

    return {
        "runtime": [
            "Install Node.js LTS or Python 3 with your distro package manager or the official installers.",
            "Open a new shell after installation so the commands are on PATH.",
        ],
        "nodeAdapter": [
            "Run `npm install playwright` in the skill directory.",
            "Run `npx playwright install chromium` to install the browser.",
        ],
        "pythonAdapter": [
            "Run `python3 -m pip install playwright`.",
            "Run `python3 -m playwright install chromium`.",
        ],
    }


def choose_runtime(report: dict[str, object]) -> tuple[str | None, str]:
    node = report["node"]
    python = report["python"]

    if node["adapterReady"]:
        return "node", "Node adapter is ready."
    if python["adapterReady"]:
        if node["available"] and not node["adapterReady"]:
            return "python", "Python adapter is ready. Node was detected but is not ready."
        return "python", "Python adapter is ready."
    if node["available"] or python["available"]:
        return None, "A runtime was detected, but its adapter dependencies are incomplete."
    return None, "No supported runtime was detected."


def detect_runtimes() -> dict[str, object]:
    node = detect_best_runtime("node", NODE_CANDIDATES)
    python = detect_best_runtime("python", PYTHON_CANDIDATES)
    report = {
        "platform": platform.system(),
        "node": node,
        "python": python,
        "guidance": install_guidance(),
    }
    selected_runtime, selection_reason = choose_runtime(report)
    report["selectedRuntime"] = selected_runtime
    report["selectionReason"] = selection_reason
    return report


def format_runtime_failure(report: dict[str, object]) -> str:
    lines = [
        "No automatic export runtime is ready.",
        report["selectionReason"],
    ]

    node = report["node"]
    python = report["python"]
    if node["available"] and node["adapterIssue"]:
        lines.append(f"Node adapter issue: {node['adapterIssue']}")
    if python["available"] and python["adapterIssue"]:
        lines.append(f"Python adapter issue: {python['adapterIssue']}")
    if not node["available"] and not python["available"]:
        lines.extend(report["guidance"]["runtime"])
    else:
        if not node["adapterReady"]:
            lines.extend(report["guidance"]["nodeAdapter"])
        if not python["adapterReady"]:
            lines.extend(report["guidance"]["pythonAdapter"])
    lines.append("If you do not want to install a runtime, use the HTML template in manual export mode.")
    return "\n".join(lines)


def main() -> int:
    report = detect_runtimes()
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
