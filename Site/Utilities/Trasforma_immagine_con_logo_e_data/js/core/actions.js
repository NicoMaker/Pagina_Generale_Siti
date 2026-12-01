/* js/core/actions.js */
(() => {
  "use strict";
  const LS = window.LS;

  const GAP_BETWEEN_DOWNLOADS = 450; // i browser bloccano i download troppo ravvicinati

  LS.actions = {
    async addFiles(files) {
      if (!files || files.length === 0) return;
      const store = LS.store;
      if (store.state.busy) {
        LS.toast("C'è già un'operazione in corso, attendi.", "info");
        return;
      }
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
        processed.forEach((img) => store.addImage(img));
        LS.toast(`${processed.length} immagini caricate`, "success");
      } catch (err) {
        console.error(err);
        LS.toast("Errore durante il caricamento: " + err.message, "error");
      } finally {
        store.setBusy(null);
      }
    },

    // Scarica nel modo scelto: "zip", "images" oppure "both".
    async download(mode) {
      const store = LS.store;
      if (store.state.busy) return;
      const imgs = store.downloadList();
      if (!imgs.length) return;
      mode = mode || store.state.settings.exportMode || "zip";

      try {
        if (mode === "zip" || mode === "both") await this.exportZip(imgs);
        if (mode === "images" || mode === "both") await this.exportImages(imgs);
        LS.toast(
          mode === "zip"
            ? "ZIP scaricato"
            : mode === "images"
              ? imgs.length === 1
                ? "Immagine scaricata"
                : `${imgs.length} immagini scaricate`
              : "ZIP e immagini scaricati",
          "success",
        );
      } catch (err) {
        console.error(err);
        LS.toast(
          "Download non riuscito: " +
            (err && err.message ? err.message : "errore sconosciuto"),
          "error",
        );
      } finally {
        store.setBusy(null);
      }
    },

    // Immagini una alla volta, con una piccola pausa tra l'una e l'altra.
    async exportImages(list) {
      const imgs = list || LS.store.downloadList();
      for (let i = 0; i < imgs.length; i++) {
        LS.store.setBusy({
          label: "Scarico le immagini",
          done: i,
          total: imgs.length,
        });
        await LS.exporter.downloadOne(imgs[i], true, {
          index: i,
          total: imgs.length,
        });
        if (i < imgs.length - 1) await LS.utils.sleep(GAP_BETWEEN_DOWNLOADS);
      }
    },

    async exportZip(list) {
      const imgs = list || LS.store.downloadList();
      LS.store.setBusy({
        label: "Preparo lo ZIP",
        done: 0,
        total: imgs.length,
      });
      await LS.exporter.generateZip(imgs);
    },

    async downloadOne(id) {
      const it = LS.store.state.images.find((i) => i.id === id);
      if (!it) return;
      LS.store.setBusy({ label: "Genero l'immagine", done: 0, total: 1 });
      try {
        await LS.exporter.downloadOne(it);
      } catch (err) {
        console.error(err);
        LS.toast("Download non riuscito: " + err.message, "error");
      } finally {
        LS.store.setBusy(null);
      }
    },

    // Apre la finestra "luogo, data e ora": una foto (id) o più foto (selezionate / tutte).
    edit(ids) {
      const list =
        ids && ids.length ? ids : LS.store.targets().map((i) => i.id);
      if (!list.length) return;
      document.dispatchEvent(
        new CustomEvent("ls:edit", { detail: { ids: list } }),
      );
    },
  };
})();
