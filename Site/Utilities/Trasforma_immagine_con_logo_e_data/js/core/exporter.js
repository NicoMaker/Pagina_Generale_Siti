/* js/core/exporter.js */
(() => {
  "use strict";
  const LS = window.LS;

  function mimeFor(item, settings) {
    if (settings.format === "png") return "image/png";
    if (settings.format === "jpeg") return "image/jpeg";
    if (settings.format === "webp") return "image/webp";

    const originalMime = LS.utils.MIME[LS.utils.extOf(item.name)];
    return ["image/jpeg", "image/png", "image/webp"].includes(originalMime)
      ? originalMime
      : "image/jpeg";
  }

  function extensionFor(mime) {
    if (mime === "image/png") return ".png";
    if (mime === "image/webp") return ".webp";
    return ".jpg";
  }

  // Con "ordina per data" il nome inizia con 001-, 002-... così l'ordine resta
  // giusto in qualsiasi cartella o programma ZIP.
  function outputName(item, settings, mime, order) {
    const baseName = item.name.replace(/\.[^.]+$/, "") || "immagine";
    let prefix = "";
    if (settings.sortByDate && order) {
      prefix =
        String(order.index + 1).padStart(
          Math.max(3, String(order.total).length),
          "0",
        ) + "-";
    }
    return `${prefix}${baseName}${settings.suffix || "-logo"}${extensionFor(mime)}`;
  }

  LS.exporter = {
    async renderCanvas(it, logo, settings, maxSize, options) {
      const src = it.url || it.thumbUrl;
      if (!src)
        throw new Error(`Immagine sorgente non disponibile: ${it.name}`);

      const img = await LS.loader.loadImage(src);
      const scale = maxSize ? Math.min(1, maxSize / img.naturalWidth) : 1;
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;

      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Impossibile creare il canvas di esportazione");
      ctx.drawImage(img, 0, 0, w, h);

      LS.watermark.render(ctx, img, logo, settings, w, h, {
        info: { lines: LS.stamp.lines(it, settings), stats: it.stats },
        noLogo: options?.noLogo,
        noInfo: options?.noInfo,
      });

      return canvas;
    },

    async renderBlob(it, logo, settings) {
      const canvas = await this.renderCanvas(it, logo, settings, null, {});
      const requestedType = mimeFor(it, settings);
      const quality = settings.quality == null ? 0.9 : settings.quality / 100;

      return new Promise((resolve, reject) => {
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else
              reject(
                new Error(`Impossibile codificare l’immagine: ${it.name}`),
              );
          },
          requestedType,
          requestedType === "image/png" ? undefined : quality,
        );
      });
    },

    async downloadOne(it, silent = false, order) {
      if (!it || !it.name)
        throw new Error("Immagine non valida per l’esportazione");
      const { logo, settings } = LS.store.state;
      const blob = await this.renderBlob(it, logo, settings);
      const filename = outputName(it, settings, blob.type, order);
      LS.utils.downloadBlob(blob, filename);
      return !silent;
    },

    async generateZip(list) {
      if (!window.JSZip) throw new Error("Libreria ZIP non caricata");
      if (!Array.isArray(list) || list.length === 0)
        throw new Error("Non ci sono immagini da inserire nello ZIP");

      const { logo, settings } = LS.store.state;
      const zip = new window.JSZip();
      const total = list.length;
      const usedNames = new Map();
      let added = 0;

      try {
        for (let i = 0; i < total; i++) {
          const item = list[i];
          LS.store.emit("busy", {
            label: "Preparo lo ZIP",
            done: i,
            total,
          });

          try {
            const blob = await this.renderBlob(item, logo, settings);
            const desiredName = outputName(item, settings, blob.type, {
              index: i,
              total,
            });
            const count = (usedNames.get(desiredName) || 0) + 1;
            usedNames.set(desiredName, count);
            const dot = desiredName.lastIndexOf(".");
            const fileName =
              count === 1
                ? desiredName
                : `${desiredName.slice(0, dot)} (${count})${desiredName.slice(dot)}`;
            zip.file(fileName, blob);
            added++;
          } catch (error) {
            console.error("Errore durante l’esportazione di", item.name, error);
          }
        }

        if (added === 0)
          throw new Error("Nessuna immagine è stata esportata correttamente");

        LS.store.emit("busy", { label: "Genero lo ZIP", done: total, total });
        const content = await zip.generateAsync(
          { type: "blob" },
          (metadata) => {
            LS.store.emit("busy", {
              label: "Genero lo ZIP",
              done: total,
              total,
              percent: metadata.percent,
            });
          },
        );
        LS.utils.downloadBlob(
          content,
          `Logo-Stamp-${LS.utils.timestamp()}.zip`,
        );
        return content;
      } finally {
        LS.store.emit("busy", null);
      }
    },

    // Alias mantenuto per compatibilità con eventuali chiamanti precedenti.
    async exportZip(list) {
      return this.generateZip(list);
    },
  };
})();
