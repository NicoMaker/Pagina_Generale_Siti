((global) => {
  "use strict";
  const LS = (global.LS = global.LS || {});

  const MESI = [
    "gen",
    "feb",
    "mar",
    "apr",
    "mag",
    "giu",
    "lug",
    "ago",
    "set",
    "ott",
    "nov",
    "dic",
  ];
  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function fmtDate(d, withTime) {
    let s = `${d.d} ${MESI[d.mo - 1]} ${d.y}`;
    if (withTime && d.h !== null && d.h !== undefined)
      s += ` · ${pad(d.h)}:${pad(d.mi)}`;
    return s;
  }
  function fmtCoords(g) {
    return `${Math.abs(g.lat).toFixed(4)}° ${g.lat >= 0 ? "N" : "S"}, ${Math.abs(g.lon).toFixed(4)}° ${g.lon >= 0 ? "E" : "W"}`;
  }
  function wantsLookup(s) {
    return !!(s.infoEnabled && s.infoPlace && s.infoLookup);
  }
  function manualOf(s) {
    return String((s && s.manualPlace) || "").trim();
  }

  // Data e luogo di una foto, con le alternative quando i dati della foto mancano:
  // data -> EXIF, poi nome del file (IMG_20240315_...), poi data del file (se attivo);
  // luogo -> GPS della foto, poi luogo scritto a mano.
  function infoOf(item, s) {
    const e = item.exif || {};
    let date = e.date || item.nameDate || null;
    if (!date && s && s.infoFileDate) date = item.fileDate || null;
    return { date, gps: e.gps || null, manual: manualOf(s) };
  }

  // Righe di testo da scrivere sulla foto (max 2): data/ora e luogo.
  function lines(item, s) {
    if (!s.infoEnabled) return [];
    const i = infoOf(item, s),
      out = [];
    if (s.infoDate && i.date) out.push(fmtDate(i.date, s.infoTime));
    if (s.infoPlace) {
      if (i.gps) {
        if (s.infoLookup) {
          // Con la ricerca attiva si aspetta il nome; se non lo trova, coordinate.
          if (item.placeDone) out.push(item.place || fmtCoords(i.gps));
        } else {
          out.push(fmtCoords(i.gps));
        }
      } else if (i.manual) {
        out.push(i.manual);
      }
    }
    return out;
  }

  // Descrizione breve per la scheda dell'immagine.
  function summary(item, s) {
    const i = infoOf(item, s);
    const parts = [];
    if (i.date) parts.push(fmtDate(i.date, true));
    if (i.gps) parts.push(item.place || fmtCoords(i.gps));
    else if (i.manual) parts.push(i.manual);
    return parts.length ? parts.join(" · ") : null;
  }

  // Consiglio per chi non vede il luogo, adatto al telefono in uso.
  function platform() {
    const ua = navigator.userAgent || "";
    if (
      /iPhone|iPad|iPod/.test(ua) ||
      (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
    )
      return "ios";
    if (/Android/i.test(ua)) return "android";
    return "desktop";
  }
  function missingHint() {
    const p = platform();
    if (p === "ios")
      return "iPhone: nella finestra delle foto tocca «Opzioni» in basso e attiva «Posizione», poi scegli le foto. Oppure scrivi il luogo a mano nelle impostazioni.";
    if (p === "android")
      return "Android: la galleria toglie il luogo dalle foto. Usa «Scegli da File» e cerca le foto in DCIM/Camera, oppure scrivi il luogo a mano nelle impostazioni.";
    return "Queste foto non contengono il luogo (GPS). Puoi scriverlo a mano nelle impostazioni.";
  }

  LS.stamp = {
    lines,
    summary,
    infoOf,
    manualOf,
    platform,
    missingHint,
    fmtDate,
    fmtCoords,
    wantsLookup,
  };
})(window);
