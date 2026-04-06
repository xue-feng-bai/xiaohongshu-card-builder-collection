(function () {
  const presets = window.XHSPresets;
  const pagination = window.XHSPagination;
  const exporter = window.XHSExporter;
  const markdownEngine = window.marked;

  const editor = document.getElementById("editor");
  const editorLineNumbers = document.getElementById("editorLineNumbers");
  const previewGrid = document.getElementById("previewGrid");
  const pageCount = document.getElementById("pageCount");
  const pageCountFooter = document.getElementById("pageCountFooter");
  const overflowCount = document.getElementById("overflowCount");
  const overflowCountFooter = document.getElementById("overflowCountFooter");
  const exportBtn = document.getElementById("exportBtn");
  const exportZipBtn = document.getElementById("exportZipBtn");
  const exportFolderBtn = document.getElementById("exportFolderBtn");
  const exportZipBtnMirror = document.getElementById("exportZipBtnMirror");
  const exportFolderBtnMirror = document.getElementById("exportFolderBtnMirror");
  const clearBtn = document.getElementById("clearBtn");
  const sampleBtn = document.getElementById("sampleBtn");
  const templateBundleSelect = document.getElementById("templateBundleSelect");
  const templateCardButtons = Array.from(document.querySelectorAll("[data-template-card]"));
  const pagePresetSelect = document.getElementById("pagePresetSelect");
  const fontFamilySelect = document.getElementById("fontFamilySelect");
  const headingStyleSelect = document.getElementById("headingStyleSelect");
  const themeColorSelect = document.getElementById("themeColorSelect");
  const backgroundStyleSelect = document.getElementById("backgroundStyleSelect");
  const detailStrengthRange = document.getElementById("detailStrengthRange");
  const detailStrengthValue = document.getElementById("detailStrengthValue");
  const coverStyleSelect = document.getElementById("coverStyleSelect");
  const fontSizeRange = document.getElementById("fontSizeRange");
  const lineHeightRange = document.getElementById("lineHeightRange");
  const fontSizeValue = document.getElementById("fontSizeValue");
  const lineHeightValue = document.getElementById("lineHeightValue");
  const pageSpecTargets = Array.from(document.querySelectorAll("[data-page-spec]"));
  const contentSpecTargets = Array.from(document.querySelectorAll("[data-content-spec]"));
  const fontLabelTargets = Array.from(document.querySelectorAll("[data-font-label]"));
  const headingStyleLabelTargets = Array.from(document.querySelectorAll("[data-heading-style-label]"));
  const themeLabelTargets = Array.from(document.querySelectorAll("[data-theme-label]"));
  const backgroundLabelTargets = Array.from(document.querySelectorAll("[data-background-label]"));
  const coverStyleLabelTargets = Array.from(document.querySelectorAll("[data-cover-style-label]"));
  const templateBundleLabelTargets = Array.from(
    document.querySelectorAll("[data-template-bundle-label]")
  );
  const templateBundleSummaryTargets = Array.from(
    document.querySelectorAll("[data-template-bundle-summary]")
  );
  const measureContent = document.getElementById("measureContent");
  const loading = document.getElementById("loading");
  const loadingText = document.getElementById("loadingText");
  const exportButtons = [
    exportBtn,
    exportZipBtn,
    exportFolderBtn,
    exportZipBtnMirror,
    exportFolderBtnMirror
  ].filter(Boolean);
  const manualControls = [
    pagePresetSelect,
    fontFamilySelect,
    headingStyleSelect,
    themeColorSelect,
    backgroundStyleSelect,
    coverStyleSelect,
    fontSizeRange,
    lineHeightRange,
    detailStrengthRange
  ];

  let currentPages = [];
  let currentTemplateStyle = "big-impact";
  let renderTimer = null;
  let idleResolvers = [];
  let isApplyingTemplateBundle = false;

  if (markdownEngine) {
    markdownEngine.setOptions({
      gfm: true,
      breaks: false,
      headerIds: false,
      mangle: false
    });
  }

  if (typeof window.showDirectoryPicker !== "function") {
    exportFolderBtn.disabled = true;
    exportFolderBtn.title = "当前浏览器不支持直接保存到文件夹，建议使用 ZIP 压缩包。";
  }

  function getTemplateBundle(bundleKey) {
    return presets.TEMPLATE_BUNDLES[bundleKey] || presets.TEMPLATE_BUNDLES.custom;
  }

  function applyTemplateStyle(templateStyle, bundleKey) {
    currentTemplateStyle = templateStyle || "custom";
    document.documentElement.dataset.templateStyle = currentTemplateStyle;
    document.body.dataset.templateBundle = bundleKey || "custom";
    measureContent.dataset.templateStyle = currentTemplateStyle;
  }

  function updateTemplateBundleMeta(bundleKey, keepCurrentStyle) {
    const bundle = getTemplateBundle(bundleKey);
    templateBundleLabelTargets.forEach((node) => {
      node.textContent = bundle.label;
    });
    templateBundleSummaryTargets.forEach((node) => {
      node.textContent = bundle.summary;
    });
    if (keepCurrentStyle) {
      document.body.dataset.templateBundle = bundleKey;
      updateTemplateCardState(bundleKey);
      return;
    }
    applyTemplateStyle(bundle.templateStyle, bundleKey);
    updateTemplateCardState(bundleKey);
  }

  function updateTemplateCardState(bundleKey) {
    templateCardButtons.forEach((button) => {
      const isActive = button.dataset.templateCard === bundleKey;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", isActive ? "true" : "false");
    });
  }

  function updateEditorLineNumbers() {
    if (!editorLineNumbers) {
      return;
    }
    const lineCount = Math.max(1, editor.value.split("\n").length);
    const lines = [];
    for (let index = 1; index <= lineCount; index += 1) {
      lines.push(`<span>${index}</span>`);
    }
    editorLineNumbers.innerHTML = lines.join("");
    editorLineNumbers.scrollTop = editor.scrollTop;
  }

  function applyPagePreset() {
    const preset = presets.PAGE_PRESETS[pagePresetSelect.value] || presets.PAGE_PRESETS["xhs-standard"];
    const contentWidth = preset.width - preset.paddingX * 2;
    const contentHeight = preset.height - preset.paddingY * 2;
    const pageText = `${preset.width} × ${preset.height}`;
    const contentText = `${contentWidth} × ${contentHeight}`;

    document.documentElement.style.setProperty("--page-width", `${preset.width}px`);
    document.documentElement.style.setProperty("--page-height", `${preset.height}px`);
    document.documentElement.style.setProperty("--content-padding-x", `${preset.paddingX}px`);
    document.documentElement.style.setProperty("--content-padding-y", `${preset.paddingY}px`);

    pageSpecTargets.forEach((node) => {
      node.textContent = pageText;
    });

    contentSpecTargets.forEach((node) => {
      node.textContent = contentText;
    });
  }

  function applyFontPreset() {
    const preset = presets.FONT_PRESETS[fontFamilySelect.value] || presets.FONT_PRESETS.sans;
    document.documentElement.style.setProperty("--content-font-body", preset.body);
    document.documentElement.style.setProperty("--content-font-heading", preset.heading);

    fontLabelTargets.forEach((node) => {
      node.textContent = preset.label;
    });
  }

  function applyThemePreset() {
    const preset = presets.THEME_PRESETS[themeColorSelect.value] || presets.THEME_PRESETS["warm-coral"];

    document.documentElement.style.setProperty("--page-accent-color", preset.accent);
    document.documentElement.style.setProperty("--page-accent-soft", preset.accentSoft);
    document.documentElement.style.setProperty("--page-surface-border", preset.surfaceBorder);
    document.documentElement.style.setProperty("--page-decor-top-right", preset.decorTopRight);
    document.documentElement.style.setProperty("--page-decor-bottom-left", preset.decorBottomLeft);
    document.documentElement.style.setProperty("--page-text-color", preset.text);
    document.documentElement.style.setProperty("--page-heading-color", preset.heading);
    document.documentElement.style.setProperty("--page-link-color", preset.link);
    document.documentElement.style.setProperty("--page-strong-color", preset.strong);
    document.documentElement.style.setProperty("--page-blockquote-bg", preset.blockquoteBg);
    document.documentElement.style.setProperty("--page-blockquote-border", preset.blockquoteBorder);
    document.documentElement.style.setProperty("--page-blockquote-text", preset.blockquoteText);
    document.documentElement.style.setProperty("--page-inline-code-bg", preset.inlineCodeBg);
    document.documentElement.style.setProperty("--page-pre-bg", preset.preBg);
    document.documentElement.style.setProperty("--page-pre-text", preset.preText);
    document.documentElement.style.setProperty("--page-hr-color", preset.hr);
    document.documentElement.style.setProperty("--page-table-border", preset.tableBorder);
    document.documentElement.style.setProperty("--page-table-head-bg", preset.tableHeadBg);

    themeLabelTargets.forEach((node) => {
      node.textContent = preset.label;
    });
  }

  function applyBackgroundPreset() {
    const preset =
      presets.BACKGROUND_PRESETS[backgroundStyleSelect.value] || presets.BACKGROUND_PRESETS["soft-glow"];

    document.documentElement.style.setProperty("--page-surface-fill", preset.surface);
    document.documentElement.style.setProperty("--page-orb-top", preset.orbTop);
    document.documentElement.style.setProperty("--page-orb-bottom", preset.orbBottom);
    document.documentElement.style.setProperty("--page-pattern-fill", preset.pattern);
    document.documentElement.style.setProperty("--page-pattern-opacity", String(preset.patternOpacity));

    backgroundLabelTargets.forEach((node) => {
      node.textContent = preset.label;
    });
  }

  function applyDetailStrength() {
    const strength = Number(detailStrengthRange.value) / 100;
    document.documentElement.style.setProperty("--page-detail-strength", String(strength));
    detailStrengthValue.textContent = `${detailStrengthRange.value}%`;
  }

  function applyHeadingStylePreset() {
    const preset =
      presets.HEADING_STYLE_PRESETS[headingStyleSelect.value] || presets.HEADING_STYLE_PRESETS["soft-mark"];

    document.documentElement.style.setProperty("--heading-highlight-bg", preset.bg);
    document.documentElement.style.setProperty("--heading-highlight-border-left", preset.borderLeft);
    document.documentElement.style.setProperty("--heading-highlight-outline", preset.outline);
    document.documentElement.style.setProperty("--heading-highlight-radius", preset.radius);
    document.documentElement.style.setProperty("--heading-highlight-padding-inline", preset.paddingInline);
    document.documentElement.style.setProperty("--heading-highlight-padding-block", preset.paddingBlock);

    headingStyleLabelTargets.forEach((node) => {
      node.textContent = preset.label;
    });
  }

  function getCoverStyleClass() {
    return presets.COVER_STYLE_CLASS_MAP[coverStyleSelect.value] || "";
  }

  function applyCoverStyleLabel() {
    const labels = {
      plain: "普通首页",
      minimal: "极简封面",
      poster: "海报封面",
      centered: "居中封面"
    };

    coverStyleLabelTargets.forEach((node) => {
      node.textContent = labels[coverStyleSelect.value] || "极简封面";
    });
  }

  function updateCSSVariables() {
    document.documentElement.style.setProperty("--font-size", `${fontSizeRange.value}px`);
    document.documentElement.style.setProperty("--line-height", lineHeightRange.value);
    fontSizeValue.textContent = `${fontSizeRange.value}px`;
    lineHeightValue.textContent = lineHeightRange.value;
  }

  function applyCurrentControls() {
    applyPagePreset();
    applyFontPreset();
    applyHeadingStylePreset();
    applyThemePreset();
    applyBackgroundPreset();
    applyDetailStrength();
    applyCoverStyleLabel();
    updateCSSVariables();
  }

  function applyTemplateBundle(bundleKey) {
    const resolvedKey = presets.TEMPLATE_BUNDLES[bundleKey] ? bundleKey : "custom";
    const bundle = getTemplateBundle(resolvedKey);

    if (templateBundleSelect.value !== resolvedKey) {
      templateBundleSelect.value = resolvedKey;
    }

    updateTemplateBundleMeta(resolvedKey, false);

    if (!bundle.settings) {
      return;
    }

    isApplyingTemplateBundle = true;
    pagePresetSelect.value = bundle.settings.pagePreset;
    fontFamilySelect.value = bundle.settings.fontFamily;
    headingStyleSelect.value = bundle.settings.headingStyle;
    themeColorSelect.value = bundle.settings.themeColor;
    backgroundStyleSelect.value = bundle.settings.backgroundStyle;
    detailStrengthRange.value = String(bundle.settings.detailStrength);
    coverStyleSelect.value = bundle.settings.coverStyle;
    fontSizeRange.value = String(bundle.settings.fontSize);
    lineHeightRange.value = String(bundle.settings.lineHeight);
    applyCurrentControls();
    isApplyingTemplateBundle = false;
  }

  function markTemplateBundleAsCustom() {
    if (isApplyingTemplateBundle || templateBundleSelect.value === "custom") {
      return;
    }
    templateBundleSelect.value = "custom";
    updateTemplateBundleMeta("custom", true);
  }

  function syncMeasurePageClasses(pageIndex) {
    Object.values(presets.COVER_STYLE_CLASS_MAP)
      .filter(Boolean)
      .forEach((className) => {
        measureContent.classList.remove(className);
      });

    measureContent.dataset.templateStyle = currentTemplateStyle;

    if (pageIndex === 0) {
      const className = getCoverStyleClass();
      if (className) {
        measureContent.classList.add(className);
      }
    }
  }

  function scheduleRender() {
    window.clearTimeout(renderTimer);
    renderTimer = window.setTimeout(renderPreview, 120);
  }

  function notifyIdle() {
    if (!idleResolvers.length) {
      return;
    }
    const resolvers = idleResolvers.slice();
    idleResolvers = [];
    resolvers.forEach((resolve) => resolve());
  }

  function waitForIdle() {
    return new Promise((resolve) => {
      idleResolvers.push(resolve);
      window.setTimeout(notifyIdle, 0);
    });
  }

  function createPageCard(page, index, total) {
    const warning = page.overflow
      ? '<span class="page-warning">内容过长，单块已独立占页</span>'
      : "<span></span>";
    const coverClass = index === 0 ? getCoverStyleClass() : "";

    return `
      <article class="page-card" data-template-style="${currentTemplateStyle}">
        <div class="page-topline">
          <span><strong>PAGE ${String(index + 1).padStart(2, "0")}</strong></span>
          ${warning}
          <span>${index + 1} / ${total}</span>
        </div>
        <div class="page-surface">
          <div class="page-content ${coverClass}" data-template-style="${currentTemplateStyle}">${page.html}</div>
        </div>
      </article>
    `;
  }

  function renderEmptyState() {
    pageCount.textContent = "0";
    overflowCount.textContent = "0";
    if (pageCountFooter) {
      pageCountFooter.textContent = "0";
    }
    if (overflowCountFooter) {
      overflowCountFooter.textContent = "0";
    }
    exportButtons.forEach((button) => {
      if (button === exportFolderBtn && typeof window.showDirectoryPicker !== "function") {
        button.disabled = true;
        return;
      }
      if (button === exportFolderBtnMirror && typeof window.showDirectoryPicker !== "function") {
        button.disabled = true;
        return;
      }
      button.disabled = true;
    });
    previewGrid.innerHTML = `
      <div class="empty-state">
        输入 Markdown 后，这里会生成分页好的小红书卡片预览。<br />
        支持标题、段落、列表、引用、代码块和表格。
      </div>
    `;
  }

  function renderPreview() {
    if (!markdownEngine) {
      currentPages = [];
      pageCount.textContent = "0";
      overflowCount.textContent = "0";
      if (pageCountFooter) {
        pageCountFooter.textContent = "0";
      }
      if (overflowCountFooter) {
        overflowCountFooter.textContent = "0";
      }
      exportButtons.forEach((button) => {
        if (button === exportFolderBtn && typeof window.showDirectoryPicker !== "function") {
          button.disabled = true;
          return;
        }
        if (button === exportFolderBtnMirror && typeof window.showDirectoryPicker !== "function") {
          button.disabled = true;
          return;
        }
        button.disabled = true;
      });
      previewGrid.innerHTML = `
        <div class="empty-state">
          本地依赖未加载成功。<br />
          请检查 libs/marked.umd.js 和 libs/html2canvas.min.js 是否存在。
        </div>
      `;
      return;
    }

    const markdown = editor.value;
    if (!markdown.trim()) {
      currentPages = [];
      renderEmptyState();
      return;
    }

    currentPages = pagination.buildPages({
      markdown,
      markdownEngine,
      measureContent,
      syncMeasureCoverClass: syncMeasurePageClasses,
      pageBreakMarker: presets.PAGE_BREAK_MARKER
    });

    const overflowPages = currentPages.filter((page) => page.overflow).length;
    pageCount.textContent = String(currentPages.length);
    overflowCount.textContent = String(overflowPages);
    if (pageCountFooter) {
      pageCountFooter.textContent = String(currentPages.length);
    }
    if (overflowCountFooter) {
      overflowCountFooter.textContent = String(overflowPages);
    }
    exportButtons.forEach((button) => {
      if (button === exportFolderBtn && typeof window.showDirectoryPicker !== "function") {
        button.disabled = true;
        return;
      }
      if (button === exportFolderBtnMirror && typeof window.showDirectoryPicker !== "function") {
        button.disabled = true;
        return;
      }
      button.disabled = currentPages.length === 0;
    });

    previewGrid.innerHTML = currentPages
      .map((page, index) => createPageCard(page, index, currentPages.length))
      .join("");

    notifyIdle();
  }

  function clearEditor() {
    editor.value = "";
    updateEditorLineNumbers();
    renderPreview();
    editor.focus();
  }

  function fillSample() {
    editor.value = presets.sampleMarkdown;
    updateEditorLineNumbers();
    renderPreview();
    editor.focus();
  }

  function handleEditorKeydown(event) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      exporter.exportAllImages({
        exportButtons,
        loading,
        loadingText,
        getPageCount: () => currentPages.length
      });
    }
  }

  function getAppState() {
    return {
      pageCount: currentPages.length,
      overflowPages: currentPages.filter((page) => page.overflow).length,
      templateBundle: templateBundleSelect.value,
      templateStyle: currentTemplateStyle,
      pagePreset: pagePresetSelect.value,
      fontFamily: fontFamilySelect.value,
      headingStyle: headingStyleSelect.value,
      themeColor: themeColorSelect.value,
      backgroundStyle: backgroundStyleSelect.value,
      detailStrength: detailStrengthRange.value,
      coverStyle: coverStyleSelect.value,
      fontSize: fontSizeRange.value,
      lineHeight: lineHeightRange.value,
      hasMarkdown: Boolean(editor.value.trim())
    };
  }

  async function applyAutomationConfig(config) {
    const hasStandaloneStyleConfig = [
      "pagePreset",
      "fontFamily",
      "headingStyle",
      "themeColor",
      "backgroundStyle",
      "detailStrength",
      "coverStyle",
      "fontSize",
      "lineHeight"
    ].some((key) => Object.prototype.hasOwnProperty.call(config, key));

    if (typeof config.markdown === "string") {
      editor.value = config.markdown;
      updateEditorLineNumbers();
    }
    if (config.templateBundle) {
      applyTemplateBundle(config.templateBundle);
    }
    if (config.pagePreset) {
      pagePresetSelect.value = config.pagePreset;
    }
    if (config.fontFamily) {
      fontFamilySelect.value = config.fontFamily;
    }
    if (config.headingStyle) {
      headingStyleSelect.value = config.headingStyle;
    }
    if (config.themeColor) {
      themeColorSelect.value = config.themeColor;
    }
    if (config.backgroundStyle) {
      backgroundStyleSelect.value = config.backgroundStyle;
    }
    if (config.detailStrength) {
      detailStrengthRange.value = String(config.detailStrength);
    }
    if (config.coverStyle) {
      coverStyleSelect.value = config.coverStyle;
    }
    if (config.fontSize) {
      fontSizeRange.value = String(config.fontSize);
    }
    if (config.lineHeight) {
      lineHeightRange.value = String(config.lineHeight);
    }
    if (!config.templateBundle && hasStandaloneStyleConfig) {
      templateBundleSelect.value = "custom";
      updateTemplateBundleMeta("custom", false);
    }
    if (config.templateStyle) {
      applyTemplateStyle(config.templateStyle, templateBundleSelect.value);
    }

    applyCurrentControls();
    renderPreview();

    await waitForIdle();
    return getAppState();
  }

  templateBundleSelect.addEventListener("change", () => {
    applyTemplateBundle(templateBundleSelect.value);
    renderPreview();
  });

  templateCardButtons.forEach((button) => {
    button.addEventListener("click", () => {
      templateBundleSelect.value = button.dataset.templateCard || "custom";
      applyTemplateBundle(templateBundleSelect.value);
      renderPreview();
    });
  });

  manualControls.forEach((control) => {
    const eventName = control === detailStrengthRange || control === fontSizeRange || control === lineHeightRange
      ? "input"
      : "change";

    control.addEventListener(eventName, () => {
      if (control === pagePresetSelect) {
        applyPagePreset();
      }
      if (control === fontFamilySelect) {
        applyFontPreset();
      }
      if (control === headingStyleSelect) {
        applyHeadingStylePreset();
      }
      if (control === themeColorSelect) {
        applyThemePreset();
      }
      if (control === backgroundStyleSelect) {
        applyBackgroundPreset();
      }
      if (control === detailStrengthRange) {
        applyDetailStrength();
      }
      if (control === coverStyleSelect) {
        applyCoverStyleLabel();
      }
      if (control === fontSizeRange || control === lineHeightRange) {
        updateCSSVariables();
      }
      markTemplateBundleAsCustom();
      renderPreview();
    });
  });

  editor.addEventListener("input", () => {
    updateEditorLineNumbers();
    scheduleRender();
  });
  editor.addEventListener("keydown", handleEditorKeydown);
  editor.addEventListener("scroll", () => {
    if (editorLineNumbers) {
      editorLineNumbers.scrollTop = editor.scrollTop;
    }
  });
  exportBtn.addEventListener("click", () => {
    exporter.exportAllImages({
      exportButtons,
      loading,
      loadingText,
      getPageCount: () => currentPages.length
    });
  });
  exportZipBtn.addEventListener("click", () => {
    exporter.exportZip({
      exportButtons,
      loading,
      loadingText,
      getPageCount: () => currentPages.length
    });
  });
  exportFolderBtn.addEventListener("click", () => {
    exporter.exportToFolder({
      exportButtons,
      loading,
      loadingText,
      getPageCount: () => currentPages.length
    });
  });
  if (exportZipBtnMirror) {
    exportZipBtnMirror.addEventListener("click", () => {
      exportZipBtn.click();
    });
  }
  if (exportFolderBtnMirror) {
    exportFolderBtnMirror.addEventListener("click", () => {
      exportFolderBtn.click();
    });
  }
  clearBtn.addEventListener("click", clearEditor);
  sampleBtn.addEventListener("click", fillSample);

  applyTemplateBundle(templateBundleSelect.value);
  editor.value = presets.sampleMarkdown;
  updateEditorLineNumbers();
  renderPreview();

  window.xhsCardApp = {
    applyConfig: applyAutomationConfig,
    render: async function () {
      renderPreview();
      await waitForIdle();
      return getAppState();
    },
    getState: getAppState
  };
  document.documentElement.dataset.xhsAutomationReady = "true";
})();
