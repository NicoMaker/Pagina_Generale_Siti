// ==========================================================
// Preferiti: selezione multipla con checkbox
// ==========================================================
import { storage } from "./storage.js";
import { toast } from "./utils.js";

const CSS_TEXT = `
.export-bar { position:sticky; top:calc(var(--header-h) + 18px); z-index:40; display:grid; grid-template-columns:1fr 1fr; gap:.5rem; max-width:40rem; margin:1rem auto; padding:.6rem; border:1px solid var(--line-strong); border-radius:var(--radius-l); background:var(--bg-elev); color:var(--text); box-shadow:var(--shadow-m); }
.export-bar .btn { justify-content:center; min-height:44px; padding:.4rem .5rem; font-size:.85rem; }
.export-bar [data-x="toggle"] { grid-column:1 / -1; background:var(--accent); border-color:var(--accent); color:var(--accent-ink); }
.export-bar .btn:disabled { opacity:.45; cursor:default; }
@media (min-width:640px) { .export-bar { grid-template-columns:1fr 1fr 1.4fr; } .export-bar [data-x="toggle"] { grid-column:auto; } }
.proj-group, .proj-card { scroll-margin-top:calc(var(--header-h) + 150px); }
.export-check { width:1.35rem; height:1.35rem; margin:0; cursor:pointer; align-self:center; accent-color:var(--accent); position:relative; z-index:2; }
.proj-card:has(.export-check:checked) { outline:2px solid var(--accent); outline-offset:-2px; }
`;

export function initExport({ projects, byId }, catalog) {
  const view = document.getElementById("catalogView");
  const selected = new Set();

  document.head.append(
    Object.assign(document.createElement("style"), { textContent: CSS_TEXT }),
  );

  const bar = document.createElement("div");
  bar.className = "export-bar is-floating";
  bar.innerHTML = `
    <button type="button" class="btn btn--ghost" data-x="all">Seleziona tutti</button>
    <button type="button" class="btn btn--ghost" data-x="none">Deseleziona tutti</button>
    <button type="button" class="btn btn--ghost" data-x="toggle"></button>`;
  view.before(bar);
  const button = (name) => bar.querySelector(`[data-x="${name}"]`);

  const chosen = () => projects.filter((p) => selected.has(p.id));

  const allFavorites = () =>
    selected.size > 0 && [...selected].every((id) => storage.isFavorite(id));

  function updateBar() {
    const n = selected.size;
    // un solo bottone: toglie se sono già tutti preferiti, altrimenti mette
    button("toggle").textContent = allFavorites()
      ? `☆ Togli dai preferiti (${n})`
      : `★ Metti nei preferiti (${n})`;
    ["none", "toggle"].forEach((k) => {
      button(k).disabled = n === 0;
    });
  }

  // il catalogo ridisegna le card: qui si rimettono le checkbox
  function decorate() {
    view.querySelectorAll(".proj-card").forEach((card) => {
      if (card.querySelector(".export-check")) return;
      const id = card.querySelector("[data-fav]").dataset.fav;
      const box = document.createElement("input");
      box.type = "checkbox";
      box.className = "export-check";
      box.checked = selected.has(id);
      box.setAttribute("aria-label", `Seleziona ${byId.get(id).name}`);
      box.addEventListener("change", () => {
        if (box.checked) selected.add(id);
        else selected.delete(id);
        updateBar();
      });
      card.querySelector(".proj-card__actions").prepend(box);
    });
    updateBar();
  }

  // mette o toglie dai preferiti tutti i selezionati
  function setFavorites(on) {
    const items = chosen().filter((p) => storage.isFavorite(p.id) !== on);
    items.forEach((p) => storage.toggleFavorite(p.id));
    catalog.refresh();
    toast(
      `${items.length} ${on ? "aggiunti ai" : "rimossi dai"} preferiti`,
    );
  }

  bar.addEventListener("click", (e) => {
    const action = e.target.closest("[data-x]")?.dataset.x;
    if (action === "toggle") setFavorites(!allFavorites());
    if (action === "all" || action === "none") {
      if (action === "none") selected.clear();
      // "tutti" = quelli visibili (rispetta categorie e ricerca)
      view.querySelectorAll(".proj-card").forEach((card) => {
        const box = card.querySelector(".export-check");
        if (action === "all") selected.add(card.querySelector("[data-fav]").dataset.fav);
        box.checked = action === "all";
      });
      updateBar();
    }
  });

  view.addEventListener("click", (e) => {
    if (e.target.closest("[data-fav]")) setTimeout(updateBar);
  });

  new MutationObserver(decorate).observe(view, { childList: true });
  decorate();
}
