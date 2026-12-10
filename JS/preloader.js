// ==========================================================
// Preloader: si chiude appena i dati sono pronti (min. 500 ms)
// ==========================================================
const MIN_TIME = 500;
const started = performance.now();

export function hidePreloader() {
  const el = document.getElementById("preloader");
  if (!el) return;
  const wait = Math.max(0, MIN_TIME - (performance.now() - started));
  setTimeout(() => {
    el.classList.add("is-hidden");
    setTimeout(() => el.remove(), 600);
  }, wait);
}
