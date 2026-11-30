/* js/core/watermark.js */
(() => {
  "use strict";
  const LS = window.LS;

  LS.watermark = {
    render(ctx, img, logo, settings, width, height, opts = {}) {
      // 1. Controlli di sicurezza per evitare crash
      if (!ctx || !img || !width || !height) return;

      // 2. Disegna il logo (se attivo e se esiste l'oggetto img decodificato)
      if (settings.logoEnabled && logo && logo.img) {
        try {
          const imgLogo = logo.img;
          // Verifica che l'immagine del logo sia effettivamente caricata
          if (imgLogo.complete || imgLogo.naturalWidth > 0) {
            const size = (settings.size / 100) * width; // Dimensione basata sulla larghezza
            const w = size;
            const h = size * (logo.h / logo.w); // Mantiene l'aspect ratio del logo

            // Calcola posizione (es. in basso a destra)
            const margin = (settings.margin / 100) * width;
            let x = width - w - margin;
            let y = height - h - margin;

            // Applica rotazione
            ctx.save();
            ctx.globalAlpha = settings.opacity / 100;
            if (settings.rotation) {
              ctx.translate(x + w / 2, y + h / 2);
              ctx.rotate((settings.rotation * Math.PI) / 180);
              ctx.drawImage(imgLogo, -w / 2, -h / 2, w, h);
            } else {
              ctx.drawImage(imgLogo, x, y, w, h);
            }
            ctx.restore();
          }
        } catch (e) {
          console.warn("Errore nel rendering del logo:", e);
        }
      }

      // 3. Disegna le info (data/luogo) se attive
      if (
        settings.infoEnabled &&
        opts.info &&
        opts.info.lines &&
        opts.info.lines.length > 0
      ) {
        try {
          const fontSize = (settings.infoSize / 100) * width;
          ctx.save();
          ctx.globalAlpha = settings.infoOpacity / 100;
          ctx.font = `600 ${fontSize}px sans-serif`;
          ctx.fillStyle = "#ffffff";
          ctx.shadowColor = "rgba(0,0,0,0.7)";
          ctx.shadowBlur = 4;

          let y =
            height -
            (settings.margin / 100) * height -
            opts.info.lines.length * fontSize;
          opts.info.lines.forEach((line) => {
            ctx.fillText(line, (settings.margin / 100) * width, y);
            y += fontSize * 1.2;
          });
          ctx.restore();
        } catch (e) {
          console.warn("Errore nel rendering delle info:", e);
        }
      }
    },
  };
})();
