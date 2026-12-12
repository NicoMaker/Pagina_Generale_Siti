/* <adv-fx>: scintille e coriandoli di Natale a ogni tocco su un bottone o un link */
customElements.define(
  "adv-fx",
  class extends HTMLElement {
    connectedCallback() {
      if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
      const S = ["❄️", "⭐", "✨", "🎁", "🔔", "🎄", "❤️"];
      document.addEventListener("click", (e) => {
        if (!e.target.closest("button,a")) return;
        const x = e.clientX || innerWidth / 2,
          y = e.clientY || innerHeight / 2;
        for (let i = 0; i < 9; i++) {
          const p = document.createElement("span"),
            a = Math.random() * Math.PI * 2,
            d = 40 + Math.random() * 60;
          p.className = "fx";
          p.textContent = S[(Math.random() * S.length) | 0];
          p.style.cssText = `left:${x}px;top:${y}px;--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d - 30}px;--r:${(Math.random() - 0.5) * 360}deg;font-size:${12 + Math.random() * 12}px`;
          this.append(p);
          setTimeout(() => p.remove(), 950);
        }
      });
    }
  },
);
