/* js/core/watermark.js — disegna logo (posizione, mosaico, ombra) e testo data/luogo */
(() => {
  "use strict";
  const LS = window.LS;

  // Angolo scelto per il testo quando è su "Automatica": il primo che non copre il logo.
  function autoCorner(s, hasLogo) {
    const order = ["bl", "br", "tl", "tr"];
    if (!hasLogo || s.tile) return "bl";
    const cell = { tl: 0, tr: 2, bl: 6, br: 8 };
    const free = order.find((c) => cell[c] !== s.position);
    return free || "bl";
  }

  function drawLogo(ctx, logo, s, W, H) {
    const img = logo.img;
    const w = (s.size / 100) * W;
    const h = w * (logo.h / logo.w);
    if (!(w > 0 && h > 0)) return;

    ctx.save();
    ctx.globalAlpha = s.opacity / 100;
    if (s.shadow) {
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = Math.max(2, W * 0.008);
      ctx.shadowOffsetY = Math.max(1, W * 0.002);
    }

    if (s.tile) {
      // Mosaico in diagonale su tutta l'immagine
      const stepX = w * (1 + s.gap / 100),
        stepY = h * (1 + s.gap / 100);
      const diag = Math.hypot(W, H);
      ctx.translate(W / 2, H / 2);
      ctx.rotate(((-30 + (s.rotation || 0)) * Math.PI) / 180);
      let row = 0;
      for (let y = -diag / 2; y < diag / 2; y += stepY, row++) {
        const shift = row % 2 ? stepX / 2 : 0;
        for (let x = -diag / 2 - shift; x < diag / 2; x += stepX)
          ctx.drawImage(img, x, y, w, h);
      }
    } else {
      const m = (s.margin / 100) * W;
      const col = s.position % 3,
        row = Math.floor(s.position / 3);
      const x = col === 0 ? m : col === 1 ? (W - w) / 2 : W - w - m;
      const y = row === 0 ? m : row === 1 ? (H - h) / 2 : H - h - m;
      if (s.rotation) {
        ctx.translate(x + w / 2, y + h / 2);
        ctx.rotate((s.rotation * Math.PI) / 180);
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
      } else ctx.drawImage(img, x, y, w, h);
    }
    ctx.restore();
  }

  function drawInfo(ctx, lines, s, W, H, hasLogo) {
    const fs = Math.max(8, (s.infoSize / 100) * W);
    const lh = fs * 1.28;
    const m = Math.max(0.02 * W, (s.margin / 100) * W);
    const corner =
      s.infoPosition === "auto" || !s.infoPosition
        ? autoCorner(s, hasLogo)
        : s.infoPosition;
    const v = corner[0], // t | b
      hz = corner[1]; // l | c | r

    ctx.save();
    ctx.globalAlpha = s.infoOpacity / 100;
    ctx.font = `600 ${fs}px "Inter var", Inter, "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif`;
    ctx.textBaseline = "top";
    ctx.textAlign = hz === "l" ? "left" : hz === "c" ? "center" : "right";
    ctx.lineJoin = "round";
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(0,0,0,0.55)";
    ctx.lineWidth = Math.max(1.5, fs * 0.14);
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = fs * 0.35;

    const x = hz === "l" ? m : hz === "c" ? W / 2 : W - m;
    let y = v === "t" ? m : H - m - lines.length * lh + (lh - fs);
    lines.forEach((line) => {
      ctx.strokeText(line, x, y);
      ctx.fillText(line, x, y);
      y += lh;
    });
    ctx.restore();
  }

  LS.watermark = {
    render(ctx, img, logo, s, W, H, opts = {}) {
      if (!ctx || !W || !H) return;
      const hasLogo = !!(s.logoEnabled && logo && logo.img && !opts.noLogo);
      if (hasLogo) {
        try {
          drawLogo(ctx, logo, s, W, H);
        } catch (e) {
          console.warn("Errore nel disegno del logo:", e);
        }
      }
      const lines = opts.info && opts.info.lines;
      if (s.infoEnabled && !opts.noInfo && lines && lines.length) {
        try {
          drawInfo(ctx, lines, s, W, H, hasLogo);
        } catch (e) {
          console.warn("Errore nel disegno del testo:", e);
        }
      }
    },
  };
})();
