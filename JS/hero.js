// ==========================================================
// Hero: statistiche, tutte le categorie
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
  list.previousElementSibling.textContent = `Tutte le categorie (${top.length})`;
  list.tabIndex = 0;
  list.innerHTML = top
    .map(
      (c) => `
      <li>
        <button type="button" data-top="${escapeHtml(c.key)}">
          <i class="fas ${c.icon}"></i>
          <span>${escapeHtml(c.name)}</span>
          <span class="count">${c.projects.length}</span>
          <span></span>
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
  list.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-top]");
    if (btn) catalog.setCategory(btn.dataset.top, { scroll: true });
  });
}
