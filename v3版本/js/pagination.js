(function () {
  function markdownToBlocks(markdown, markdownEngine) {
    if (!markdownEngine || !markdown.trim()) {
      return [];
    }

    const host = document.createElement("div");
    host.innerHTML = markdownEngine.parse(markdown);
    return Array.from(host.childNodes).filter((node) => {
      if (node.nodeType === Node.ELEMENT_NODE) {
        return true;
      }
      return node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== "";
    });
  }

  function normalizeManualPageBreaks(markdown, pageBreakMarker) {
    const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
    const output = [];
    let inFence = false;
    let blankCount = 0;

    function flushBlankLines() {
      if (blankCount >= 2) {
        output.push("");
        output.push(pageBreakMarker);
        output.push("");
      } else if (blankCount === 1) {
        output.push("");
      }
      blankCount = 0;
    }

    for (const line of lines) {
      if (/^\s*(```|~~~)/.test(line)) {
        flushBlankLines();
        inFence = !inFence;
        output.push(line);
        continue;
      }

      if (!inFence && /^\s*(<!--\s*pagebreak\s*-->|\\f|\f)\s*$/i.test(line)) {
        flushBlankLines();
        output.push(pageBreakMarker);
        continue;
      }

      if (!inFence && line.trim() === "") {
        blankCount += 1;
        continue;
      }

      flushBlankLines();
      output.push(line);
    }

    flushBlankLines();
    return output.join("\n");
  }

  function cloneBlock(block) {
    return block.cloneNode(true);
  }

  function hasMeasureContent(measureContent) {
    return Array.from(measureContent.childNodes).some((node) => {
      if (node.nodeType === Node.ELEMENT_NODE) {
        return true;
      }
      return node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== "";
    });
  }

  function resetMeasurePage(measureContent) {
    measureContent.innerHTML = "";
  }

  function isOverflowing(measureContent) {
    return measureContent.scrollHeight > measureContent.clientHeight + 1;
  }

  function tryAppendBlock(block, measureContent) {
    const clone = cloneBlock(block);
    measureContent.appendChild(clone);

    if (isOverflowing(measureContent)) {
      clone.remove();
      return false;
    }

    return true;
  }

  function createListPiece(listElement, item, itemIndex) {
    const piece = document.createElement(listElement.tagName.toLowerCase());
    Array.from(listElement.attributes).forEach((attribute) => {
      if (attribute.name !== "start") {
        piece.setAttribute(attribute.name, attribute.value);
      }
    });

    if (listElement.tagName.toLowerCase() === "ol") {
      const start = Number(listElement.getAttribute("start") || "1");
      piece.setAttribute("start", String(start + itemIndex));
    }

    piece.appendChild(item.cloneNode(true));
    return piece;
  }

  function createBlockquotePiece(blockquoteElement, childNode) {
    const piece = document.createElement("blockquote");
    Array.from(blockquoteElement.attributes).forEach((attribute) => {
      piece.setAttribute(attribute.name, attribute.value);
    });
    piece.appendChild(childNode.cloneNode(true));
    return piece;
  }

  function createTablePiece(tableElement, row, rowIndex) {
    const piece = document.createElement("table");
    Array.from(tableElement.attributes).forEach((attribute) => {
      piece.setAttribute(attribute.name, attribute.value);
    });

    const sourceHead = tableElement.querySelector("thead");
    if (sourceHead) {
      piece.appendChild(sourceHead.cloneNode(true));
    }

    const body = document.createElement("tbody");
    if (!sourceHead && rowIndex === 0 && row.parentElement.tagName.toLowerCase() === "thead") {
      const thead = document.createElement("thead");
      thead.appendChild(row.cloneNode(true));
      piece.appendChild(thead);
      return piece;
    }

    body.appendChild(row.cloneNode(true));
    piece.appendChild(body);
    return piece;
  }

  function splitOversizedBlock(block) {
    if (block.nodeType !== Node.ELEMENT_NODE) {
      return null;
    }

    const tagName = block.tagName.toLowerCase();

    if ((tagName === "ul" || tagName === "ol") && block.children.length > 1) {
      return Array.from(block.children).map((item, index) => createListPiece(block, item, index));
    }

    if (tagName === "blockquote") {
      const meaningfulChildren = Array.from(block.childNodes).filter((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          return true;
        }
        return node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== "";
      });

      if (meaningfulChildren.length > 1) {
        return meaningfulChildren.map((child) => createBlockquotePiece(block, child));
      }
    }

    if (tagName === "table") {
      const rows = Array.from(block.querySelectorAll("tbody tr"));
      if (rows.length > 1) {
        return rows.map((row, index) => createTablePiece(block, row, index));
      }
    }

    return null;
  }

  function flushCurrentPage(pages, measureContent, syncMeasureCoverClass, options) {
    const html = measureContent.innerHTML.trim();
    if (!html) {
      resetMeasurePage(measureContent);
      return;
    }

    pages.push({
      html,
      overflow: Boolean(options && options.overflow)
    });

    resetMeasurePage(measureContent);
    syncMeasureCoverClass(pages.length);
  }

  function placeBlockOnPages(block, pages, context) {
    if (tryAppendBlock(block, context.measureContent)) {
      return;
    }

    if (hasMeasureContent(context.measureContent)) {
      flushCurrentPage(pages, context.measureContent, context.syncMeasureCoverClass);
      if (tryAppendBlock(block, context.measureContent)) {
        return;
      }
    }

    const pieces = splitOversizedBlock(block);
    if (pieces && pieces.length) {
      pieces.forEach((piece) => placeBlockOnPages(piece, pages, context));
      return;
    }

    context.measureContent.appendChild(cloneBlock(block));
    flushCurrentPage(pages, context.measureContent, context.syncMeasureCoverClass, { overflow: true });
  }

  function buildPages(options) {
    const normalized = normalizeManualPageBreaks(options.markdown, options.pageBreakMarker);
    const sections = normalized.split(options.pageBreakMarker);
    const pages = [];

    resetMeasurePage(options.measureContent);
    options.syncMeasureCoverClass(0);

    sections.forEach((section, index) => {
      const blocks = markdownToBlocks(section, options.markdownEngine);
      blocks.forEach((block) => placeBlockOnPages(block, pages, options));

      if (index < sections.length - 1) {
        flushCurrentPage(pages, options.measureContent, options.syncMeasureCoverClass);
      }
    });

    flushCurrentPage(pages, options.measureContent, options.syncMeasureCoverClass);
    return pages;
  }

  window.XHSPagination = {
    buildPages
  };
})();
