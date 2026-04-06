#!/usr/bin/env node

import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { pathToFileURL } from "node:url";

const execFileAsync = promisify(execFile);
const nodePlaywrightCheck = "import('playwright').then(() => console.log('playwright-ok')).catch((error) => { console.error(error && error.message ? error.message : String(error)); process.exit(1); })";
const pythonPlaywrightCheck = "import playwright; print(playwright.__file__)";
const pythonCandidates = [
  ["python3"],
  ["python"],
  ["py", "-3"],
];

function normalizeText(stdout, stderr) {
  return `${stdout || ""}`.trim() || `${stderr || ""}`.trim();
}

async function detectNode() {
  const info = {
    available: true,
    command: ["node"],
    executable: process.execPath,
    version: process.version,
    adapterReady: false,
    adapterIssue: null,
  };

  try {
    await import("playwright");
    info.adapterReady = true;
    return info;
  } catch (error) {
    info.adapterIssue = error && error.message ? error.message : String(error);
    return info;
  }
}

async function detectPython() {
  let firstAvailable = null;
  for (const command of pythonCandidates) {
    try {
      const versionProbe = await execFileAsync(command[0], [...command.slice(1), "--version"], { timeout: 8000 });
      const info = {
        available: true,
        command,
        executable: command[0],
        version: normalizeText(versionProbe.stdout, versionProbe.stderr),
        adapterReady: false,
        adapterIssue: null,
      };

      try {
        await execFileAsync(command[0], [...command.slice(1), "-c", pythonPlaywrightCheck], { timeout: 8000 });
        info.adapterReady = true;
        return info;
      } catch (error) {
        info.adapterIssue = normalizeText(error.stdout, error.stderr) || error.message || String(error);
      }
      if (!firstAvailable) {
        firstAvailable = info;
      }
    } catch {
      continue;
    }
  }

  if (firstAvailable) {
    return firstAvailable;
  }

  return {
    available: false,
    command: null,
    executable: null,
    version: null,
    adapterReady: false,
    adapterIssue: "runtime not found",
  };
}

function installGuidance() {
  switch (os.platform()) {
    case "win32":
      return {
        runtime: [
          "Install Node.js LTS from the official Windows installer, or install Python 3 and enable the launcher.",
          "After installing Python, make sure `python` or `py -3` works in a new terminal.",
        ],
        nodeAdapter: [
          "Run `npm install playwright` in the skill directory.",
          "Run `npx playwright install chromium` to install the browser.",
        ],
        pythonAdapter: [
          "Run `python -m pip install playwright` or `py -3 -m pip install playwright`.",
          "Run `python -m playwright install chromium` or `py -3 -m playwright install chromium`.",
        ],
      };
    case "darwin":
      return {
        runtime: [
          "Install Node.js LTS or Python 3 with Homebrew or the official installers.",
          "Open a new terminal after installation so the commands are on PATH.",
        ],
        nodeAdapter: [
          "Run `npm install playwright` in the skill directory.",
          "Run `npx playwright install chromium` to install the browser.",
        ],
        pythonAdapter: [
          "Run `python3 -m pip install playwright`.",
          "Run `python3 -m playwright install chromium`.",
        ],
      };
    default:
      return {
        runtime: [
          "Install Node.js LTS or Python 3 with your distro package manager or the official installers.",
          "Open a new shell after installation so the commands are on PATH.",
        ],
        nodeAdapter: [
          "Run `npm install playwright` in the skill directory.",
          "Run `npx playwright install chromium` to install the browser.",
        ],
        pythonAdapter: [
          "Run `python3 -m pip install playwright`.",
          "Run `python3 -m playwright install chromium`.",
        ],
      };
  }
}

function chooseRuntime(report) {
  if (report.node.adapterReady) {
    return { selectedRuntime: "node", selectionReason: "Node adapter is ready." };
  }
  if (report.python.adapterReady) {
    if (report.node.available && !report.node.adapterReady) {
      return { selectedRuntime: "python", selectionReason: "Python adapter is ready. Node was detected but is not ready." };
    }
    return { selectedRuntime: "python", selectionReason: "Python adapter is ready." };
  }
  if (report.node.available || report.python.available) {
    return { selectedRuntime: null, selectionReason: "A runtime was detected, but its adapter dependencies are incomplete." };
  }
  return { selectedRuntime: null, selectionReason: "No supported runtime was detected." };
}

export async function detectRuntimes() {
  const [node, python] = await Promise.all([detectNode(), detectPython()]);
  const report = {
    platform: os.platform(),
    node,
    python,
    guidance: installGuidance(),
  };
  return { ...report, ...chooseRuntime(report) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = await detectRuntimes();
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}
