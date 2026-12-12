/* <adv-lights>: filo di lucine lampeggianti in cima alla pagina */
customElements.define(
  "adv-lights",
  class extends HTMLElement {
    connectedCallback() {
      this.innerHTML = Array.from(
        { length: 28 },
        (_, i) =>
          `<i style="--c:${LIGHTS[i % 5]};animation-delay:${(i % 7) * 0.25}s;margin-top:${Math.abs(Math.sin(i * 0.55)) * 7}px"></i>`,
      ).join("");
    }
  },
);
