// ==========================================================
// Hero: statistiche + scelta delle categorie (una, alcune o tutte)
// La selezione è la stessa del catalogo: cambiarla qui la cambia
// sotto (e viceversa), perché entrambi leggono lo stesso stato.
// ==========================================================
import { animateNumber, escapeHtml } from "./utils.js";

export function initHero({ categories, projects }, catalog) {
  const internal = projects.filter((p) => !p.external).length;
  const values = {
    projects: projects.length,
    categories: categories.length,
    internal,
    external: projects.length - internal,
  };
  document.querySelectorAll("[data-stat]").forEach((el) => {
    animateNumber(el, values[el.dataset.stat] ?? 0);
  });

  // Tutte le categorie, dalla più grande alla più piccola (lista scorrevole)
  const top = [...categories].sort(
    (a, b) => b.projects.length - a.projects.length,
  );
  const max = top[0]?.projects.length || 1;
  const list = document.getElementById("topCategories");
  const label = document.getElementById("topLabel");
  const pickAll = document.getElementById("pickAll");
  const pickAllText = pickAll.querySelector("span");
  const pickInfo = document.getElementById("pickInfo");
  const pickGo = document.getElementById("pickGo");
  const sizeOf = new Map(categories.map((c) => [c.key, c.projects.length]));

  label.textContent = `Categorie (${top.length})`;
  list.tabIndex = 0;
  list.innerHTML = top
    .map(
      (c) => `
      <li>
        <button type="button" data-top="${escapeHtml(c.key)}" aria-pressed="false">
          <span class="pick" aria-hidden="true"><i class="fas ${c.icon}"></i><b><i class="fas fa-check"></i></b></span>
          <span class="pick-name">${escapeHtml(c.name)}</span>
          <span class="count">${c.projects.length}</span>
          <span class="bar"><span style="width:0" data-w="${(c.projects.length / max) * 100}%"></span></span>
        </button>
      </li>`,
    )
    .join("");
  requestAnimationFrame(() =>
    list
      .querySelectorAll("[data-w]")
      .forEach((bar) => (bar.style.width = bar.dataset.w)),
  );

  // Aggiorna lista, bottone "Seleziona tutto" e riepilogo in base alla selezione
  function sync({ cats }) {
    const picked = new Set(cats);
    list.querySelectorAll("[data-top]").forEach((btn) => {
      btn.setAttribute("aria-pressed", picked.has(btn.dataset.top));
    });

    const all = picked.size === categories.length;
    pickAll.setAttribute("aria-pressed", all);
    pickAllText.textContent = all ? "Deseleziona tutto" : "Seleziona tutto";

    if (!picked.size) {
      pickInfo.textContent = "Nessuna selezione: vedi tutte";
      pickGo.innerHTML = `<i class="fas fa-arrow-down"></i> Vedi progetti`;
    } else {
      const n = [...picked].reduce((sum, k) => sum + (sizeOf.get(k) || 0), 0);
      pickInfo.textContent = all
        ? "Tutte le categorie selezionate"
        : `${picked.size} ${picked.size === 1 ? "categoria" : "categorie"}`;
      pickGo.innerHTML = `<i class="fas fa-arrow-down"></i> Vedi ${n} ${n === 1 ? "progetto" : "progetti"}`;
    }
  }

  // Un click sceglie / toglie la categoria (senza saltare via dalla home)
  list.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-top]");
    if (btn) catalog.toggleCategory(btn.dataset.top);
  });
  pickAll.addEventListener("click", () => catalog.toggleAll());
  pickGo.addEventListener("click", (e) => {
    e.preventDefault();
    document
      .getElementById("progetti")
      .scrollIntoView({ behavior: "smooth", block: "start" });
  });

  // Qualsiasi cambio (anche fatto nel catalogo) aggiorna anche la home
  catalog.onChange(sync);
  sync(catalog.state);
}
