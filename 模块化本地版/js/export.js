(function () {
  function getSurfaces() {
    const surfaces = Array.from(document.querySelectorAll(".page-surface"));
    if (!surfaces.length) {
      return [];
    }
    return surfaces;
  }

  function ensureDependencies() {
    if (typeof window.html2canvas === "undefined") {
      window.alert("本地导出依赖未加载成功，请检查 libs/html2canvas.min.js 是否存在。");
      return false;
    }
    return true;
  }

  function setExportButtonsDisabled(buttons, disabled) {
    buttons.forEach((button) => {
      if (button) {
        button.disabled = disabled;
      }
    });
  }

  function canvasToBlob(canvas) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        reject(new Error("无法把画布转换成图片文件。"));
      }, "image/png");
    });
  }

  async function renderSurfaceArtifacts(surfaces, options, progressLabel) {
    const artifacts = [];

    for (let index = 0; index < surfaces.length; index += 1) {
      options.loadingText.textContent = `${progressLabel}第 ${index + 1} / ${surfaces.length} 张图片...`;
      const canvas = await window.html2canvas(surfaces[index], {
        scale: 2,
        backgroundColor: "#ffffff",
        useCORS: true,
        logging: false
      });
      const blob = await canvasToBlob(canvas);
      artifacts.push({
        index,
        filename: `xhs-page-${String(index + 1).padStart(2, "0")}.png`,
        blob
      });

      if (index < surfaces.length - 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 100));
      }
    }

    return artifacts;
  }

  async function runExportTask(options, task) {
    const surfaces = getSurfaces();
    if (!surfaces.length || !ensureDependencies()) {
      return;
    }

    setExportButtonsDisabled(options.exportButtons, true);
    options.loading.classList.add("is-visible");

    try {
      await task(surfaces);
      options.loadingText.textContent = "导出完成";
      window.setTimeout(() => {
        options.loading.classList.remove("is-visible");
        options.loadingText.textContent = "正在导出图片...";
      }, 500);
    } catch (error) {
      console.error(error);
      window.alert("导出失败，请重试。");
      options.loading.classList.remove("is-visible");
      options.loadingText.textContent = "正在导出图片...";
    } finally {
      setExportButtonsDisabled(options.exportButtons, options.getPageCount() === 0);
    }
  }

  async function exportAllImages(options) {
    await runExportTask(options, async function (surfaces) {
      const artifacts = await renderSurfaceArtifacts(surfaces, options, "正在生成");
      for (const artifact of artifacts) {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(artifact.blob);
        link.download = artifact.filename;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        await new Promise((resolve) => window.setTimeout(resolve, 160));
      }
    });
  }

  async function exportZip(options) {
    await runExportTask(options, async function (surfaces) {
      if (typeof window.JSZip === "undefined") {
        throw new Error("ZIP 依赖未加载成功，请检查 libs/jszip.min.js 是否存在。");
      }
      const zip = new window.JSZip();
      const artifacts = await renderSurfaceArtifacts(surfaces, options, "正在打包");
      artifacts.forEach((artifact) => {
        zip.file(artifact.filename, artifact.blob);
      });

      options.loadingText.textContent = "正在生成 ZIP 压缩包...";
      const zipBlob = await zip.generateAsync({ type: "blob" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(zipBlob);
      link.download = "xhs-pages.zip";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    });
  }

  async function exportToFolder(options) {
    if (typeof window.showDirectoryPicker !== "function") {
      window.alert("当前浏览器不支持直接保存到文件夹。建议改用“下载 ZIP 压缩包”。");
      return;
    }

    await runExportTask(options, async function (surfaces) {
      const directoryHandle = await window.showDirectoryPicker({
        id: "xhs-export-folder",
        mode: "readwrite"
      });
      const artifacts = await renderSurfaceArtifacts(surfaces, options, "正在写入");

      for (const artifact of artifacts) {
        options.loadingText.textContent = `正在写入 ${artifact.filename}...`;
        const fileHandle = await directoryHandle.getFileHandle(artifact.filename, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(artifact.blob);
        await writable.close();
      }
    });
  }

  window.XHSExporter = {
    exportAllImages,
    exportZip,
    exportToFolder
  };
})();
