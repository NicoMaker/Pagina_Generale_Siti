/* js/components/edit-modal.js — luogo, data e ora a mano, per una foto o per più foto */
(() => {
  "use strict";
  const LS = window.LS;

  const pad = (n) => String(n).padStart(2, "0");
  const dateToInput = (d) => (d ? `${d.y}-${pad(d.mo)}-${pad(d.d)}` : "");
  const timeToInput = (d) =>
    d && d.h !== null && d.h !== undefined ? `${pad(d.h)}:${pad(d.mi)}` : "";

  class LSEditModal extends LS.Element {
    render() {
      this.innerHTML =
        '<dialog class="modal edit" aria-label="Luogo, data e ora">' +
        '<div class="modal__head">' +
        '<div class="modal__title"><strong data-title></strong><span data-sub></span></div>' +
        '<button class="btn btn--ghost btn--sm btn--icon" type="button" data-close aria-label="Chiudi">' +
        '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></svg>' +
        "</button></div>" +
        '<div class="edit__body">' +
        '<div class="edit__preview checker"><canvas data-canvas></canvas></div>' +
        '<div class="edit__form">' +
        '<div class="field"><label for="e-place">Luogo</label>' +
        '<div class="inline"><input id="e-place" class="input" type="text" maxlength="80" autocomplete="off" data-place placeholder="Es. Roma, Lazio">' +
        '<button class="btn btn--sm" type="button" data-locate>Usa la mia posizione</button></div></div>' +
        '<div class="edit__two">' +
        '<div class="field"><label for="e-date">Data</label><input id="e-date" class="input" type="date" data-date></div>' +
        '<div class="field"><label for="e-time">Ora (facoltativa)</label><input id="e-time" class="input" type="time" data-time></div>' +
        "</div>" +
        "<small data-orig></small>" +
        '<small class="edit__note" data-note></small>' +
        '<div class="edit__actions">' +
        '<button class="btn btn--ghost" type="button" data-reset>Ripristina originali</button>' +
        '<span class="edit__spacer"></span>' +
        '<button class="btn" type="button" data-cancel>Annulla</button>' +
        '<button class="btn btn--primary" type="button" data-apply>Applica</button>' +
        "</div></div></div></dialog>";

      this.ids = [];
      this.token = 0;
      const dlg = this.$("dialog");
      const close = () => dlg.close();
      this.$("[data-close]").addEventListener("click", close);
      this.$("[data-cancel]").addEventListener("click", close);
      dlg.addEventListener("click", (e) => {
        if (e.target === dlg) close();
      });
      dlg.addEventListener("close", () => {
        this.token++;
      });
      this.$("[data-apply]").addEventListener("click", () => this.apply());
      this.$("[data-reset]").addEventListener("click", () => {
        LS.store.clearEdits(this.ids);
        LS.toast("Valori originali ripristinati", "success");
        close();
      });
      this.$("[data-locate]").addEventListener("click", (e) => {
        const b = e.currentTarget,
          old = b.textContent;
        b.disabled = true;
        b.textContent = "Cerco…";
        LS.geo
          .locate()
          .then((label) => {
            this.$("[data-place]").value = label;
            this.changed();
          })
          .catch((err) => LS.toast(err.message, "error"))
          .then(() => {
            b.disabled = false;
            b.textContent = old;
          });
      });
      dlg.addEventListener("input", () => this.changed());
      dlg.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && e.target.matches("input")) {
          e.preventDefault();
          this.apply();
        }
      });
    }

    mounted() {
      this.on(document, "ls:edit", (e) => this.open(e.detail.ids));
    }

    items() {
      const set = new Set(this.ids);
      return LS.store.state.images.filter((i) => set.has(i.id));
    }

    open(ids) {
      this.ids = ids.slice();
      const list = this.items();
      if (!list.length) return;
      const s = LS.store.state.settings;
      const bulk = list.length > 1;
      this.bulk = bulk;
      const first = list[0];

      this.$("[data-title]").textContent = bulk
        ? `Modifica ${list.length} foto`
        : "Luogo, data e ora";
      this.$("[data-sub]").textContent = bulk
        ? "Compila solo ciò che vuoi cambiare: i campi vuoti restano come sono su ogni foto."
        : first.name;

      const ed = bulk ? {} : first.edit || {};
      this.$("[data-place]").value = ed.place || "";
      this.$("[data-date]").value = dateToInput(ed.date);
      this.$("[data-time]").value = ed.time
        ? `${pad(ed.time.h)}:${pad(ed.time.mi)}`
        : "";

      const o = LS.stamp.original(first, s);
      const bits = [];
      if (o.date) bits.push(LS.stamp.fmtDate(o.date, true));
      if (o.place) bits.push(o.place);
      this.$("[data-orig]").textContent = bulk
        ? `Anteprima sulla prima foto. ${list.some(LS.stamp.hasEdit) ? "Alcune foto hanno già modifiche a mano." : ""}`
        : bits.length
          ? `Originale: ${bits.join(" · ")}`
          : "Questa foto non ha data o luogo: scrivili qui.";

      const dlg = this.$("dialog");
      if (!dlg.open) dlg.showModal();
      this.changed(true);
    }

    draft() {
      const place = this.$("[data-place]").value.trim();
      const dv = /^(\d{4})-(\d{2})-(\d{2})$/.exec(this.$("[data-date]").value);
      const tv = /^(\d{2}):(\d{2})$/.exec(this.$("[data-time]").value);
      return {
        place,
        date: dv ? { y: +dv[1], mo: +dv[2], d: +dv[3] } : null,
        time: tv ? { h: +tv[1], mi: +tv[2] } : null,
      };
    }

    changed(now) {
      clearTimeout(this._t);
      this._t = setTimeout(() => this.preview(), now ? 0 : 120);
    }

    async preview() {
      const first = this.items()[0];
      if (!first) return;
      const st = LS.store.state,
        d = this.draft(),
        token = ++this.token;

      // Anteprima: mostra quello che stai scrivendo anche se data o luogo erano spenti.
      const cur = this.bulk ? Object.assign({}, first.edit || {}) : {};
      if (this.bulk) {
        if (d.place) cur.place = d.place;
        if (d.date) cur.date = d.date;
        if (d.time) cur.time = d.time;
      } else Object.assign(cur, d);
      const tmp = Object.assign({}, first, { edit: cur });
      const s = Object.assign({}, st.settings, {
        infoDate: st.settings.infoDate || !!(cur.date || cur.time),
        infoPlace: st.settings.infoPlace || !!cur.place,
      });
      s.infoEnabled = s.infoDate || s.infoPlace;

      const orig = LS.stamp.original(first, st.settings);
      const noDate = !orig.date && !cur.date;
      this.$("[data-note]").textContent =
        cur.time && noDate ? "Per mostrare l’ora serve anche una data." : "";

      try {
        const c = await LS.exporter.renderCanvas(tmp, st.logo, s, 900, {});
        if (token !== this.token) return;
        c.setAttribute("data-canvas", "");
        this.$("[data-canvas]").replaceWith(c);
      } catch (e) {
        console.warn(e);
      }
    }

    apply() {
      const d = this.draft(),
        st = LS.store.state.settings;
      LS.store.setEdits(this.ids, d, !this.bulk);
      const patch = {};
      if (d.place && !st.infoPlace) patch.infoPlace = true;
      if ((d.date || d.time) && !st.infoDate) patch.infoDate = true;
      if (Object.keys(patch).length) LS.store.updateSettings(patch);
      const n = this.ids.length;
      LS.toast(
        n > 1 ? `Modifiche applicate a ${n} foto` : "Modifiche applicate",
        "success",
      );
      this.$("dialog").close();
    }
  }
  customElements.define("ls-edit-modal", LSEditModal);
})();
