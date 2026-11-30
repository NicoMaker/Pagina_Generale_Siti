/* js/core/actions.js */
(() => {
  "use strict";
  const LS = window.LS;

  LS.actions = {
    async addFiles(files) {
      if (!files || files.length === 0) return;

      const store = LS.store;
      if (store.state.busy) {
        LS.toast("C'è già un'operazione in corso, attendi.", "info");
        return;
      }

      // Imposta stato busy
      store.setBusy({ label: "Carico...", done: 0, total: files.length });

      try {
        const processed = await LS.loader.process(
          files,
          (label, done, total) => {
            store.setBusy({ label, done, total });
          },
        );

        if (processed.length === 0) {
          LS.toast("Nessuna immagine valida trovata.", "error");
          return;
        }

        // Aggiungi allo store
        processed.forEach((img) => {
          store.addImage(img);
        });

        LS.toast(`${processed.length} immagini caricate`, "success");
      } catch (err) {
        console.error(err);
        LS.toast("Errore durante il caricamento: " + err.message, "error");
      } finally {
        store.setBusy(null);
      }
    },

    async exportAll() {
      const imgs = LS.store.selected().length
        ? LS.store.selected()
        : LS.store.state.images;
      if (!imgs.length) return;

      if (imgs.length > 1) {
        await LS.exporter.generateZip(imgs);
      } else {
        await LS.exporter.downloadOne(imgs[0]);
      }
    },

    async exportImages() {
      const imgs = LS.store.selected().length
        ? LS.store.selected()
        : LS.store.state.images;
      if (!imgs.length) return;

      LS.store.setBusy({
        label: "Esportazione...",
        done: 0,
        total: imgs.length,
      });
      try {
        for (let i = 0; i < imgs.length; i++) {
          await LS.exporter.downloadOne(imgs[i], true); // true = senza chiudere/premere
          LS.store.setBusy({
            label: "Esportazione",
            done: i + 1,
            total: imgs.length,
          });
        }
      } finally {
        LS.store.setBusy(null);
      }
    },

    async exportZip() {
      const imgs = LS.store.selected().length
        ? LS.store.selected()
        : LS.store.state.images;
      if (!imgs.length) return;

      LS.store.setBusy({
        label: "Creazione ZIP...",
        done: 0,
        total: imgs.length,
      });
      try {
        await LS.exporter.generateZip(imgs);
      } finally {
        LS.store.setBusy(null);
      }
    },

    async downloadOne(id) {
      const it = LS.store.state.images.find((i) => i.id === id);
      if (!it) return;

      LS.store.setBusy({ label: "Generazione immagine...", done: 0, total: 1 });
      try {
        await LS.exporter.downloadOne(it);
      } finally {
        LS.store.setBusy(null);
      }
    },
  };
})();
