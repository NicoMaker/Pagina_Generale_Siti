/* js/components/card.js */
(() => {
  "use strict";
  const LS = window.LS;
  const esc = LS.utils.escapeHtml;

  class LSCard extends LS.Element {
    render() {
      const it = this.item;
      const dateStr = it.date
        ? it.date.toLocaleDateString("it-IT", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          })
        : "";

      this.innerHTML = `<article class="tile">
        <div class="tile__media">
          <button class="tile__open" type="button" data-open aria-label="Apri anteprima di ${esc(it.name)}">
            <canvas></canvas>
          </button>
          <label class="tile__check" title="Seleziona">
            <input type="checkbox" data-sel aria-label="Seleziona ${esc(it.name)}">
            <span></span>
          </label>
        </div>
        <div class="tile__body">
          <div class="tile__name" title="${esc(it.path)}">${esc(it.name)}</div>
          <div class="tile__meta">
            ${it.w}×${it.h} · ${LS.utils.formatBytes(it.size)} 
            ${dateStr ? `· <strong>${dateStr}</strong>` : ""}
          </div>
          <div class="tile__info" data-info></div>
        </div>
        <div class="tile__actions">
          <button class="btn btn--sm" type="button" data-dl>Scarica</button>
          <button class="btn btn--ghost btn--sm btn--icon" type="button" data-rm aria-label="Rimuovi ${esc(it.name)}">
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/>
            </svg>
          </button>
        </div>
      </article>`;

      this.canvas = this.$("canvas");
      // Dimensioni fisse per il canvas di anteprima per coerenza visiva
      this.canvas.width = 400;
      this.canvas.height = 300;

      const id = it.id;

      // Eventi UI
      this.$("[data-open]").addEventListener("click", () => {
        document.dispatchEvent(
          new CustomEvent("ls:preview", { detail: { id } }),
        );
      });

      this.$("[data-dl]").addEventListener("click", () => {
        LS.actions.downloadOne(id);
      });

      this.$("[data-rm]").addEventListener("click", () => {
        LS.store.removeImage(id);
      });

      this.$("[data-sel]").addEventListener("change", (e) => {
        LS.store.toggleSelect(id, e.target.checked);
      });

      // Ascolta i cambiamenti per ridisegnare in tempo reale (es. caricamento logo)
      this.listen("logo", this.draw);
      this.listen("settings", this.draw);

      // Primo disegno
      this.draw();
      this.syncSelected();
    }

    draw() {
      const it = this.item;
      const st = LS.store.state;
      const c = this.canvas;

      // Se l'elemento non è ancora nel DOM, evita di disegnare
      if (!c || !c.isConnected) return;

      const ctx = c.getContext("2d");
      ctx.clearRect(0, 0, c.width, c.height);

      // Usa l'immagine thumbnail leggera
      const thumbImg = new Image();
      thumbImg.onload = () => {
        // Disegna lo sfondo calcolando l'aspect ratio corretto
        const scale = Math.max(
          c.width / thumbImg.width,
          c.height / thumbImg.height,
        );
        const x = c.width / 2 - (thumbImg.width / 2) * scale;
        const y = c.height / 2 - (thumbImg.height / 2) * scale;
        ctx.drawImage(
          thumbImg,
          x,
          y,
          thumbImg.width * scale,
          thumbImg.height * scale,
        );

        // Chiamata sicura al watermark
        if (LS.watermark && LS.watermark.render) {
          try {
            LS.watermark.render(
              ctx,
              thumbImg,
              st.logo,
              st.settings,
              c.width,
              c.height,
              {
                info: {
                  lines: LS.stamp.lines(it, st.settings),
                  stats: it.stats,
                },
              },
            );
          } catch (err) {
            console.warn("Errore nel rendering del watermark:", err);
          }
        }
      };
      thumbImg.src = it.thumbUrl;

      // Aggiorna il testo informativo sotto l'immagine
      const info = this.$("[data-info]");
      if (info) {
        const text = LS.stamp.summary(it, st.settings);
        const i = LS.stamp.infoOf(it, st.settings);
        info.textContent =
          text && !i.gps && !i.manual
            ? `${text} · senza luogo`
            : text || "Nessun dato di data o luogo";
        info.classList.toggle("is-empty", !text);
      }
    }

    syncSelected() {
      const on = !!this.item.selected;
      const checkbox = this.$("[data-sel]");
      if (checkbox) checkbox.checked = on;
      this.classList.toggle("is-selected", on);
    }
  }
  customElements.define("ls-card", LSCard);
})();
