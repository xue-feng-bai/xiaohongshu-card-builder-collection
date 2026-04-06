---
name: xiaohongshu-card-builder
description: Build, customize, troubleshoot, or export a Xiaohongshu card generator from Markdown using a single HTML template with presets for themes, backgrounds, fonts, covers, pagination, and PNG export. Use this skill whenever the user mentions Xiaohongshu cards, cover images, Markdown-to-image, social post card layouts, paginated image cards, card themes/backgrounds, or wants direct PNG export without manual page-by-page editing.
---

# Xiaohongshu Card Builder

Use this skill to build or modify a lightweight Xiaohongshu card generator that stays easy to distribute and open source.

The preferred product shape is:

- one main HTML template
- preset-driven visual variants
- one unified export interface
- cross-platform support on macOS, Windows, and Linux

## Package Shape

Keep the skill package lean. The default structure should be:

```text
xiaohongshu-card-builder/
  SKILL.md
  assets/
    xhs-card-page.html
  scripts/
    run_render.mjs or run_render.py
    render_xhs_cards_node.mjs
    render_xhs_cards.py
    detect_runtime.mjs or detect_runtime.py
  references/
    render-interface.md
```

Do not turn the skill into a large repo full of duplicated templates, screenshots, or extra documentation files.

## Core Constraints

Preserve these defaults unless the user explicitly asks to change the tradeoff:

- single HTML template as the source of truth
- preset-driven themes instead of many near-duplicate template files
- real pagination based on DOM measurement, not character count
- PNG export for all pages
- no server requirement
- no framework requirement for the template
- cross-platform behavior on macOS, Windows, and Linux

Keep the skill lightweight by putting reusable logic in scripts and assets, not in a long `SKILL.md`.

## Single Template Rule

Maintain one main template file in `assets/xhs-card-page.html`.

That template may support many presets:

- page sizes
- fonts
- theme colors
- background styles
- detail intensity
- heading highlight styles
- cover styles

Do not create separate full HTML files for each visual style unless the user explicitly asks for a standalone variant. New looks should normally be implemented as presets inside the same template.

## Runtime Strategy

Support two automatic export runtimes:

- Node
- Python

Treat them as thin adapters over the same render contract. They must not evolve into separate feature sets.

Use this runtime order:

1. Prefer Node when the Node adapter is ready.
2. Fall back to Python when the Python adapter is ready.
3. If neither runtime is available, tell the user automatic export cannot run yet and offer installation guidance.
4. If the user does not want to install a runtime, fall back to the manual HTML workflow.

Read `references/render-interface.md` before changing script arguments or runtime selection behavior.

## Cross-Platform Rules

Assume the skill must work on macOS, Windows, and Linux.

When editing scripts:

- use relative paths within the skill package
- use platform-safe path handling
- avoid hardcoded home directories or app install locations
- avoid shell-specific entrypoints as the main workflow
- do not make `.sh` the only supported launcher
- do not rely on `open`, `xdg-open`, or `start` for core behavior

Prefer cross-platform entrypoints such as:

- `node scripts/run_render.mjs`
- `python scripts/run_render.py`

If browser automation needs an explicit executable path, accept it as an optional argument instead of hardcoding system-specific defaults.

## Manual And Automatic Modes

This skill supports two output modes.

### Manual mode

Use the HTML template directly when the user wants a page they can open, tweak, and export themselves.

This mode should remain usable even if the machine has neither Node nor Python.

### Automatic mode

Use the export scripts when the user wants direct PNG generation from Markdown and preset options.

The user should not need to decide whether Node or Python is used. The launcher should choose automatically based on runtime availability.

## Unified Render Contract

Node and Python paths must share the same contract:

- same input options
- same output filenames
- same template interface
- same preset names
- same metadata structure

The runtime-specific scripts are adapters. The product behavior lives in:

- the HTML template
- the preset names
- the shared render interface

Do not add a feature only to one runtime unless the user explicitly accepts divergence.

## Environment Detection And Install Guidance

If automatic export is requested and no supported runtime is found:

1. explain that automatic export requires either Node or Python
2. recommend Node first
3. offer Python as a fallback
4. tailor guidance to the current OS when practical
5. after the user installs one runtime, retry the same export flow

Do not silently install runtimes. Ask first before running install commands or dependency installation.

If a runtime exists but browser automation dependencies are missing, report that specifically. Do not collapse all failures into a generic launch error.

## Pagination Rules

Preserve the current pagination behavior:

- normalize manual page break syntax before rendering
- render Markdown into blocks
- measure block layout with the real DOM
- split pages by overflow against the effective content box
- preserve oversized-block fallback behavior

Do not replace this with a rough text-length heuristic.

If a style change affects spacing, typography, padding, or cover layout, verify pagination still matches the visible preview.

## Editing Priorities

When the user asks for changes, keep priorities in this order:

1. preview behavior stays correct
2. pagination stays correct
3. export stays correct
4. packaging stays lightweight
5. visual polish evolves through presets

Do not chase architecture perfection before the template and export flow are stable.

## Common Tasks

Use this skill for requests like:

- make a Xiaohongshu card generator from Markdown
- add more themes or backgrounds
- fix pagination drift
- improve the cover card style
- make export work on another OS
- add automatic PNG export
- convert the current page into a reusable open-source skill

## Working Pattern

When handling a request:

1. decide whether the task is manual HTML work, automatic export work, or both
2. preserve the single-template architecture unless there is a clear reason not to
3. update presets in the template instead of cloning full templates
4. keep Node and Python adapters aligned to the same render contract
5. test the relevant path after changes
6. if automatic export cannot run, provide the clearest missing-dependency diagnosis available

## References

Read these only when needed:

- `references/render-interface.md`
  Read before changing CLI arguments, runtime auto-selection, output naming, or installation guidance.
