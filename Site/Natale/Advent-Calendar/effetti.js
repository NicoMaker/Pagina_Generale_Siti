/* Effetti grafici: addobbi, luci, neve, slitta, scintille (dal progetto Advent of Code) */
/* <aoc-decor t="0">: addobbi dentro un piano dell'albero — festoni, luci che lampeggiano, fiocchi, campanelle */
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
  "aoc-decor",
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
/* <aoc-lights>: filo di lucine lampeggianti in cima alla pagina */
customElements.define(
  "aoc-lights",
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
/* <aoc-sky>: cielo fisso dietro a tutto — stelle che brillano, stelle cadenti e la slitta di Babbo Natale con le renne che attraversa lo schermo */
customElements.define(
  "aoc-sky",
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
/* <aoc-snow>: neve che cade */
customElements.define(
  "aoc-snow",
  class extends HTMLElement {
    connectedCallback() {
      const cv = document.createElement("canvas"),
        cx = cv.getContext && cv.getContext("2d");
      cv.className = "snow";
      this.append(cv);
      if (!cx) return;
      let W, H;
      const rs = () => {
        W = cv.width = innerWidth;
        H = cv.height = innerHeight;
      };
      rs();
      addEventListener("resize", rs);
      const F = Array.from({ length: 90 }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 2.5 + 0.8,
        s: Math.random() + 0.4,
      }));
      (function t() {
        cx.clearRect(0, 0, W, H);
        cx.fillStyle = "#fffc";
        for (const f of F) {
          f.y += f.s;
          f.x += Math.sin(f.y / 40) * 0.4;
          if (f.y > H) {
            f.y = -5;
            f.x = Math.random() * W;
          }
          cx.beginPath();
          cx.arc(f.x, f.y, f.r, 0, 7);
          cx.fill();
        }
        requestAnimationFrame(t);
      })();
    }
  },
);
/* <aoc-fx>: scintille e coriandoli di Natale a ogni tocco su un bottone o un link */
customElements.define(
  "aoc-fx",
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
/* <aoc-bg>: Babbo Natale sullo sfondo di tutte le pagine */
customElements.define(
  "aoc-bg",
  class extends HTMLElement {
    connectedCallback() {
      this.innerHTML = '<div class="bgsanta" aria-hidden="true">🎅</div>';
    }
  },
);
/* albero di Natale a 3 piani, max 5 palline per riga (piani: 1,2,3 · 2,3,4 · 5,5) */
const TREE_TIERS = [
  [1, 2, 3],
  [2, 3, 4],
  [5, 5],
];
/* sagoma da vero abete: rami a zig-zag sui lati e bordo inferiore a "frange" */
function branchy(t) {
  const e = DECOR[t].edge,
    L = [],
    R = [],
    N = 8;
  for (let i = 0; i <= N; i++) {
    const f = i / N,
      [a, b] = e(f),
      o = i % 2 ? 0 : 3.5;
    L.push([Math.max(0, a - o), f * 100]);
    R.push([Math.min(100, b + o), f * 100]);
  }
  const top =
    t == 2
      ? [
          [e(0)[0], 0],
          [e(0)[1], 0],
        ]
      : [[50, 0]];
  const bot = [];
  for (let i = 10; i >= 0; i--)
    bot.push([R[N][0] + (L[N][0] - R[N][0]) * (1 - i / 10), i % 2 ? 91 : 100]);
  const pts = [
    ...top.slice(0, 1),
    ...(top.length > 1 ? [top[1]] : []),
    ...R.slice(1),
    ...bot,
    ...L.slice(0, -1).reverse().slice(0, -1),
  ];
  return (
    "polygon(" +
    pts.map((p) => p[0].toFixed(1) + "% " + p[1].toFixed(1) + "%").join(",") +
    ")"
  );
}
