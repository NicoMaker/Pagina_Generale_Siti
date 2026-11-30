/* js/core/loader.js */
(() => {
  "use strict";
  const LS = window.LS;

  async function processFile(file) {
    const url = URL.createObjectURL(file);
    const img = await LS.loader.loadImage(url);
    const exif = await LS.exif.parse(file, img); // Passiamo anche l'immagine per l'OCR

    return {
      id: Math.random().toString(36).slice(2),
      file,
      name: file.name,
      path: file.webkitRelativePath || file.name,
      w: img.naturalWidth,
      h: img.naturalHeight,
      size: file.size,
      thumb: img,
      date: exif.date,
      lat: exif.lat,
      lon: exif.lon,
      stats: {},
    };
  }

  LS.loader = {
    async fromFileList(files) {
      const list = Array.from(files);
      const results = [];
      for (let i = 0; i < list.length; i++) {
        const f = list[i];
        if (
          !f.type.startsWith("image/") &&
          !/\.(jpe?g|png|webp|gif|bmp|avif|heic)$/i.test(f.name)
        )
          continue;
        LS.store.emit("busy", { label: "Carico", done: i, total: list.length });
        try {
          const img = await processFile(f);
          results.push(img);
        } catch (e) {
          console.error("Errore nel caricamento di", f.name, e);
        }
      }
      LS.store.emit("busy", null);
      return results;
    },
    async fromDataTransfer(dt) {
      const files = [];
      if (dt.items) {
        for (let i = 0; i < dt.items.length; i++) {
          if (dt.items[i].kind === "file") {
            files.push(dt.items[i].getAsFile());
          }
        }
      } else {
        files.push(...dt.files);
      }
      return this.fromFileList(files);
    },
    loadImage(url) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = url;
      });
    },
  };
})();
