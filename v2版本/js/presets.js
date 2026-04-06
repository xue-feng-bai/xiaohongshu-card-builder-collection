(function () {
  const PAGE_BREAK_MARKER = "<!-- md2xhs-pagebreak -->";
  const sampleMarkdown = `# 把一篇长文，整理成适合发布的小红书卡片

很多时候，写作的问题不是没有内容，而是内容没有被整理成适合阅读的节奏。

## 我现在的整理步骤

- 先把所有原始想法完整写出来
- 再拆成一个个能独立成立的小块
- 最后只保留真正推动读者继续看下去的句子

## 第一页应该放什么

第一页不是摘要，也不是目录。第一页最重要的是让读者立刻知道：这篇内容和他有什么关系。

> 如果用户在 2 秒内看不懂你在说什么，后面写得再认真，也很容易被划走。

## 一个简单的方法

把每一页都当成一个小结论，而不是把一大段内容平均切碎。这样分页会更自然，读起来也更像真正的卡片。

\`\`\`js
function keepOnlyUsefulLines(lines) {
  return lines.filter((line) => line.trim().length > 0);
}
\`\`\`


## 什么时候手动分页

当你明显感觉一个部分已经讲完了，就可以连续空两行，或者写一个 \`<!-- pagebreak -->\`，直接强制进入下一页。

<!-- pagebreak -->

## 最后一页适合放什么

最后一页不要重复前面讲过的话。更好的做法是给读者一个明确动作，比如：

1. 保存这组卡片
2. 今晚就按这个方法写一篇
3. 明天回来看哪些句子最值得保留

真正有用的内容，不是信息量最大，而是最容易被人立刻拿去用。`;

  const PAGE_PRESETS = {
    "xhs-standard": { label: "小红书标准", width: 390, height: 520, paddingX: 32, paddingY: 40 },
    compact: { label: "紧凑", width: 360, height: 480, paddingX: 28, paddingY: 34 },
    poster: { label: "海报", width: 420, height: 560, paddingX: 34, paddingY: 42 },
    square: { label: "方形", width: 400, height: 400, paddingX: 32, paddingY: 32 },
    tall: { label: "长图", width: 420, height: 630, paddingX: 34, paddingY: 44 }
  };

  const FONT_PRESETS = {
    sans: {
      label: "清爽黑体",
      body: '"PingFang SC", "Noto Sans SC", "Segoe UI", sans-serif',
      heading: '"PingFang SC", "Noto Sans SC", "Segoe UI", sans-serif'
    },
    mix: {
      label: "黑体正文 + 宋体标题",
      body: '"PingFang SC", "Noto Sans SC", "Segoe UI", sans-serif',
      heading: '"Songti SC", "STSong", "Noto Serif SC", serif'
    },
    serif: {
      label: "杂志宋体",
      body: '"Songti SC", "STSong", "Noto Serif SC", serif',
      heading: '"Songti SC", "STSong", "Noto Serif SC", serif'
    },
    yahei: {
      label: "微软雅黑",
      body: '"Microsoft YaHei", "PingFang SC", sans-serif',
      heading: '"Microsoft YaHei", "PingFang SC", sans-serif'
    },
    kaiti: {
      label: "楷体风格",
      body: '"Kaiti SC", "STKaiti", "KaiTi", serif',
      heading: '"Kaiti SC", "STKaiti", "KaiTi", serif'
    }
  };

  const HEADING_STYLE_PRESETS = {
    "soft-mark": {
      label: "柔光底纹",
      bg: "linear-gradient(180deg, transparent 0%, transparent 56%, var(--page-accent-soft) 56%, var(--page-accent-soft) 100%)",
      borderLeft: "0 solid transparent",
      outline: "0 solid transparent",
      radius: "8px",
      paddingInline: "0",
      paddingBlock: "0"
    },
    underline: {
      label: "强调下划线",
      bg: "linear-gradient(180deg, transparent 0%, transparent calc(100% - 6px), var(--page-accent-color) calc(100% - 6px), var(--page-accent-color) 100%)",
      borderLeft: "0 solid transparent",
      outline: "0 solid transparent",
      radius: "0",
      paddingInline: "0",
      paddingBlock: "0"
    },
    ribbon: {
      label: "左侧色带",
      bg: "linear-gradient(90deg, var(--page-accent-soft), rgba(255, 255, 255, 0))",
      borderLeft: "4px solid var(--page-accent-color)",
      outline: "0 solid transparent",
      radius: "10px",
      paddingInline: "10px",
      paddingBlock: "4px"
    },
    outline: {
      label: "描边标题",
      bg: "rgba(255, 255, 255, 0.56)",
      borderLeft: "0 solid transparent",
      outline: "1px solid var(--page-surface-border)",
      radius: "12px",
      paddingInline: "10px",
      paddingBlock: "4px"
    },
    none: {
      label: "无高亮",
      bg: "none",
      borderLeft: "0 solid transparent",
      outline: "0 solid transparent",
      radius: "0",
      paddingInline: "0",
      paddingBlock: "0"
    }
  };

  const THEME_PRESETS = {
    "warm-coral": {
      label: "暖杏红",
      accent: "#b83d31",
      accentSoft: "rgba(224, 90, 71, 0.14)",
      surfaceBorder: "rgba(184, 61, 49, 0.18)",
      decorTopRight: "radial-gradient(circle at top right, rgba(224, 90, 71, 0.16), transparent 24%)",
      decorBottomLeft: "radial-gradient(circle at bottom left, rgba(216, 155, 79, 0.14), transparent 22%)",
      text: "#2b201a",
      heading: "#241711",
      link: "#b83d31",
      strong: "#211610",
      blockquoteBg: "rgba(255, 244, 235, 0.9)",
      blockquoteBorder: "rgba(224, 90, 71, 0.72)",
      blockquoteText: "#6d5448",
      inlineCodeBg: "rgba(123, 82, 56, 0.08)",
      preBg: "#2e2420",
      preText: "#fff5ef",
      hr: "rgba(123, 82, 56, 0.16)",
      tableBorder: "rgba(123, 82, 56, 0.14)",
      tableHeadBg: "rgba(255, 244, 235, 0.88)"
    },
    "forest-ink": {
      label: "森林墨绿",
      accent: "#35694e",
      accentSoft: "rgba(53, 105, 78, 0.14)",
      surfaceBorder: "rgba(53, 105, 78, 0.2)",
      decorTopRight: "radial-gradient(circle at top right, rgba(53, 105, 78, 0.18), transparent 24%)",
      decorBottomLeft: "radial-gradient(circle at bottom left, rgba(135, 180, 152, 0.16), transparent 22%)",
      text: "#1d2a22",
      heading: "#132018",
      link: "#35694e",
      strong: "#0f1a14",
      blockquoteBg: "rgba(230, 244, 236, 0.92)",
      blockquoteBorder: "rgba(53, 105, 78, 0.72)",
      blockquoteText: "#325443",
      inlineCodeBg: "rgba(53, 105, 78, 0.12)",
      preBg: "#1b2a23",
      preText: "#ecf7ef",
      hr: "rgba(53, 105, 78, 0.18)",
      tableBorder: "rgba(53, 105, 78, 0.16)",
      tableHeadBg: "rgba(232, 244, 236, 0.94)"
    },
    "ocean-blue": {
      label: "海盐蓝",
      accent: "#2f6f9d",
      accentSoft: "rgba(47, 111, 157, 0.14)",
      surfaceBorder: "rgba(47, 111, 157, 0.2)",
      decorTopRight: "radial-gradient(circle at top right, rgba(47, 111, 157, 0.18), transparent 24%)",
      decorBottomLeft: "radial-gradient(circle at bottom left, rgba(120, 180, 220, 0.16), transparent 22%)",
      text: "#1f2a35",
      heading: "#17212b",
      link: "#2f6f9d",
      strong: "#121c26",
      blockquoteBg: "rgba(234, 245, 251, 0.92)",
      blockquoteBorder: "rgba(47, 111, 157, 0.72)",
      blockquoteText: "#45647d",
      inlineCodeBg: "rgba(47, 111, 157, 0.12)",
      preBg: "#1c2935",
      preText: "#eef7fd",
      hr: "rgba(47, 111, 157, 0.18)",
      tableBorder: "rgba(47, 111, 157, 0.16)",
      tableHeadBg: "rgba(232, 244, 252, 0.94)"
    },
    "plum-night": {
      label: "梅子夜色",
      accent: "#884c84",
      accentSoft: "rgba(136, 76, 132, 0.14)",
      surfaceBorder: "rgba(136, 76, 132, 0.2)",
      decorTopRight: "radial-gradient(circle at top right, rgba(136, 76, 132, 0.18), transparent 24%)",
      decorBottomLeft: "radial-gradient(circle at bottom left, rgba(204, 132, 188, 0.14), transparent 22%)",
      text: "#2d1f2f",
      heading: "#211423",
      link: "#884c84",
      strong: "#180f19",
      blockquoteBg: "rgba(247, 237, 246, 0.92)",
      blockquoteBorder: "rgba(136, 76, 132, 0.7)",
      blockquoteText: "#6e506d",
      inlineCodeBg: "rgba(136, 76, 132, 0.12)",
      preBg: "#261a28",
      preText: "#f9f1f8",
      hr: "rgba(136, 76, 132, 0.18)",
      tableBorder: "rgba(136, 76, 132, 0.16)",
      tableHeadBg: "rgba(245, 235, 245, 0.94)"
    },
    "mono-paper": {
      label: "黑白纸感",
      accent: "#333333",
      accentSoft: "rgba(0, 0, 0, 0.08)",
      surfaceBorder: "rgba(60, 60, 60, 0.16)",
      decorTopRight: "radial-gradient(circle at top right, rgba(90, 90, 90, 0.12), transparent 24%)",
      decorBottomLeft: "radial-gradient(circle at bottom left, rgba(140, 140, 140, 0.1), transparent 22%)",
      text: "#222222",
      heading: "#111111",
      link: "#333333",
      strong: "#000000",
      blockquoteBg: "rgba(243, 243, 243, 0.94)",
      blockquoteBorder: "rgba(70, 70, 70, 0.68)",
      blockquoteText: "#555555",
      inlineCodeBg: "rgba(0, 0, 0, 0.08)",
      preBg: "#202020",
      preText: "#f5f5f5",
      hr: "rgba(60, 60, 60, 0.16)",
      tableBorder: "rgba(80, 80, 80, 0.16)",
      tableHeadBg: "rgba(242, 242, 242, 0.94)"
    },
    "film-noir": {
      label: "胶片夜幕",
      accent: "#f1b36b",
      accentSoft: "rgba(241, 179, 107, 0.14)",
      surfaceBorder: "rgba(241, 179, 107, 0.2)",
      decorTopRight: "radial-gradient(circle at top right, rgba(241, 179, 107, 0.14), transparent 24%)",
      decorBottomLeft: "radial-gradient(circle at bottom left, rgba(120, 87, 62, 0.18), transparent 22%)",
      text: "#f1e8dd",
      heading: "#fff6eb",
      link: "#ffd09a",
      strong: "#fff9f2",
      blockquoteBg: "rgba(255, 246, 233, 0.08)",
      blockquoteBorder: "rgba(241, 179, 107, 0.72)",
      blockquoteText: "#e8d6bf",
      inlineCodeBg: "rgba(255, 255, 255, 0.08)",
      preBg: "#16100d",
      preText: "#fff5e7",
      hr: "rgba(255, 235, 212, 0.14)",
      tableBorder: "rgba(255, 235, 212, 0.12)",
      tableHeadBg: "rgba(255, 248, 238, 0.08)"
    },
    "jade-ink": {
      label: "玉墨新中式",
      accent: "#2f6a58",
      accentSoft: "rgba(47, 106, 88, 0.12)",
      surfaceBorder: "rgba(47, 106, 88, 0.18)",
      decorTopRight: "radial-gradient(circle at top right, rgba(47, 106, 88, 0.12), transparent 24%)",
      decorBottomLeft: "radial-gradient(circle at bottom left, rgba(183, 73, 55, 0.12), transparent 22%)",
      text: "#22302a",
      heading: "#16211d",
      link: "#2f6a58",
      strong: "#111915",
      blockquoteBg: "rgba(239, 245, 241, 0.92)",
      blockquoteBorder: "rgba(47, 106, 88, 0.65)",
      blockquoteText: "#49635a",
      inlineCodeBg: "rgba(47, 106, 88, 0.08)",
      preBg: "#1f2b26",
      preText: "#eef5f0",
      hr: "rgba(47, 106, 88, 0.14)",
      tableBorder: "rgba(47, 106, 88, 0.14)",
      tableHeadBg: "rgba(237, 243, 239, 0.94)"
    }
  };

  const BACKGROUND_PRESETS = {
    "soft-glow": {
      label: "柔和光斑",
      surface: "linear-gradient(180deg, #fffefb 0%, #fff9f4 100%)",
      orbTop: "radial-gradient(circle, rgba(224, 90, 71, 0.16), transparent 70%)",
      orbBottom: "radial-gradient(circle, rgba(216, 155, 79, 0.14), transparent 72%)",
      pattern: "none",
      patternOpacity: 0
    },
    "paper-grain": {
      label: "纸张浅纹",
      surface: "linear-gradient(180deg, #fffdf9 0%, #faf6ef 100%)",
      orbTop: "radial-gradient(circle, rgba(184, 156, 112, 0.12), transparent 72%)",
      orbBottom: "radial-gradient(circle, rgba(124, 103, 83, 0.09), transparent 74%)",
      pattern:
        "repeating-linear-gradient(0deg, rgba(90, 68, 52, 0.06) 0 1px, transparent 1px 12px), repeating-linear-gradient(90deg, rgba(90, 68, 52, 0.04) 0 1px, transparent 1px 18px)",
      patternOpacity: 0.35
    },
    "notebook-grid": {
      label: "方格纸",
      surface: "linear-gradient(180deg, #fffefc 0%, #f9f7ef 100%)",
      orbTop: "radial-gradient(circle, rgba(104, 146, 224, 0.12), transparent 72%)",
      orbBottom: "radial-gradient(circle, rgba(196, 214, 247, 0.18), transparent 74%)",
      pattern:
        "repeating-linear-gradient(0deg, rgba(96, 136, 212, 0.12) 0 1px, transparent 1px 24px), repeating-linear-gradient(90deg, rgba(96, 136, 212, 0.12) 0 1px, transparent 1px 24px)",
      patternOpacity: 0.9
    },
    "newspaper-layout": {
      label: "报纸版式",
      surface: "linear-gradient(180deg, #f6f1e7 0%, #ebe3d5 100%)",
      orbTop: "radial-gradient(circle, rgba(150, 122, 88, 0.1), transparent 72%)",
      orbBottom: "radial-gradient(circle, rgba(98, 78, 55, 0.08), transparent 74%)",
      pattern:
        "repeating-linear-gradient(90deg, rgba(88, 69, 49, 0.09) 0 1px, transparent 1px 108px), repeating-linear-gradient(0deg, rgba(88, 69, 49, 0.035) 0 1px, transparent 1px 22px)",
      patternOpacity: 0.85
    },
    "sunset-sheet": {
      label: "日落暖纸",
      surface: "linear-gradient(180deg, #fff6ef 0%, #ffe9df 100%)",
      orbTop: "radial-gradient(circle, rgba(240, 126, 92, 0.22), transparent 70%)",
      orbBottom: "radial-gradient(circle, rgba(255, 190, 112, 0.18), transparent 72%)",
      pattern: "none",
      patternOpacity: 0
    },
    "mint-fog": {
      label: "薄荷雾面",
      surface: "linear-gradient(180deg, #f7fffb 0%, #eef8f4 100%)",
      orbTop: "radial-gradient(circle, rgba(92, 175, 152, 0.16), transparent 72%)",
      orbBottom: "radial-gradient(circle, rgba(171, 214, 197, 0.18), transparent 74%)",
      pattern: "none",
      patternOpacity: 0
    },
    "midnight-board": {
      label: "冷灰展板",
      surface: "linear-gradient(180deg, #f3f6f9 0%, #e4ebf2 100%)",
      orbTop: "radial-gradient(circle, rgba(102, 175, 220, 0.2), transparent 70%)",
      orbBottom: "radial-gradient(circle, rgba(136, 110, 201, 0.14), transparent 72%)",
      pattern:
        "repeating-linear-gradient(0deg, rgba(84, 104, 124, 0.05) 0 1px, transparent 1px 18px)",
      patternOpacity: 0.35
    },
    "cinema-haze": {
      label: "电影雾幕",
      surface: "linear-gradient(180deg, #231916 0%, #120d0d 100%)",
      orbTop: "radial-gradient(circle, rgba(241, 179, 107, 0.26), transparent 68%)",
      orbBottom: "radial-gradient(circle, rgba(124, 93, 74, 0.24), transparent 74%)",
      pattern:
        "repeating-linear-gradient(0deg, rgba(255, 248, 239, 0.03) 0 1px, transparent 1px 4px), repeating-linear-gradient(90deg, rgba(255, 248, 239, 0.015) 0 1px, transparent 1px 18px)",
      patternOpacity: 0.6
    },
    "scrapbook-paper": {
      label: "手账拼贴纸",
      surface: "linear-gradient(180deg, #fff8f0 0%, #f8efe4 100%)",
      orbTop: "radial-gradient(circle, rgba(243, 143, 121, 0.18), transparent 70%)",
      orbBottom: "radial-gradient(circle, rgba(108, 148, 221, 0.16), transparent 72%)",
      pattern:
        "repeating-linear-gradient(12deg, rgba(130, 98, 72, 0.045) 0 2px, transparent 2px 26px), repeating-linear-gradient(90deg, rgba(130, 98, 72, 0.04) 0 1px, transparent 1px 22px)",
      patternOpacity: 0.75
    },
    "rice-paper": {
      label: "宣纸雅纹",
      surface: "linear-gradient(180deg, #fcfaf4 0%, #f3ede2 100%)",
      orbTop: "radial-gradient(circle, rgba(47, 106, 88, 0.1), transparent 72%)",
      orbBottom: "radial-gradient(circle, rgba(183, 73, 55, 0.1), transparent 74%)",
      pattern:
        "repeating-linear-gradient(0deg, rgba(102, 91, 72, 0.028) 0 2px, transparent 2px 16px), repeating-linear-gradient(90deg, rgba(102, 91, 72, 0.02) 0 1px, transparent 1px 20px)",
      patternOpacity: 0.55
    }
  };

  const TEMPLATE_BUNDLES = {
    "big-impact": {
      label: "大字冲击",
      summary: "适合做高点击封面，大标题、强对比、第一页更有抓力。",
      templateStyle: "big-impact",
      settings: {
        pagePreset: "poster",
        fontFamily: "sans",
        headingStyle: "underline",
        themeColor: "warm-coral",
        backgroundStyle: "sunset-sheet",
        detailStrength: 135,
        coverStyle: "poster",
        fontSize: 18,
        lineHeight: 1.7
      }
    },
    "magazine-air": {
      label: "杂志留白",
      summary: "更克制、干净、轻奢，适合知识整理、观点表达和审美型内容。",
      templateStyle: "magazine-air",
      settings: {
        pagePreset: "poster",
        fontFamily: "serif",
        headingStyle: "none",
        themeColor: "mono-paper",
        backgroundStyle: "paper-grain",
        detailStrength: 70,
        coverStyle: "minimal",
        fontSize: 16,
        lineHeight: 1.95
      }
    },
    "film-mood": {
      label: "电影氛围",
      summary: "更有情绪和故事感，适合文案型、独白型、情绪共鸣型内容。",
      templateStyle: "film-mood",
      settings: {
        pagePreset: "tall",
        fontFamily: "mix",
        headingStyle: "outline",
        themeColor: "film-noir",
        backgroundStyle: "cinema-haze",
        detailStrength: 120,
        coverStyle: "centered",
        fontSize: 16,
        lineHeight: 1.82
      }
    },
    "collage-journal": {
      label: "拼贴手账",
      summary: "更生活化、更像博主手账页，适合经验分享、清单和日常记录。",
      templateStyle: "collage-journal",
      settings: {
        pagePreset: "xhs-standard",
        fontFamily: "mix",
        headingStyle: "ribbon",
        themeColor: "warm-coral",
        backgroundStyle: "scrapbook-paper",
        detailStrength: 115,
        coverStyle: "poster",
        fontSize: 16,
        lineHeight: 1.78
      }
    },
    "neo-chinese": {
      label: "新中式雅致",
      summary: "更克制雅致，适合传统文化、美学、品牌理念和格调内容。",
      templateStyle: "neo-chinese",
      settings: {
        pagePreset: "poster",
        fontFamily: "kaiti",
        headingStyle: "soft-mark",
        themeColor: "jade-ink",
        backgroundStyle: "rice-paper",
        detailStrength: 90,
        coverStyle: "minimal",
        fontSize: 17,
        lineHeight: 1.86
      }
    },
    custom: {
      label: "自定义混搭",
      summary: "保留你当前手动调整的组合，不再强制套用单一模板。",
      templateStyle: "custom",
      settings: null
    }
  };

  const COVER_STYLE_CLASS_MAP = {
    plain: "",
    minimal: "is-cover-minimal",
    poster: "is-cover-poster",
    centered: "is-cover-centered"
  };

  window.XHSPresets = {
    PAGE_BREAK_MARKER,
    sampleMarkdown,
    PAGE_PRESETS,
    FONT_PRESETS,
    HEADING_STYLE_PRESETS,
    THEME_PRESETS,
    BACKGROUND_PRESETS,
    TEMPLATE_BUNDLES,
    COVER_STYLE_CLASS_MAP
  };
})();
