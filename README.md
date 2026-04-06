# Xiaohongshu Card Builder Collection

一个用于把 Markdown 转成小红书卡片的本地工具集合仓库。

这个仓库保留了从早期单文件原型，到模块化本地版本，再到 `v2`、`v3`、`v4` 的演进过程，同时包含一个可开源的 `skill` 工程，用于自动导出图片和跨平台运行时适配。

## 这个仓库里有什么

- `index.html`
  最早期的单文件原型版本。
- `index-主题扩展版.html`
  单文件主题扩展实验版本。
- `模块化本地版/`
  第一版拆分后的本地静态工具，适合直接双击打开使用。
- `v2版本/`
  增加多套视觉主题模板后的版本。
- `v3版本/`
  在 `v2` 基础上继续优化页面 UI 的版本。
- `v4版本/`
  当前推荐的本地使用版本。保留完整功能，并采用新的工作台式界面。
- `xiaohongshu-card-builder/`
  自动导出相关的 skill 工程，支持 Node / Python 双运行时策略。
- `STITCH-UI-提示词.md`
  用于生成和讨论 UI 方向的提示词记录。

## 推荐怎么用

如果你只是想在本地编辑内容、预览分页并手动导出：

1. 打开 [v4版本/index.html](./v4版本/index.html)
2. 直接在浏览器中编辑 Markdown
3. 使用页面内的导出能力生成图片、ZIP，或保存到文件夹

如果你想走自动导出脚本：

1. 进入 `xiaohongshu-card-builder/`
2. 按需安装依赖
3. 运行统一入口脚本：

```bash
cd xiaohongshu-card-builder
npm install
node ./scripts/run_render.mjs --input ./assets/sample-input.md --out ./tmp/sample-output
```

这个入口会优先使用 Node，必要时回退到 Python。目标是让用户不需要手动决定运行时。

## 功能概览

- Markdown 转小红书卡片
- 自动分页
- 手动分页标记支持
- 多种字体、标题样式、配色和背景预设
- 封面样式切换
- PNG 导出
- ZIP 导出
- 保存到文件夹
- 本地静态打开可用
- 自动导出脚本适配 macOS / Windows / Linux

## 目录结构

```text
.
├── index.html
├── index-主题扩展版.html
├── 模块化本地版/
├── v2版本/
├── v3版本/
├── v4版本/
├── xiaohongshu-card-builder/
└── STITCH-UI-提示词.md
```

## 各版本定位

### `模块化本地版`

适合查看“从单 HTML 拆分成本地模块”的第一阶段结果。

### `v2版本`

重点在模板扩展，增加更适合小红书封面和内容页的视觉风格。

### `v3版本`

重点在界面打磨，改善工作区布局和工具使用体验。

### `v4版本`

重点在新的工作台 UI，同时保持之前已经打通的核心功能链路：

- 实时预览
- 自动分页
- 模板联动
- PNG 导出
- ZIP 导出
- 文件夹导出
- 自动化接口兼容

## Skill 工程说明

`xiaohongshu-card-builder/` 是为开源和复用准备的自动导出工程，核心思路是：

- 一个主模板
- 一套主导出链路
- Node / Python 双运行时自动选择
- 没有服务器也能工作
- 自动导出不可用时，仍可回退到手动 HTML 模式

关键入口文件：

- `xiaohongshu-card-builder/SKILL.md`
- `xiaohongshu-card-builder/assets/xhs-card-page.html`
- `xiaohongshu-card-builder/scripts/run_render.mjs`
- `xiaohongshu-card-builder/scripts/run_render.py`

## 开源建议

- 推荐把 `v4版本/` 作为默认展示版本
- 把 `xiaohongshu-card-builder/` 作为自动导出与 skill 化方案
- 其余版本保留为演进记录，方便后续比较和回退

## 说明

仓库中不包含 `node_modules`、缓存文件和临时产物。需要时请在对应目录下重新安装依赖。
