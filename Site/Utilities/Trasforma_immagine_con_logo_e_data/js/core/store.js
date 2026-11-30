/* js/core/store.js */
(() => {
  "use strict";
  const LS = window.LS;

  class Store {
    constructor() {
      this.state = {
        images: [],
        logo: null,
        settings: {
          logoEnabled: true,
          infoEnabled: true,
          infoDate: true,
          infoPlace: true,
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
        },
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
      // Fondamentale: PUSH per aggiungere all'array esistente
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

    sortImages() {
      this.state.images.sort(
        (a, b) => (a.date?.getTime() || 0) - (b.date?.getTime() || 0),
      );
      this.emit("images", this.state.images);
    }

    // --- LOGO ---
    // Accetta l'oggetto completo { url, img, w, h, name }
    setLogo(logo) {
      if (this.state.logo && this.state.logo.url) {
        URL.revokeObjectURL(this.state.logo.url);
      }
      this.state.logo = logo;
      this.emit("logo", logo);
    }

    // --- IMPOSTAZIONI ---
    updateSettings(patch) {
      Object.assign(this.state.settings, patch);
      this.emit("settings", this.state.settings);
    }

    resetSettings() {
      this.state.settings = {
        logoEnabled: true,
        infoEnabled: true,
        infoDate: true,
        infoPlace: true,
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
      };
      this.emit("settings", this.state.settings);
    }

    setBusy(busy) {
      this.state.busy = busy;
      this.emit("busy", busy);
    }
  }

  LS.store = new Store();
})();
