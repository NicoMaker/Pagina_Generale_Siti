((global) => {
  "use strict";
  const LS = (global.LS = global.LS || {});

  // Base per tutti i componenti (Custom Elements nel DOM normale, senza build).
  //  render()  -> una sola volta, costruisce il markup e i listener DOM
  //  mounted() -> a ogni inserimento nel DOM, qui ci si iscrive allo store
  class LSElement extends HTMLElement {
    connectedCallback() {
      // render() può già chiamare listen() mentre l'elemento viene inizializzato.
      // L'array deve quindi esistere prima del primo render.
      if (!this._init) {
        this._offs = [];
        this._init = true;
        this.render();
      } else {
        this._offs = [];
      }
      if (this.mounted) this.mounted();
    }
    disconnectedCallback() {
      (this._offs || []).forEach((off) => {
        off();
      });
      this._offs = [];
    }
    listen(evt, fn) {
      if (!this._offs) this._offs = [];
      this._offs.push(LS.store.on(evt, fn.bind(this)));
    }
    on(target, evt, fn, opts) {
      target.addEventListener(evt, fn, opts);
      if (!this._offs) this._offs = [];
      this._offs.push(() => {
        target.removeEventListener(evt, fn, opts);
      });
    }
    $(sel) {
      return this.querySelector(sel);
    }
    $$(sel) {
      return Array.prototype.slice.call(this.querySelectorAll(sel));
    }
  }

  LS.Element = LSElement;
})(window);
