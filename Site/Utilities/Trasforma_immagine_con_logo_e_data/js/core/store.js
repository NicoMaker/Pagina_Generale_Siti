/* js/core/store.js */
(() => {
  "use strict";
  const LS = window.LS;

  const DEFAULTS = () => ({
    logoEnabled: true,
    infoEnabled: true,
    infoDate: true,
    infoPlace: true,
    infoTime: false,
    position: 8,
    tile: false,
    size: 20,
    opacity: 100,
    margin: 2,
    gap: 20,
    rotation: 0,
    shadow: true,
    format: "original",
    quality: 90,
    suffix: "-logo",
    infoLookup: true,
    manualPlace: "",
    infoFileDate: false,
    infoPosition: "auto",
    infoSize: 2.5,
    infoOpacity: 85,
    exportMode: "zip", // zip | images | both
    sortByDate: false, // scarica dalla foto meno recente alla più recente
  });

  function loadMode() {
    try {
      const m = localStorage.getItem("ls-export-mode");
      return ["zip", "images", "both"].includes(m) ? m : null;
    } catch (e) {
      return null;
    }
  }

  function loadSort() {
    try {
      return localStorage.getItem("ls-sort-date") === "1";
    } catch (e) {
      return false;
    }
  }

  // "Data / luogo" attivi => le info sulla foto sono attive
  function derive(s) {
    s.infoEnabled = !!(s.infoDate || s.infoPlace);
    return s;
  }

  class Store {
    constructor() {
      const settings = DEFAULTS();
      const mode = loadMode();
      if (mode) settings.exportMode = mode;
      settings.sortByDate = loadSort();
      this.state = {
        images: [],
        logo: null,
        settings: derive(settings),
        busy: null,
      };
      this.listeners = {};
    }

    on(event, cb) {
      if (!this.listeners[event]) this.listeners[event] = [];
      this.listeners[event].push(cb);
      return () => this.off(event, cb);
    }
    off(event, cb) {
      if (!this.listeners[event]) return;
      this.listeners[event] = this.listeners[event].filter((fn) => fn !== cb);
    }
    emit(event, data) {
      if (this.listeners[event])
        this.listeners[event].forEach((cb) => cb(data));
    }

    // --- IMMAGINI ---
    addImage(img) {
      this.state.images.push(img);
      this.emit("images", this.state.images);
    }
    removeImage(id) {
      const index = this.state.images.findIndex((i) => i.id === id);
      if (index > -1) {
        const img = this.state.images[index];
        if (img.url) URL.revokeObjectURL(img.url);
        this.state.images.splice(index, 1);
        this.emit("images", this.state.images);
      }
    }
    clearImages() {
      this.state.images.forEach((img) => {
        if (img.url) URL.revokeObjectURL(img.url);
      });
      this.state.images = [];
      this.emit("images", this.state.images);
    }
    toggleSelect(id, force) {
      const img = this.state.images.find((i) => i.id === id);
      if (img) {
        img.selected = force !== undefined ? force : !img.selected;
        this.emit("selection", this.state.images);
      }
    }
    selectAll(checked) {
      this.state.images.forEach((img) => (img.selected = checked));
      this.emit("selection", this.state.images);
    }
    selected() {
      return this.state.images.filter((i) => i.selected);
    }
    // Le foto su cui lavorano modifica e download: le selezionate, altrimenti tutte.
    targets() {
      const sel = this.selected();
      return sel.length ? sel : this.state.images;
    }
    // Copia ordinata dalla data meno recente alla più recente (data effettiva:
    // quella cambiata a mano, altrimenti EXIF / nome file). Senza data: in fondo.
    dateOrdered(list) {
      const s = this.state.settings;
      const t = (it) => {
        const d = LS.stamp.infoOf(it, s).date;
        return d ? LS.exif.toDate(d).getTime() : Infinity;
      };
      return list
        .map((it, i) => ({ it, i, t: t(it) }))
        .sort((a, b) => (a.t === b.t ? a.i - b.i : a.t < b.t ? -1 : 1))
        .map((x) => x.it);
    }
    // Foto da scaricare, già nell'ordine giusto.
    downloadList() {
      const list = this.targets().slice();
      return this.state.settings.sortByDate ? this.dateOrdered(list) : list;
    }
    sortImages() {
      this.state.images = this.dateOrdered(this.state.images);
      this.emit("images", this.state.images);
    }

    // --- MODIFICHE A MANO (per singola foto) ---
    // patch: { place?: string, date?: {y,mo,d}|null, time?: {h,mi}|null }
    // replace = true  -> sostituisce tutto (modifica di una foto)
    // replace = false -> applica solo i campi compilati (modifica di più foto)
    setEdits(ids, patch, replace) {
      const set = new Set(ids);
      this.state.images.forEach((it) => {
        if (!set.has(it.id)) return;
        const cur = replace ? {} : Object.assign({}, it.edit || {});
        const place = String(patch.place || "").trim();
        if (replace || place) cur.place = place;
        if (replace || patch.date) cur.date = patch.date || null;
        if (replace || patch.time) cur.time = patch.time || null;
        it.edit = cur.place || cur.date || cur.time ? cur : null;
      });
      this.emit("meta", null);
    }
    clearEdits(ids) {
      const set = new Set(ids);
      this.state.images.forEach((it) => {
        if (set.has(it.id)) it.edit = null;
      });
      this.emit("meta", null);
    }

    // --- LOGO ---
    setLogo(logo) {
      if (this.state.logo && this.state.logo.url)
        URL.revokeObjectURL(this.state.logo.url);
      this.state.logo = logo;
      this.emit("logo", logo);
    }

    // --- IMPOSTAZIONI ---
    updateSettings(patch) {
      Object.assign(this.state.settings, patch);
      derive(this.state.settings);
      try {
        if (patch.exportMode)
          localStorage.setItem("ls-export-mode", patch.exportMode);
        if ("sortByDate" in patch)
          localStorage.setItem("ls-sort-date", patch.sortByDate ? "1" : "0");
      } catch (e) {}
      this.emit("settings", this.state.settings);
    }
    resetSettings() {
      const { exportMode, sortByDate } = this.state.settings;
      this.state.settings = derive(
        Object.assign(DEFAULTS(), { exportMode, sortByDate }),
      );
      this.emit("settings", this.state.settings);
    }

    setBusy(busy) {
      this.state.busy = busy;
      this.emit("busy", busy);
    }
  }

  LS.store = new Store();
})();
