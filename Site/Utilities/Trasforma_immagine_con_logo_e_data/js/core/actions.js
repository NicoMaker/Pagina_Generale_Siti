/* js/core/actions.js */
(() => {
  "use strict";
  const LS = window.LS;

  function getExportList() {
    const selected = LS.store.selected();
    return selected.length > 0 ? selected : LS.store.state.images;
  }

  LS.actions = {
    async downloadOne(id) {
      const it = LS.store.state.images.find((i) => i.id === id);
      if (!it) return;
      // ... logica di download singolo (già esistente)
    },
    async exportAll() {
      const list = getExportList();
      if (!list.length) return;
      // Scarica come ZIP
      LS.actions.exportZip(list);
    },
    async exportImages() {
      const list = getExportList();
      for (const it of list) {
        await LS.actions.downloadOne(it.id);
      }
    },
    async exportZip(customList) {
      const list = customList || getExportList();
      if (!list.length) return;
      LS.store.emit("busy", { label: "Preparo lo ZIP", done: 0, total: list.length });
      const zip = new JSZip();
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        LS.store.emit("busy", { label: "Preparo lo ZIP", done: i, total: list.length });
        try {
          const blob = await LS.exporter.renderBlob(it); // Assumo che esista
          const name = (it.name || "image").replace(/\.[^.]+$/, "") + LS.store.state.settings.suffix + (it.name.match(/\.[^.]+$/) || [""])[0];
          zip.file(name, blob);
        } catch (e) {
          console.error("Errore ZIP per", it.name, e);
        }
      }
      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url;
      a.download = "logo-stamp.zip";
      a.click();
      URL.revokeObjectURL(url);
      LS.store.emit("busy", null);
    },
    // ... altre azioni
  };
})();