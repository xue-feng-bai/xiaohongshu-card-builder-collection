# Render Interface

This file defines the shared export contract for the Xiaohongshu card builder skill.

Use it when changing:

- Node export scripts
- Python export scripts
- runtime auto-selection
- install guidance
- output naming

## Goal

The skill may support both Node and Python runtimes, but they must behave like one product.

Node is the preferred runtime when the Node adapter is ready. Python is the fallback runtime when the Python adapter is ready.

If neither runtime is available, the skill should:

1. explain that automatic export is unavailable
2. recommend installing Node first
3. offer Python as the alternative
4. after installation, retry the same export request

## Runtime Decision Rule

Use this order:

1. detect whether the Node adapter is ready
2. if ready, use the Node adapter
3. otherwise detect whether the Python adapter is ready
4. if ready, use the Python adapter
5. otherwise enter install-guidance mode

Do not ask the user to choose a runtime if one is already available, unless they explicitly ask to override the default.

## Manual Fallback Rule

If the user does not want to install Node or Python, fall back to the HTML template workflow:

- open or copy the template
- let the user edit Markdown manually
- export PNG from the page UI

This fallback is valid and should be presented clearly rather than as an error state.

## Shared CLI Contract

Keep the Node and Python adapters aligned around this argument set:

- `--input`
- `--text`
- `--out`
- `--page-preset`
- `--font-family`
- `--heading-style`
- `--theme-color`
- `--background-style`
- `--detail-strength`
- `--cover-style`
- `--font-size`
- `--line-height`
- `--template`
- `--chrome-path`

If one runtime adds a new option, add it to the other runtime too unless there is a strong reason not to.

## Shared Output Contract

Both runtimes should produce:

- `xhs-page-01.png`
- `xhs-page-02.png`
- additional pages using the same numbering
- `render-metadata.json`

`render-metadata.json` should describe:

- selected runtime
- template used
- input source
- preset values used
- page count
- warnings or fallback conditions, if any

## Browser Automation Notes

Prefer browser automation that works cross-platform and avoids OS-specific assumptions.

Rules:

- do not hardcode browser install paths
- accept an explicit browser path as an override
- report browser dependency failures clearly
- distinguish between:
  - runtime missing
  - browser missing
  - browser launch failure
  - render failure

## Packaging Guidance

Keep the skill light:

- one main template
- one shared render contract
- thin runtime adapters

Avoid:

- multiple full template variants for each theme
- duplicate export feature logic in many languages
- OS-specific launch scripts as the primary interface
