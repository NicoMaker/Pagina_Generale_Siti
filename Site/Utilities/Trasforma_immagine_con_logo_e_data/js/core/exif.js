/* js/core/exif.js */
(() => {
  "use strict";
  const LS = window.LS;
  LS.exif = LS.exif || {};

  // Estrae la data dal nome del file o dal percorso (es. IMG_20231015_123456.jpg)
  LS.exif.dateFromName = function (name) {
    if (!name) return null;
    const m = name.match(
      /(20\d{2})[-_.]?(0[1-9]|1[0-2])[-_.]?(0[1-9]|[12]\d|3[01])/,
    );
    if (m) {
      const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      if (!isNaN(d.getTime())) return d;
    }
    return null;
  };

  // Estrae la data dal testo letto tramite OCR (es. "2025-09-10", "10/09/2025")
  LS.exif.dateFromText = function (text) {
    if (!text) return null;
    const patterns = [
      /(20\d{2})[-_.\/](0[1-9]|1[0-2])[-_.\/](0[1-9]|[12]\d|3[01])/, // 2025-09-10
      /(0[1-9]|[12]\d|3[01])[-_.\/](0[1-9]|1[0-2])[-_.\/](20\d{2})/, // 10/09/2025
      /(20\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])/, // 20250910
    ];
    for (const regex of patterns) {
      const m = text.match(regex);
      if (m) {
        let year, month, day;
        if (m[0].length === 8) {
          year = Number(m[1]);
          month = Number(m[2]);
          day = Number(m[3]);
        } else if (m[0].indexOf("20") === 0) {
          year = Number(m[1]);
          month = Number(m[2]);
          day = Number(m[3]);
        } else {
          day = Number(m[1]);
          month = Number(m[2]);
          year = Number(m[3]);
        }
        const d = new Date(year, month - 1, day);
        if (!isNaN(d.getTime())) return d;
      }
    }
    return null;
  };

  // Esegue l'OCR su una porzione dell'immagine per cercare la data
  LS.exif.readDateFromImage = async function (img) {
    if (typeof Tesseract === "undefined") return null;
    try {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      const w = Math.min(img.width, 1200);
      const h = Math.round((img.height / img.width) * w);
      canvas.width = w;
      canvas.height = h;
      ctx.drawImage(img, 0, 0, w, h);

      // Tagliamo per analizzare solo il 30% inferiore (dove di solito c'è la data)
      const cropY = Math.floor(h * 0.7);
      const cropH = h - cropY;
      const croppedCanvas = document.createElement("canvas");
      croppedCanvas.width = w;
      croppedCanvas.height = cropH;
      croppedCanvas
        .getContext("2d")
        .drawImage(canvas, 0, cropY, w, cropH, 0, 0, w, cropH);

      const {
        data: { text },
      } = await Tesseract.recognize(croppedCanvas, "eng", {
        tessedit_char_whitelist: "0123456789-./ ",
      });

      return LS.exif.dateFromText(text);
    } catch (e) {
      console.warn("OCR fallito:", e);
      return null;
    }
  };

  LS.exif.parse = async function (file, img) {
    let date = null;
    let lat = null,
      lon = null;

    // 1. EXIF
    try {
      if (LS.exif.read) {
        const data = await LS.exif.read(file);
        if (data) {
          date = data.date || data.DateTimeOriginal || data.dateTimeOriginal;
          if (data.lat && data.lon) {
            lat = data.lat;
            lon = data.lon;
          }
        }
      }
    } catch (e) {}

    // 2. OCR (testo scritto dentro la foto)
    if (!date && img) {
      date = await LS.exif.readDateFromImage(img);
    }

    // 3. Nome del file
    if (!date) {
      date = LS.exif.dateFromName(file.name || file.path || "");
    }

    // 4. Data di modifica
    if (!date && file.lastModified) {
      date = new Date(file.lastModified);
    }

    return { date, lat, lon };
  };
})();
