/* js/core/store.js */
(() => {
  "use strict";
  const LS = window.LS;

  const state = {
    images: [],
    selected: new Set(),
    logo: null,
    settings: {
      logoEnabled: true,
      infoEnabled: true,
      infoDate: true,
      infoPlace: true,
      infoTime: false,
      infoLookup: true,
      infoFileDate: true,
      infoPosition: "auto",
      infoSize: 2.5,
      infoOpacity: 90,
      manualPlace: "",
      format: "original",
      quality: 90,
      suffix: "-logo",
      position: 7,
      size: 15,
      opacity: 80,
      margin: 2,
      gap: 30,
      rotation: 0,
      shadow: true,
      tile: false,
    },
    busy: null,
  };

  const listeners = {};

  function emit(evt, data) {
    if (listeners[evt]) listeners[evt].forEach((fn) => fn(data));
  }

  function sortImages() {
    state.images.sort((a, b) => {
      const da = a.date ? a.date.getTime() : 0;
      const db = b.date ? b.date.getTime() : 0;
      return da - db; // Ordine cronologico (più vecchie prima)
    });
  }

  LS.store = {
    state,
    on(evt, fn) {
      if (!listeners[evt]) listeners[evt] = [];
      listeners[evt].push(fn);
      return () => {
        listeners[evt] = listeners[evt].filter((f) => f !== fn);
      };
    },
    emit,
    addImages(images) {
      const newImages = images.map((img) => ({
        ...img,
        id: img.id || Math.random().toString(36).slice(2),
        selected: false,
      }));
      state.images.push(...newImages);
      sortImages(); // Ordina automaticamente
      emit("images", state.images);
    },
    removeImage(id) {
      state.images = state.images.filter((i) => i.id !== id);
      state.selected.delete(id);
      emit("images", state.images);
    },
    clearImages() {
      state.images = [];
      state.selected.clear();
      emit("images", state.images);
    },
    toggleSelect(id, on) {
      if (on) state.selected.add(id);
      else state.selected.delete(id);
      emit("selection", Array.from(state.selected));
      emit("images", state.images);
    },
    selectAll(on) {
      if (on) state.images.forEach((i) => state.selected.add(i.id));
      else state.selected.clear();
      emit("selection", Array.from(state.selected));
      emit("images", state.images);
    },
    selected() {
      return state.images.filter((i) => state.selected.has(i.id));
    },
    setLogo(logo) {
      state.logo = logo;
      emit("logo", logo);
    },
    updateSettings(patch) {
      Object.assign(state.settings, patch);
      emit("settings", state.settings);
    },
    resetSettings() {
      // Ripristina i valori di default (puoi personalizzarli)
      state.settings = {
        logoEnabled: true,
        infoEnabled: true,
        infoDate: true,
        infoPlace: true,
        infoTime: false,
        infoLookup: true,
        infoFileDate: true,
        infoPosition: "auto",
        infoSize: 2.5,
        infoOpacity: 90,
        manualPlace: "",
        format: "original",
        quality: 90,
        suffix: "-logo",
        position: 7,
        size: 15,
        opacity: 80,
        margin: 2,
        gap: 30,
        rotation: 0,
        shadow: true,
        tile: false,
      };
      emit("settings", state.settings);
      emit("images", state.images);
    },
  };
})();