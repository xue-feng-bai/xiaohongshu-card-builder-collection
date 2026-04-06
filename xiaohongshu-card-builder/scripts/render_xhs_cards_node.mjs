#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const defaultTemplate = path.resolve(scriptDir, "..", "assets", "xhs-card-page.html");

function parseArgs(argv) {
  const options = {
    template: defaultTemplate,
    pagePreset: "xhs-standard",
    fontFamily: "sans",
    headingStyle: "soft-mark",
    themeColor: "warm-coral",
    backgroundStyle: "soft-glow",
    detailStrength: "100",
    coverStyle: "minimal",
    fontSize: "16",
    lineHeight: "1.8",
    timeoutMs: 12000,
  };

  const valueOptions = new Map([
    ["--input", "input"],
    ["--text", "text"],
    ["--out", "out"],
    ["--template", "template"],
    ["--page-preset", "pagePreset"],
    ["--font-family", "fontFamily"],
    ["--heading-style", "headingStyle"],
    ["--theme-color", "themeColor"],
    ["--background-style", "backgroundStyle"],
    ["--detail-strength", "detailStrength"],
    ["--cover-style", "coverStyle"],
    ["--font-size", "fontSize"],
    ["--line-height", "lineHeight"],
    ["--chrome-path", "chromePath"],
    ["--timeout-ms", "timeoutMs"],
  ]);

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") {
      options.help = true;
      continue;
    }
    const key = valueOptions.get(arg);
    if (!key) {
      throw new Error(`Unknown argument: ${arg}`);
    }
    const value = argv[index + 1];
    if (value === undefined) {
      throw new Error(`Missing value for argument: ${arg}`);
    }
    options[key] = value;
    index += 1;
  }

  return options;
}

function printHelp() {
  process.stdout.write(
    [
      "Usage: node scripts/render_xhs_cards_node.mjs --out <dir> (--input <file> | --text <markdown>) [options]",
      "",
      "Shared options:",
      "  --page-preset <preset>",
      "  --font-family <preset>",
      "  --heading-style <preset>",
      "  --theme-color <preset>",
      "  --background-style <preset>",
      "  --detail-strength <value>",
      "  --cover-style <preset>",
      "  --font-size <value>",
      "  --line-height <value>",
      "  --template <file>",
      "  --chrome-path <file>",
      "  --timeout-ms <ms>",
    ].join("\n") + "\n",
  );
}

async function readMarkdown(options) {
  if (options.text) {
    return options.text;
  }
  if (options.input) {
    return fs.readFile(path.resolve(options.input), "utf8");
  }
  throw new Error("Provide either --input or --text.");
}

async function loadPlaywright() {
  try {
    return await import("playwright");
  } catch (error) {
    throw new Error(
      "Node runtime is available, but the Playwright package is not installed.\n"
        + "Install it with `npm install playwright`, then install the browser with `npx playwright install chromium`.\n"
        + `Original error: ${error && error.message ? error.message : String(error)}`,
    );
  }
}

function formatBrowserLaunchError(error, chromePath) {
  const originalError = error && error.message ? error.message : String(error);
  if (originalError.includes("--headless=old") || originalError.includes("Old Headless mode will be removed")) {
    return [
      "Browser launch failed because the current Playwright/Chromium combination is using old headless mode.",
      "Try one of these options:",
      "- install or switch to the Node adapter, which is the preferred runtime for this skill",
      "- pass --chrome-path to a system Chrome/Chromium binary that supports new headless mode",
      "- upgrade Playwright before retrying",
      `Original error: ${originalError}`,
    ].join("\n");
  }
  if (chromePath) {
    return [
      "Unable to launch the browser from --chrome-path.",
      "Check that the executable exists and supports headless automation.",
      `Original error: ${originalError}`,
    ].join("\n");
  }
  return [
    "Unable to launch Playwright Chromium. Install it with `npx playwright install chromium`, or pass --chrome-path to a compatible browser executable.",
    `Original error: ${originalError}`,
  ].join("\n");
}

async function launchBrowser(playwright, chromePath) {
  const attempts = chromePath
    ? [{
      executablePath: path.resolve(chromePath),
      headless: true,
      args: ["--headless=new"],
    }]
    : [
      { channel: "chromium", headless: true },
      { headless: true },
    ];

  let lastError;
  for (const options of attempts) {
    try {
      return await playwright.chromium.launch(options);
    } catch (error) {
      lastError = error;
    }
  }

  throw new Error(formatBrowserLaunchError(lastError, chromePath));
}

function buildMetadata({ templatePath, outputDir, inputSource, pageCount, presetValues, state }) {
  return {
    selectedRuntime: "node",
    template: templatePath,
    inputSource,
    outputDir,
    pageCount,
    presetValues,
    warnings: [],
    state,
  };
}

export async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) {
    printHelp();
    return 0;
  }
  if (!options.out) {
    throw new Error("Missing required argument: --out");
  }

  const markdown = await readMarkdown(options);
  const templatePath = path.resolve(options.template);
  const outputDir = path.resolve(options.out);

  await fs.access(templatePath);
  await fs.mkdir(outputDir, { recursive: true });

  const presetValues = {
    markdown,
    pagePreset: options.pagePreset,
    fontFamily: options.fontFamily,
    headingStyle: options.headingStyle,
    themeColor: options.themeColor,
    backgroundStyle: options.backgroundStyle,
    detailStrength: options.detailStrength,
    coverStyle: options.coverStyle,
    fontSize: options.fontSize,
    lineHeight: options.lineHeight,
    idleMs: 260,
  };

  const inputSource = options.text ? "inline-text" : path.resolve(options.input);
  const { chromium } = await loadPlaywright();
  const browser = await launchBrowser({ chromium }, options.chromePath);

  try {
    const page = await browser.newPage({
      viewport: { width: 1800, height: 1280 },
      deviceScaleFactor: 2,
    });
    await page.goto(pathToFileURL(templatePath).href, {
      waitUntil: "networkidle",
      timeout: Number(options.timeoutMs),
    });
    await page.waitForFunction(
      "() => window.xhsCardApp && document.documentElement.dataset.xhsAutomationReady === 'true'",
      { timeout: Number(options.timeoutMs) },
    );

    const state = await page.evaluate(
      async (payload) => window.xhsCardApp.applyConfig(payload),
      presetValues,
    );

    const surfaces = page.locator(".page-surface");
    const pageCount = await surfaces.count();
    if (pageCount === 0) {
      throw new Error("No pages were rendered. Check the input Markdown and selected options.");
    }

    for (let index = 0; index < pageCount; index += 1) {
      const screenshotPath = path.join(outputDir, `xhs-page-${String(index + 1).padStart(2, "0")}.png`);
      await surfaces.nth(index).screenshot({ path: screenshotPath });
    }

    const metadata = buildMetadata({
      templatePath,
      outputDir,
      inputSource,
      pageCount,
      presetValues: {
        ...presetValues,
        markdown: options.text ? "[inline markdown omitted]" : inputSource,
      },
      state,
    });
    await fs.writeFile(
      path.join(outputDir, "render-metadata.json"),
      `${JSON.stringify(metadata, null, 2)}\n`,
      "utf8",
    );
    process.stdout.write(`${JSON.stringify(metadata, null, 2)}\n`);
    return 0;
  } finally {
    await browser.close();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const exitCode = await main(process.argv.slice(2));
    process.exit(exitCode);
  } catch (error) {
    process.stderr.write(`${error && error.message ? error.message : String(error)}\n`);
    process.exit(1);
  }
}
