/* js/core/stamp.js — che cosa scrivere sulla foto (data, ora, luogo) */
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
  const pad = (n) => String(n).padStart(2, "0");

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
  function hasEdit(item) {
    return !!(item && item.edit);
  }

  // Data e luogo di una foto.
  // Priorità data:  modifica a mano > EXIF > nome del file > data del file (se attivo)
  // Priorità luogo: modifica a mano > GPS della foto > luogo scritto nelle impostazioni
  // `ignoreEdit` serve a mostrare i valori "originali" nella finestra di modifica.
  function infoOf(item, s, ignoreEdit) {
    const e = item.exif || {};
    const ed = (!ignoreEdit && item.edit) || {};
    let date = e.date || item.nameDate || null;
    if (!date && s && s.infoFileDate) date = item.fileDate || null;
    if (ed.date) {
      date = {
        y: ed.date.y,
        mo: ed.date.mo,
        d: ed.date.d,
        h: date ? date.h : null,
        mi: date ? date.mi : null,
      };
    }
    let timeEdited = false;
    if (ed.time && date) {
      date = Object.assign({}, date, { h: ed.time.h, mi: ed.time.mi });
      timeEdited = true;
    }
    return {
      date,
      timeEdited,
      gps: e.gps || null,
      manual: manualOf(s),
      place: ed.place || "",
    };
  }

  // Righe di testo da scrivere sulla foto (max 2): data/ora e luogo.
  function lines(item, s) {
    if (!s.infoEnabled) return [];
    const i = infoOf(item, s),
      out = [];
    if (s.infoDate && i.date)
      out.push(fmtDate(i.date, s.infoTime || i.timeEdited));
    if (s.infoPlace) {
      if (i.place) out.push(i.place);
      else if (i.gps) {
        if (s.infoLookup) {
          if (item.placeDone) out.push(item.place || fmtCoords(i.gps));
        } else out.push(fmtCoords(i.gps));
      } else if (i.manual) out.push(i.manual);
    }
    return out;
  }

  // Descrizione breve per la scheda dell'immagine.
  function summary(item, s) {
    const i = infoOf(item, s);
    const parts = [];
    if (i.date) parts.push(fmtDate(i.date, true));
    if (i.place) parts.push(i.place);
    else if (i.gps) parts.push(item.place || fmtCoords(i.gps));
    else if (i.manual) parts.push(i.manual);
    return parts.length ? parts.join(" · ") : null;
  }

  // Valori originali (senza modifiche) per la finestra di modifica.
  function original(item, s) {
    const i = infoOf(item, s, true);
    const place = i.gps ? item.place || fmtCoords(i.gps) : i.manual || "";
    return { date: i.date, place };
  }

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
      return "iPhone: nella finestra delle foto tocca «Opzioni» in basso e attiva «Posizione». Oppure scrivi il luogo a mano.";
    if (p === "android")
      return "Android: la galleria toglie il luogo dalle foto. Usa «Scegli da File» e cerca in DCIM/Camera, oppure scrivi il luogo a mano.";
    return "Queste foto non contengono il luogo (GPS). Puoi scriverlo a mano.";
  }

  LS.stamp = {
    lines,
    summary,
    infoOf,
    original,
    hasEdit,
    manualOf,
    platform,
    missingHint,
    fmtDate,
    fmtCoords,
    wantsLookup,
  };
})(window);
