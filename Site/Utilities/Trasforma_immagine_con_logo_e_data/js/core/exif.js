/* js/core/exif.js */
(() => {
  "use strict";
  const LS = window.LS;
  LS.exif = LS.exif || {};

  // Estrae la data dal nome del file o dal percorso (es. IMG_20231015_123456.jpg o 2023-10-15/photo.jpg)
  LS.exif.dateFromName = function (name) {
    if (!name) return null;
    // Cerca pattern come YYYYMMDD, YYYY-MM-DD, YYYY_MM_DD, ecc.
    const m = name.match(/(20\d{2})[-_.]?(0[1-9]|1[0-2])[-_.]?(0[1-9]|[12]\d|3[01])/);
    if (m) {
      const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      if (!isNaN(d.getTime())) return d;
    }
    return null;
  };

  LS.exif.parse = async function (file) {
    let date = null;
    let lat = null, lon = null;
    try {
      // Tenta lettura EXIF (se la funzione esiste già nel tuo codice, mantienila)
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

    // Fallback 1: data dal nome del file o percorso
    if (!date) {
      date = LS.exif.dateFromName(file.name || file.path || "");
    }

    // Fallback 2: data di modifica del file
    if (!date && file.lastModified) {
      date = new Date(file.lastModified);
    }

    return { date, lat, lon };
  };
})();