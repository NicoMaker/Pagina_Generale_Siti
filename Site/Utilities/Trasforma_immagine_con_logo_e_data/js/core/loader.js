/* js/core/loader.js */
(() => {
  "use strict";
  const LS = window.LS;

  const CONCURRENCY_LIMIT = 3;

  async function processQueue(items, processFn) {
    const queue = [...items];
    const results = [];

    const workers = Array.from({ length: CONCURRENCY_LIMIT }, async () => {
      while (queue.length > 0) {
        const item = queue.shift();
        if (!item) break;
        try {
          const res = await processFn(item);
          if (res) results.push(res);
        } catch (e) {
          console.error("Errore:", item.name, e);
        }
      }
    });

    await Promise.all(workers);
    return results;
  }

  LS.loader = {
    fromFileList(fileList) {
      return Array.from(fileList).filter((f) => {
        const type = typeof f.type === "string" ? f.type : "";
        const name = typeof f.name === "string" ? f.name : "";
        return (
          type.startsWith("image/") ||
          LS.utils.isImageName(name) ||
          name.toLowerCase().endsWith(".zip") ||
          type === "application/zip" ||
          type === "application/x-zip-compressed"
        );
      });
    },

    async fromDataTransfer(dataTransfer) {
      return this.fromFileList(dataTransfer.files);
    },

    // Carica e decodifica un'immagine da URL o blob URL.
    loadImage(src) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () =>
          reject(new Error("Formato immagine non supportato o file corrotto"));
        img.src = src;
      });
    },

    async loadImageFile(file) {
      return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();

        img.onload = async () => {
          let exifData = null;
          try {
            exifData = await LS.exif.read(file);
          } catch (e) {
            console.warn("EXIF err", e);
          }

          const thumbCanvas = document.createElement("canvas");
          const MAX_THUMB = 600;
          let tw = img.naturalWidth,
            th = img.naturalHeight;
          if (tw > th) {
            if (tw > MAX_THUMB) {
              th = Math.round(th * (MAX_THUMB / tw));
              tw = MAX_THUMB;
            }
          } else if (th > MAX_THUMB) {
            tw = Math.round(tw * (MAX_THUMB / th));
            th = MAX_THUMB;
          }
          thumbCanvas.width = tw;
          thumbCanvas.height = th;
          thumbCanvas.getContext("2d").drawImage(img, 0, 0, tw, th);
          const thumbDataUrl = thumbCanvas.toDataURL("image/jpeg", 0.8);

          resolve({
            id: LS.utils.uid
              ? LS.utils.uid()
              : Math.random().toString(36).substr(2, 9),
            file,
            name: file.name,
            path: file.webkitRelativePath || file.name,
            size: file.size,
            w: img.naturalWidth,
            h: img.naturalHeight,
            url,
            thumbUrl: thumbDataUrl,
            exif: exifData || {},
            nameDate: LS.exif.dateFromName(file.name),
            fileDate: file.lastModified
              ? LS.exif.parts(new Date(file.lastModified), true)
              : null,
            edit: null,
            selected: false,
            date: null, // data effettiva (per ordinare): la calcola lo store
          });
        };

        img.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error("Formato non supportato"));
        };
        img.src = url;
      });
    },

    async loadZipFile(file) {
      if (!window.JSZip) throw new Error("JSZip non caricato");
      const zip = await window.JSZip.loadAsync(file);
      const extracted = [];
      const entries = Object.values(zip.files).filter(
        (e) => !e.dir && e.name.match(/\.(jpe?g|png|webp|gif|bmp|avif)$/i),
      );

      for (const entry of entries) {
        const blob = await entry.async("blob");
        extracted.push(
          new File([blob], entry.name.split("/").pop(), {
            type: LS.utils.MIME[LS.utils.extOf(entry.name)] || "image/jpeg",
          }),
        );
      }
      return extracted;
    },

    async process(files, onProgress) {
      const imageFiles = [];
      for (const file of files) {
        if (
          file.name.toLowerCase().endsWith(".zip") ||
          file.type === "application/zip" ||
          file.type === "application/x-zip-compressed"
        ) {
          onProgress && onProgress("Estrazione ZIP...", 0, 1);
          try {
            const unzipped = await this.loadZipFile(file);
            imageFiles.push(...unzipped);
          } catch (e) {
            console.error("ZIP error", e);
          }
        } else {
          imageFiles.push(file);
        }
      }

      const total = imageFiles.length;
      let done = 0;

      const loaded = await processQueue(imageFiles, async (file) => {
        try {
          const imgData = await this.loadImageFile(file);
          done++;
          onProgress && onProgress("Carico immagini", done, total);
          return imgData;
        } catch (err) {
          done++;
          onProgress && onProgress("Carico immagini", done, total);
          return null;
        }
      });

      return loaded.filter(Boolean);
    },
  };
})();
