#!/usr/bin/env python3
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

DEFAULT_TEMPLATE = Path(__file__).resolve().parent.parent / "assets" / "xhs-card-page.html"


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Render Xiaohongshu card pages from Markdown using the bundled HTML template."
    )
    parser.add_argument("--input", type=Path, help="Path to the Markdown input file.")
    parser.add_argument("--text", help="Raw Markdown text. If provided, overrides --input.")
    parser.add_argument("--out", type=Path, required=True, help="Output directory for PNG files.")
    parser.add_argument(
        "--template",
        type=Path,
        default=DEFAULT_TEMPLATE,
        help="Path to the HTML template.",
    )
    parser.add_argument("--page-preset", default="xhs-standard")
    parser.add_argument("--font-family", default="sans")
    parser.add_argument("--heading-style", default="soft-mark")
    parser.add_argument("--theme-color", default="warm-coral")
    parser.add_argument("--background-style", default="soft-glow")
    parser.add_argument("--detail-strength", default="100")
    parser.add_argument("--cover-style", default="minimal")
    parser.add_argument("--font-size", default="16")
    parser.add_argument("--line-height", default="1.8")
    parser.add_argument(
        "--chrome-path",
        type=Path,
        help="Optional Chrome/Chromium executable path. Use this only if the bundled Playwright browser is unavailable.",
    )
    parser.add_argument("--timeout-ms", type=int, default=12000)
    return parser.parse_args(argv)


def read_markdown(args: argparse.Namespace) -> str:
    if args.text:
        return args.text
    if args.input:
        return args.input.read_text(encoding="utf-8")
    raise SystemExit("Provide either --input or --text.")


def load_playwright():
    try:
        from playwright.sync_api import sync_playwright
    except ModuleNotFoundError as exc:
        raise SystemExit(
            "Python runtime is available, but the Playwright package is not installed.\n"
            "Install it with `python3 -m pip install playwright`, then install the browser with "
            "`python3 -m playwright install chromium`."
        ) from exc
    return sync_playwright


def format_browser_launch_error(exc: Exception, chrome_path: Path | None) -> str:
    original_error = str(exc)
    if "--headless=old" in original_error or "Old Headless mode will be removed" in original_error:
        return (
            "Browser launch failed because the current Playwright/Chromium combination is using old headless mode.\n"
            "Try one of these options:\n"
            "- install or switch to the Node adapter, which is the preferred runtime for this skill\n"
            "- pass --chrome-path to a system Chrome/Chromium binary that supports new headless mode\n"
            "- upgrade Playwright before retrying\n"
            f"Original error: {original_error}"
        )
    if chrome_path:
        return (
            "Unable to launch the browser from --chrome-path.\n"
            "Check that the executable exists and supports headless automation.\n"
            f"Original error: {original_error}"
        )
    return (
        "Unable to launch Playwright Chromium. Install the browser with `python3 -m playwright install chromium`, "
        "or pass --chrome-path to a compatible browser executable.\n"
        f"Original error: {original_error}"
    )


def launch_browser(playwright, chrome_path: Path | None):
    attempts: list[dict[str, object]] = []
    if chrome_path:
        attempts.append(
            {
                "executable_path": str(chrome_path),
                "headless": True,
                "args": ["--headless=new"],
            }
        )
    else:
        attempts.append({"channel": "chromium", "headless": True})
        attempts.append({"headless": True})

    last_exc: Exception | None = None
    for options in attempts:
        try:
            return playwright.chromium.launch(**options)
        except Exception as exc:  # pragma: no cover - recovery guidance path
            last_exc = exc

    assert last_exc is not None
    raise SystemExit(format_browser_launch_error(last_exc, chrome_path)) from last_exc


def build_metadata(
    *,
    runtime: str,
    template_path: Path,
    output_dir: Path,
    input_source: str,
    page_count: int,
    preset_values: dict[str, str | int | float],
    state: dict,
) -> dict[str, object]:
    return {
        "selectedRuntime": runtime,
        "template": str(template_path),
        "inputSource": input_source,
        "outputDir": str(output_dir),
        "pageCount": page_count,
        "presetValues": preset_values,
        "warnings": [],
        "state": state,
    }


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    markdown = read_markdown(args)
    template_path = args.template.resolve()
    if not template_path.exists():
        raise SystemExit(f"Template not found: {template_path}")

    output_dir = args.out.resolve()
    output_dir.mkdir(parents=True, exist_ok=True)

    preset_values = {
        "markdown": markdown,
        "pagePreset": args.page_preset,
        "fontFamily": args.font_family,
        "headingStyle": args.heading_style,
        "themeColor": args.theme_color,
        "backgroundStyle": args.background_style,
        "detailStrength": args.detail_strength,
        "coverStyle": args.cover_style,
        "fontSize": args.font_size,
        "lineHeight": args.line_height,
        "idleMs": 260,
    }
    input_source = "inline-text" if args.text else str(args.input.resolve())
    sync_playwright = load_playwright()

    with sync_playwright() as playwright:
        browser = launch_browser(playwright, args.chrome_path)
        page = browser.new_page(viewport={"width": 1800, "height": 1280}, device_scale_factor=2)
        page.goto(template_path.as_uri(), wait_until="networkidle", timeout=args.timeout_ms)
        page.wait_for_function(
            "() => window.xhsCardApp && document.documentElement.dataset.xhsAutomationReady === 'true'",
            timeout=args.timeout_ms,
        )

        state = page.evaluate(
            """async (payload) => {
                return await window.xhsCardApp.applyConfig(payload);
            }""",
            preset_values,
        )

        surfaces = page.locator(".page-surface")
        page_count = surfaces.count()
        if page_count == 0:
            browser.close()
            raise SystemExit("No pages were rendered. Check the input Markdown and selected options.")

        for index in range(page_count):
            output_path = output_dir / f"xhs-page-{index + 1:02d}.png"
            surfaces.nth(index).screenshot(path=str(output_path))

        metadata = build_metadata(
            runtime="python",
            template_path=template_path,
            output_dir=output_dir,
            input_source=input_source,
            page_count=page_count,
            preset_values=preset_values | {"markdown": "[inline markdown omitted]" if args.text else input_source},
            state=state,
        )
        (output_dir / "render-metadata.json").write_text(
            json.dumps(metadata, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        browser.close()

    print(json.dumps(metadata, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
