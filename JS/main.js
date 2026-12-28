// ==========================================================
// Avvio dell'applicazione
// ==========================================================
import { initTheme } from "./theme.js";
import { initHeader } from "./header.js";
import { hidePreloader } from "./preloader.js";
import { loadCatalog } from "./data.js";
import { createCatalog } from "./catalog.js";
import { initSearch } from "./search.js";
import { initHero } from "./hero.js";
import { storage } from "./storage.js";
import { initEffects } from "./effects.js";
import { initExport } from "./export.js";

initTheme();
const header = initHeader();
initEffects();

// Alone che segue il mouse sulle card
document.addEventListener("pointermove", (e) => {
  const card = e.target.closest?.(".cat-card, .proj-card, .contact-card");
  if (!card) return;
  const box = card.getBoundingClientRect();
  card.style.setProperty("--mx", `${e.clientX - box.left}px`);
  card.style.setProperty("--my", `${e.clientY - box.top}px`);
});

document.getElementById("currentYear").textContent = new Date().getFullYear();

// Il logo riporta al link iniziale: pagina pulita, senza filtri, dall'alto
history.scrollRestoration = "manual";
document.querySelectorAll("[data-home]").forEach((el) =>
  el.addEventListener("click", (e) => {
    e.preventDefault();
    storage.setCats([]); // pagina davvero pulita: niente categorie memorizzate
    location.assign(location.pathname);
  }),
);

try {
  const data = await loadCatalog();
  const catalog = createCatalog(data);
  window.__catalog = catalog;
  initSearch(catalog);
  initHero(data, catalog);
  initExport(data, catalog);
} catch (error) {
  console.error("Errore nel caricamento dei progetti:", error);
  const view = document.getElementById("catalogView");
  view.innerHTML = `
    <div class="empty">
      <i class="fas fa-triangle-exclamation"></i>
      <h3>Impossibile caricare i progetti</h3>
      <p>Se hai aperto il file direttamente dal computer, avvialo tramite un server locale
      (es. l'estensione Live Server di VS Code) oppure dal sito pubblicato.</p>
    </div>`;
} finally {
  header.start();
  hidePreloader();
}
