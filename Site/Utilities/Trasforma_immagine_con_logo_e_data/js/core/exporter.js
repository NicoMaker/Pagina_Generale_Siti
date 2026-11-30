/* js/core/exporter.js */
(() => {
  "use strict";
  const LS = window.LS;

  LS.exporter = {
    async renderCanvas(it, logo, settings, maxSize, options) {
      const canvas = document.createElement("canvas");
      const img = it.thumb;
      const w = maxSize || img.width;
      const h = Math.round((img.height / img.width) * w);
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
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
      return new Promise((resolve) => {
        canvas.toBlob(
          (blob) => resolve(blob),
          "image/jpeg",
          settings.quality / 100,
        );
      });
    },

    async exportZip(list, logo, settings) {
      const zip = new JSZip();
      const total = list.length;

      for (let i = 0; i < total; i++) {
        const it = list[i];
        LS.store.emit("busy", { label: "Preparo lo ZIP", done: i, total });

        try {
          const blob = await this.renderBlob(it, logo, settings);
          const ext = it.name.match(/\.[^.]+$/) || [".jpg"];
          const baseName = it.name.replace(/\.[^.]+$/, "");
          const suffix = settings.suffix || "-logo";
          const fileName = `${baseName}${suffix}${ext[0]}`;

          zip.file(fileName, blob);
        } catch (e) {
          console.error("Errore ZIP per", it.name, e);
        }
      }

      LS.store.emit("busy", { label: "Genero lo ZIP", done: total, total });
      const content = await zip.generateAsync({ type: "blob" });
      LS.store.emit("busy", null);
      return content;
    },
  };
})();
