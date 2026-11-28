((global) => {
  "use strict";
  const LS = (global.LS = global.LS || {});
  const U = LS.utils;

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        resolve(img);
      };
      img.onerror = () => {
        reject(new Error("Immagine non leggibile"));
      };
      img.src = url;
    });
  }

  // ---------- Drag & drop (anche cartelle) ----------
  function readEntries(reader) {
    return new Promise((res, rej) => {
      reader.readEntries(res, rej);
    });
  }
  async function walkEntry(entry, prefix, out) {
    if (entry.isFile) {
      const file = await new Promise((res, rej) => {
        entry.file(res, rej);
      });
      out.push({ file, path: prefix + file.name });
    } else if (entry.isDirectory) {
      const reader = entry.createReader();
      let batch;
      do {
        batch = await readEntries(reader);
        for (let i = 0; i < batch.length; i++)
          await walkEntry(batch[i], `${prefix + entry.name}/`, out);
      } while (batch.length);
    }
  }
  async function fromDataTransfer(dt) {
    const items = dt.items ? Array.prototype.slice.call(dt.items) : [];
    // Le entry vanno prese in modo sincrono, prima di qualsiasi await.
    const entries = items.map((i) => {
      return i.kind === "file" && i.webkitGetAsEntry
        ? i.webkitGetAsEntry()
        : null;
    });
    if (entries.length && entries.every(Boolean)) {
      const out = [];
      for (let i = 0; i < entries.length; i++)
        await walkEntry(entries[i], "", out);
      return out;
    }
    return fromFileList(dt.files);
  }
  function fromFileList(list) {
    return Array.prototype.slice.call(list).map((f) => {
      return { file: f, path: f.webkitRelativePath || f.name };
    });
  }

  // ---------- Espansione ZIP ----------
  // Da [{file,path}] a [{blob,path,name}] con le sole immagini (ZIP aperti).
  async function expand(entries) {
    const list = [];
    let skipped = 0;
    for (let i = 0; i < entries.length; i++) {
      const file = entries[i].file,
        path = entries[i].path;
      const ext = U.extOf(file.name);
      const isZip =
        ext === "zip" ||
        file.type === "application/zip" ||
        file.type === "application/x-zip-compressed";

      if (isZip) {
        const zip = await JSZip.loadAsync(file);
        const names = Object.keys(zip.files);
        for (let j = 0; j < names.length; j++) {
          const n = names[j],
            z = zip.files[n];
          if (z.dir) continue;
          const fn = U.fileOf(n);
          if (n.indexOf("__MACOSX/") === 0 || fn.charAt(0) === ".") continue;
          if (!U.isImageName(fn)) {
            skipped++;
            continue;
          }
          const raw = await z.async("blob");
          list.push({
            blob: new Blob([raw], { type: U.MIME[U.extOf(fn)] }),
            path: n,
            name: fn,
            modified: z.date,
          });
        }
      } else if (U.isImageName(file.name)) {
        list.push({ blob: file, path, name: file.name });
      } else {
        skipped++;
      }
    }
    return { list, skipped };
  }

  // ---------- Data dal nome o dal file (se la foto non ha EXIF) ----------
  // IMG_20240315_123456.jpg, PXL_20240315_..., Screenshot_2024-03-15-12-34-56, IMG-20240315-WA0001
  function dateFromName(name) {
    const m =
      /(?:^|[^0-9])((?:19|20)\d{2})[-_.]?(0[1-9]|1[0-2])[-_.]?(0[1-9]|[12]\d|3[01])(?:[-_ T.]?([01]\d|2[0-3])[-_.:]?([0-5]\d)[-_.:]?([0-5]\d)\d{0,3})?(?:[^0-9]|$)/.exec(
        String(name),
      );
    if (!m || +m[1] > new Date().getFullYear() + 1) return null;
    return {
      y: +m[1],
      mo: +m[2],
      d: +m[3],
      h: m[4] === undefined ? null : +m[4],
      mi: m[5] === undefined ? 0 : +m[5],
      s: m[6] === undefined ? 0 : +m[6],
    };
  }
  function dateFromTime(ms) {
    if (!ms || !isFinite(ms)) return null;
    const d = new Date(ms);
    return {
      y: d.getFullYear(),
      mo: d.getMonth() + 1,
      d: d.getDate(),
      h: d.getHours(),
      mi: d.getMinutes(),
      s: d.getSeconds(),
    };
  }

  // ---------- Creazione degli elementi ----------
  async function loadItems(list, onProgress) {
    const items = [];
    let failed = 0,
      failedHeic = 0;
    for (let i = 0; i < list.length; i++) {
      const blob = list[i].blob;
      const url = URL.createObjectURL(blob);
      try {
        const img = await loadImage(url);
        const w = img.naturalWidth,
          h = img.naturalHeight;
        const thumb = LS.watermark.makeThumb(img, w, h);
        const stats = LS.watermark.analyze(thumb);
        let exif = null;
        try {
          exif = await LS.exif.read(blob);
        } catch (e) {
          exif = null;
        }
        const modified =
          blob.lastModified || (list[i].modified && +list[i].modified) || 0;
        items.push({
          id: U.uid(),
          name: list[i].name,
          path: list[i].path,
          type: blob.type,
          blob,
          url,
          w,
          h,
          size: blob.size,
          thumb,
          stats,
          exif,
          nameDate: dateFromName(list[i].name),
          fileDate: dateFromTime(modified),
          selected: false,
          place: null,
          placeDone: false,
        });
      } catch (e) {
        failed++;
        if (/^(heic|heif)$/.test(U.extOf(list[i].name))) failedHeic++;
        URL.revokeObjectURL(url);
      }
      if (onProgress) onProgress(i + 1, list.length);
      if (i % 3 === 2) await U.sleep(0);
    }
    return { items, failed, failedHeic };
  }

  LS.loader = {
    loadImage,
    fromDataTransfer,
    fromFileList,
    expand,
    loadItems,
  };
})(window);
