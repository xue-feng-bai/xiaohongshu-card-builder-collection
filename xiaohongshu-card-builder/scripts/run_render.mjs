#!/usr/bin/env node

import { spawn } from "node:child_process";
import process from "node:process";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { detectRuntimes } from "./detect_runtime.mjs";
import { main as runNodeRenderer } from "./render_xhs_cards_node.mjs";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const pythonRenderer = path.join(scriptDir, "render_xhs_cards.py");

function formatRuntimeFailure(report) {
  const lines = [
    "No automatic export runtime is ready.",
    report.selectionReason,
  ];

  if (report.node.available && report.node.adapterIssue) {
    lines.push(`Node adapter issue: ${report.node.adapterIssue}`);
  }
  if (report.python.available && report.python.adapterIssue) {
    lines.push(`Python adapter issue: ${report.python.adapterIssue}`);
  }
  if (!report.node.available && !report.python.available) {
    lines.push(...report.guidance.runtime);
  } else {
    if (!report.node.adapterReady) {
      lines.push(...report.guidance.nodeAdapter);
    }
    if (!report.python.adapterReady) {
      lines.push(...report.guidance.pythonAdapter);
    }
  }
  lines.push("If you do not want to install a runtime, use the HTML template in manual export mode.");
  return lines.join("\n");
}

function runPythonRenderer(command, forwardedArgs) {
  return new Promise((resolve) => {
    const child = spawn(command[0], [...command.slice(1), pythonRenderer, ...forwardedArgs], {
      stdio: "inherit",
    });
    child.on("exit", (code) => resolve(code ?? 1));
  });
}

const forwardedArgs = process.argv.slice(2);
const printRuntimeReport = forwardedArgs.includes("--runtime-report");
const filteredArgs = forwardedArgs.filter((arg) => arg !== "--runtime-report");
const report = await detectRuntimes();

if (printRuntimeReport) {
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  process.exit(0);
}

if (report.selectedRuntime === "node") {
  try {
    process.exit(await runNodeRenderer(filteredArgs));
  } catch (error) {
    process.stderr.write(`${error && error.message ? error.message : String(error)}\n`);
    process.exit(1);
  }
}

if (report.selectedRuntime === "python") {
  process.exit(await runPythonRenderer(report.python.command, filteredArgs));
}

process.stderr.write(`${formatRuntimeFailure(report)}\n`);
process.exit(1);
