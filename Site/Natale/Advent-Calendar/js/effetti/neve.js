/* <adv-snow>: neve che cade */
customElements.define(
  "adv-snow",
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
