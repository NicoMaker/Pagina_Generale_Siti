/* js/components/export-bar.js */
(() => {
  "use strict";
  const LS = window.LS;

  const MODES = [
    ["zip", "ZIP"],
    ["images", "Immagini"],
    ["both", "ZIP + immagini"],
  ];
  const ICON =
    '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v3h16v-3"/></svg>';

  class LSExportBar extends LS.Element {
    render() {
      this.innerHTML =
        '<div class="bar" hidden>' +
        '<div class="bar__info"><strong data-title></strong><span data-hint></span></div>' +
        '<div class="bar__actions">' +
        '<label class="bar__sort"><input type="checkbox" data-sort-date> Ordina per data (dalla meno recente)</label>' +
        '<div class="seg" role="radiogroup" aria-label="Cosa scaricare">' +
        MODES.map(
          (m) =>
            `<button type="button" class="seg__item" role="radio" data-mode="${m[0]}">${m[1]}</button>`,
        ).join("") +
        "</div>" +
        `<button class="btn btn--primary" type="button" data-go>${ICON}<span data-go-label>Scarica</span></button>` +
        "</div></div>";

      this.$("[data-go]").addEventListener("click", () =>
        LS.actions.download(),
      );
      this.$("[data-sort-date]").addEventListener("change", (e) =>
        LS.store.updateSettings({ sortByDate: e.target.checked }),
      );
      this.$(".seg").addEventListener("click", (e) => {
        const b = e.target.closest("[data-mode]");
        if (b) LS.store.updateSettings({ exportMode: b.dataset.mode });
      });
    }

    mounted() {
      ["images", "selection", "busy", "logo", "settings", "meta"].forEach(
        (evt) => this.listen(evt, this.update),
      );
      this.update();
    }

    update() {
      const st = LS.store.state;
      const n = st.images.length;
      const sel = LS.store.selected().length;
      const count = sel || n;
      const mode = st.settings.exportMode;

      this.$(".bar").hidden = n === 0;
      this.$(".bar").classList.toggle("is-busy", !!st.busy);
      this.$("[data-title]").textContent = sel
        ? `${sel} di ${n} selezionate`
        : n + (n === 1 ? " immagine" : " immagini");

      const ready =
        (!!st.logo && st.settings.logoEnabled) || st.settings.infoEnabled;
      const hint = !ready
        ? "Carica un logo o attiva data o luogo per poter scaricare"
        : mode === "zip"
          ? "Un unico file ZIP con tutte le foto"
          : mode === "images"
            ? count > 1
              ? "Ogni foto viene scaricata come file separato"
              : ""
            : "Un file ZIP e anche ogni foto separata";
      this.$("[data-hint]").textContent =
        sel && ready ? `${hint ? hint + " · " : ""}solo le selezionate` : hint;

      this.$("[data-sort-date]").checked = !!st.settings.sortByDate;
      this.$$("[data-mode]").forEach((b) =>
        b.setAttribute("aria-checked", String(b.dataset.mode === mode)),
      );

      const label =
        mode === "zip"
          ? `Scarica ZIP (${count})`
          : mode === "images"
            ? count > 1
              ? `Scarica ${count} immagini`
              : "Scarica immagine"
            : `Scarica ZIP + ${count > 1 ? count + " immagini" : "immagine"}`;
      this.$("[data-go-label]").textContent = label;
      this.$("[data-go]").disabled = !!st.busy || !ready;
    }
  }
  customElements.define("ls-export-bar", LSExportBar);
})();
