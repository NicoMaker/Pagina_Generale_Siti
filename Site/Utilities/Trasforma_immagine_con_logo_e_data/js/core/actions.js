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
      LS.store.emit("busy", { label: "Preparo l'immagine", done: 0, total: 1 });

      try {
        const blob = await LS.exporter.renderBlob(
          it,
          LS.store.state.logo,
          LS.store.state.settings,
        );
        const ext = it.name.match(/\.[^.]+$/) || [".jpg"];
        const baseName = it.name.replace(/\.[^.]+$/, "");
        const suffix = LS.store.state.settings.suffix || "-logo";
        const fileName = `${baseName}${suffix}${ext[0]}`;

        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
      } catch (e) {
        LS.toast("Errore durante il download", "error");
      } finally {
        LS.store.emit("busy", null);
      }
    },

    async exportAll() {
      const list = getExportList();
      if (!list.length) return;
      await LS.actions.exportZip(list);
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

      try {
        const content = await LS.exporter.exportZip(
          list,
          LS.store.state.logo,
          LS.store.state.settings,
        );

        const url = URL.createObjectURL(content);
        const a = document.createElement("a");
        a.href = url;
        a.download = `logo-stamp-${new Date().toISOString().slice(0, 10)}.zip`;
        a.click();
        URL.revokeObjectURL(url);
      } catch (e) {
        LS.toast("Errore durante la creazione dello ZIP", "error");
      }
    },
  };
})();
