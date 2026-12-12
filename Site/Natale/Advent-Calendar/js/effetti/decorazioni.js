/* <adv-decor t="0">: addobbi dentro un piano dell'albero — festoni, luci che lampeggiano, fiocchi, campanelle */
const DECOR = {
  0: {
    f: [0.62, 0.9],
    edge: (f) => [50 - f * 50, 50 + f * 50],
    bows: [
      [22, 88],
      [78, 88],
    ],
  },
  1: {
    f: [0.5, 0.85],
    edge: (f) => [50 - f * 50, 50 + f * 50],
    bows: [
      [18, 90],
      [82, 90],
    ],
  },
  2: {
    f: [0.38, 0.82],
    edge: (f) => [16 * (1 - f), 100 - 16 * (1 - f)],
    bows: [
      [6, 92],
      [94, 92],
    ],
  },
};
const LIGHTS = ["#ffd166", "#ff6b6b", "#6bd6ff", "#b9ff8a", "#ff9ee8"];
customElements.define(
  "adv-decor",
  class extends HTMLElement {
    connectedCallback() {
      const c = DECOR[+this.getAttribute("t")];
      let svg = "",
        dots = "",
        k = 0;
      for (const f of c.f) {
        const [a, b] = c.edge(f),
          x0 = a + 5,
          x1 = b - 5,
          y0 = f * 100,
          sag = 9,
          N = 9,
          pts = [];
        for (let i = 0; i <= N; i++) {
          const t = i / N,
            x = x0 + (x1 - x0) * t,
            y = y0 + 4 * sag * t * (1 - t);
          pts.push(x.toFixed(1) + "," + y.toFixed(1));
          if (i % 2 == 0 || i == N)
            dots += `<i class="lt" style="left:${x}%;top:${y}%;--c:${LIGHTS[k % 5]};animation-delay:${(k++ % 7) * 0.28}s"></i>`;
        }
        svg += `<polyline points="${pts.join(" ")}"/>`;
      }
      const bows = c.bows
        .map(
          ([x, y], i) =>
            `<span class="bow" style="left:${x}%;top:${y}%;animation-delay:${i * 0.6}s">🎀</span>`,
        )
        .join("");
      const bells =
        this.getAttribute("t") == "1"
          ? '<span class="bow bell" style="left:50%;top:97%">🔔</span>'
          : "";
      this.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${svg}</svg>${dots}${bows}${bells}`;
    }
  },
);
