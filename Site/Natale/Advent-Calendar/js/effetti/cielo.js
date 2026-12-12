/* <adv-sky>: cielo fisso dietro a tutto — stelle che brillano, stelle cadenti e la slitta di Babbo Natale con le renne che attraversa lo schermo */
customElements.define(
  "adv-sky",
  class extends HTMLElement {
    connectedCallback() {
      const st = Array.from(
        { length: 36 },
        (_, i) =>
          `<i class="sk" style="left:${(i * 37 + 11) % 100}%;top:${(i * 53 + 7) % 62}%;animation-delay:${(i % 9) * 0.4}s;--s:${1 + (i % 3)}px"></i>`,
      ).join("");
      this.innerHTML = `${st}<i class="shoot" style="top:12%;animation-delay:3s"></i><i class="shoot" style="top:30%;animation-delay:11s"></i>
 <div class="sleigh"><div class="sl-in"><span class="rd r1">🦌</span><span class="rd r2">🦌</span><span class="rd r3 ru">🦌<b></b></span><span class="sg">🛷<em>🎅</em></span><span class="trail"><u>✨</u><u>✨</u><u>⭐</u><u>✨</u></span></div></div>`;
    }
  },
);
