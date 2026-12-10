// ==========================================================
// Preloader: si chiude appena i dati sono pronti (min. 500 ms)
// ==========================================================
const MIN_TIME = 1500;
const started = performance.now();

// Righe digitate nel terminale, come nel Portfolio
const target = document.getElementById("terminalBody");
const text = "$ npm run pagina-generale-siti\n// avvio...\n✔ pronto";
if (target) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    target.textContent = text;
  } else {
    let i = 0;
    const timer = setInterval(() => {
      target.textContent = text.slice(0, ++i);
      if (i >= text.length) clearInterval(timer);
    }, 18);
  }
}

export function hidePreloader() {
  const el = document.getElementById("preloader");
  if (!el) return;
  const wait = Math.max(0, MIN_TIME - (performance.now() - started));
  setTimeout(() => {
    el.classList.add("is-hidden");
    setTimeout(() => el.remove(), 600);
  }, wait);
}
