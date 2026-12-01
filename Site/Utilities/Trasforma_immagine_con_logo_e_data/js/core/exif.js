/* js/core/exif.js — lettura di data e GPS dagli EXIF (JPEG) + date alternative */
(() => {
  "use strict";
  const LS = window.LS;
  LS.exif = LS.exif || {};

  // ---- Date: formato interno { y, mo, d, h, mi } (h/mi null se non c'è l'ora) ----
  LS.exif.parts = function (date, withTime) {
    if (!date || isNaN(date.getTime())) return null;
    return {
      y: date.getFullYear(),
      mo: date.getMonth() + 1,
      d: date.getDate(),
      h: withTime ? date.getHours() : null,
      mi: withTime ? date.getMinutes() : null,
    };
  };
  LS.exif.toDate = function (p) {
    if (!p) return null;
    return new Date(p.y, p.mo - 1, p.d, p.h || 0, p.mi || 0);
  };

  // Data dal nome del file (IMG_20231015_123456.jpg, 2023-10-15 ...)
  LS.exif.dateFromName = function (name) {
    if (!name) return null;
    const m = String(name).match(
      /(20\d{2}|19\d{2})[-_.]?(0[1-9]|1[0-2])[-_.]?(0[1-9]|[12]\d|3[01])(?:[-_. T]?([01]\d|2[0-3])([0-5]\d)([0-5]\d)?)?/,
    );
    if (!m) return null;
    const p = {
      y: Number(m[1]),
      mo: Number(m[2]),
      d: Number(m[3]),
      h: m[4] !== undefined ? Number(m[4]) : null,
      mi: m[5] !== undefined ? Number(m[5]) : null,
    };
    return p;
  };

  // ---- Lettura EXIF da JPEG ----
  const TYPE_SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };

  function parseTiff(dv, base) {
    const little = dv.getUint16(base) === 0x4949;
    const u16 = (o) => dv.getUint16(base + o, little);
    const u32 = (o) => dv.getUint32(base + o, little);
    if (u16(2) !== 42) return null;

    function readIfd(off) {
      const tags = {};
      if (off <= 0 || base + off + 2 > dv.byteLength) return tags;
      const n = u16(off);
      for (let i = 0; i < n; i++) {
        const e = off + 2 + i * 12;
        if (base + e + 12 > dv.byteLength) break;
        const type = u16(e + 2),
          count = u32(e + 4);
        const size = (TYPE_SIZE[type] || 1) * count;
        tags[u16(e)] = { type, count, off: size <= 4 ? e + 8 : u32(e + 8) };
      }
      return tags;
    }
    const ascii = (t) => {
      if (!t) return "";
      let s = "";
      for (let i = 0; i < t.count; i++) {
        const c = dv.getUint8(base + t.off + i);
        if (!c) break;
        s += String.fromCharCode(c);
      }
      return s;
    };
    const rationals = (t, n) => {
      const out = [];
      if (!t) return out;
      for (let i = 0; i < n; i++) {
        const den = u32(t.off + i * 8 + 4);
        out.push(den ? u32(t.off + i * 8) / den : 0);
      }
      return out;
    };
    const parseDate = (str) => {
      const m = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2})/.exec(str || "");
      if (!m || Number(m[1]) < 1990 || !Number(m[2]) || !Number(m[3]))
        return null;
      return {
        y: Number(m[1]),
        mo: Number(m[2]),
        d: Number(m[3]),
        h: Number(m[4]),
        mi: Number(m[5]),
      };
    };

    const ifd0 = readIfd(u32(4));
    const exifIfd = ifd0[0x8769] ? readIfd(u32(ifd0[0x8769].off)) : {};
    const date =
      parseDate(ascii(exifIfd[0x9003])) ||
      parseDate(ascii(exifIfd[0x9004])) ||
      parseDate(ascii(ifd0[0x0132]));

    let gps = null;
    if (ifd0[0x8825]) {
      const g = readIfd(u32(ifd0[0x8825].off));
      const lat = rationals(g[2], 3),
        lon = rationals(g[4], 3);
      if (lat.length === 3 && lon.length === 3) {
        let la = lat[0] + lat[1] / 60 + lat[2] / 3600;
        let lo = lon[0] + lon[1] / 60 + lon[2] / 3600;
        if (/^S/i.test(ascii(g[1]))) la = -la;
        if (/^W/i.test(ascii(g[3]))) lo = -lo;
        if (
          isFinite(la) &&
          isFinite(lo) &&
          (la !== 0 || lo !== 0) &&
          Math.abs(la) <= 90 &&
          Math.abs(lo) <= 180
        )
          gps = { lat: la, lon: lo };
      }
    }
    return { date, gps };
  }

  function parseJpeg(dv) {
    if (dv.byteLength < 4 || dv.getUint16(0) !== 0xffd8) return null;
    let off = 2;
    while (off + 4 < dv.byteLength) {
      if (dv.getUint8(off) !== 0xff) {
        off++;
        continue;
      }
      const marker = dv.getUint8(off + 1);
      if (marker === 0xff) {
        off++;
        continue;
      }
      if (
        marker === 0xd8 ||
        marker === 0x01 ||
        (marker >= 0xd0 && marker <= 0xd7)
      ) {
        off += 2;
        continue;
      }
      if (marker === 0xda || marker === 0xd9) break;
      const len = dv.getUint16(off + 2);
      if (
        marker === 0xe1 &&
        dv.getUint32(off + 4) === 0x45786966 &&
        dv.getUint16(off + 8) === 0
      )
        return parseTiff(dv, off + 10);
      off += 2 + len;
    }
    return null;
  }

  // Ritorna { date, gps } oppure null se la foto non ha EXIF leggibili.
  LS.exif.read = async function (file) {
    try {
      const name = file.name || "";
      if (!/\.jpe?g$/i.test(name) && !/jpeg/i.test(file.type || ""))
        return null;
      const buf = await file.slice(0, 512 * 1024).arrayBuffer();
      return parseJpeg(new DataView(buf));
    } catch (e) {
      console.warn("EXIF non leggibile:", e);
      return null;
    }
  };
})();
