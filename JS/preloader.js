// ==========================================================
// Intro: avanzamento in percentuale, poi la schermata sale
// ==========================================================
const DURATION = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ? 200
  : 1800;
const started = performance.now();
const bar = document.getElementById("introBar");
const num = document.getElementById("introNum");
let ready = false;
let done = false;

function close() {
  const el = document.getElementById("preloader");
  if (!el || done) return;
  done = true;
  el.classList.add("is-hidden");
  document.body.classList.add("is-ready");
  setTimeout(() => el.remove(), 900);
}

function tick(now) {
  const t = Math.min((now - started) / DURATION, 1);
  const pct = Math.round((ready ? t : Math.min(t, 0.9)) * 100);
  if (bar) bar.style.width = `${pct}%`;
  if (num) num.textContent = `${pct}%`;
  if (pct >= 100) close();
  else if (!done) requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// un clic salta l'intro
document.getElementById("preloader")?.addEventListener("click", () => {
  if (ready) close();
});

export function hidePreloader() {
  ready = true;
}
