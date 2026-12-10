// ==========================================================
// Catalogo: chip, griglia categorie, elenco progetti, preferiti
// ==========================================================
import { escapeHtml, highlight, tokenize, toast } from "./utils.js";
import { storage } from "./storage.js";

const ALL = "all";
const FAV = "fav";

export function createCatalog({ categories, projects, byId }) {
  const chipsEl = document.getElementById("chips");
  const viewEl = document.getElementById("catalogView");
  const emptyEl = document.getElementById("emptyState");
  const emptyText = document.getElementById("emptyText");
  const statusEl = document.getElementById("catalogStatus");
  const recentBlock = document.getElementById("recentBlock");
  const recentList = document.getElementById("recentList");
  const section = document.getElementById("progetti");

  const state = { cat: ALL, query: "" };
  const listeners = new Set();
  const catByKey = new Map(categories.map((c) => [c.key, c]));

  // ---------- Stato in URL (?cat=...&q=...) ----------
  function readUrl() {
    const params = new URLSearchParams(location.search);
    const cat = params.get("cat");
    if (cat === FAV || catByKey.has(cat)) state.cat = cat;
    state.query = params.get("q") || "";
  }
  function writeUrl() {
    const params = new URLSearchParams();
    if (state.cat !== ALL) params.set("cat", state.cat);
    if (state.query) params.set("q", state.query);
    const qs = params.toString();
    history.replaceState(
      null,
      "",
      `${location.pathname}${qs ? `?${qs}` : ""}${location.hash}`,
    );
  }

  // ---------- Chip ----------
  function renderChips() {
    const favCount = storage.favorites().filter((id) => byId.has(id)).length;
    const chip = (value, icon, label, count, extra = "") => `
      <button type="button" role="tab" class="chip ${extra}" data-cat="${escapeHtml(value)}"
        aria-selected="${state.cat === value}">
        <i class="fas ${icon}"></i>${escapeHtml(label)}<small>${count}</small>
      </button>`;

    chipsEl.innerHTML =
      chip(ALL, "fa-grip", "Tutte", projects.length) +
      chip(FAV, "fa-star", "Preferiti", favCount, "chip--fav") +
      categories
        .map((c) => chip(c.key, c.icon, c.name, c.projects.length))
        .join("");

    const active = chipsEl.querySelector('[aria-selected="true"]');
    if (active) {
      const left =
        active.offsetLeft - chipsEl.clientWidth / 2 + active.clientWidth / 2;
      chipsEl.scrollTo({ left, behavior: "smooth" });
    }
  }

  // ---------- Card ----------
  function categoryCard(c, i) {
    const preview = c.projects
      .slice(0, 3)
      .map((p) => `<li>${escapeHtml(p.name)}</li>`)
      .join("");
    return `
      <button type="button" class="cat-card" data-cat="${escapeHtml(c.key)}"
        style="--h:${c.hue}; animation-delay:${Math.min(i * 30, 600)}ms">
        <span class="cat-card__top">
          <span class="tile"><i class="fas ${c.icon}"></i></span>
          <span class="cat-card__count">${c.projects.length} ${c.projects.length === 1 ? "progetto" : "progetti"}</span>
        </span>
        <h3>${escapeHtml(c.name)}</h3>
        <ul class="cat-card__preview">${preview}</ul>
        <i class="fas fa-arrow-right cat-card__go" aria-hidden="true"></i>
      </button>`;
  }

  function projectCard(p, i, tokens, showCategory) {
    const fav = storage.isFavorite(p.id);
    const where = p.external
      ? `<span class="badge"><i class="fas fa-globe"></i> esterno</span>`
      : `<span class="badge"><i class="fas fa-folder"></i> repo</span>`;
    const cat = showCategory ? `<span>${escapeHtml(p.catName)}</span>` : "";
    return `
      <article class="proj-card" style="--h:${p.hue}; animation-delay:${Math.min(i * 20, 400)}ms">
        <span class="tile"><i class="fas ${p.icon}"></i></span>
        <a class="proj-card__link" href="${escapeHtml(p.link)}" target="_blank" rel="noopener"
          data-open="${escapeHtml(p.id)}">
          <span class="proj-card__name">${highlight(p.name, tokens)}</span>
          <span class="proj-card__meta">${cat}${where}</span>
        </a>
        <span class="proj-card__actions">
          <button type="button" class="mini-btn ${fav ? "is-fav" : ""}" data-fav="${escapeHtml(p.id)}"
            aria-pressed="${fav}" aria-label="${fav ? "Rimuovi dai preferiti" : "Aggiungi ai preferiti"}: ${escapeHtml(p.name)}">
            <i class="${fav ? "fas" : "far"} fa-star"></i>
          </button>
          <button type="button" class="mini-btn" data-copy="${escapeHtml(p.id)}"
            aria-label="Copia link: ${escapeHtml(p.name)}">
            <i class="fas fa-link"></i>
          </button>
        </span>
        <i class="fas fa-arrow-up-right-from-square proj-card__arrow" aria-hidden="true"></i>
      </article>`;
  }

  function groupedProjects(list, tokens) {
    const groups = new Map();
    list.forEach((p) => {
      if (!groups.has(p.catKey)) groups.set(p.catKey, []);
      groups.get(p.catKey).push(p);
    });
    let i = 0;
    return [...groups.entries()]
      .map(([key, items]) => {
        const c = catByKey.get(key);
        return `
          <div class="proj-group">
            <h3 class="proj-group__title" style="--h:${c.hue}">
              <span class="tile"><i class="fas ${c.icon}"></i></span>
              ${escapeHtml(c.name)} <small>${items.length}</small>
            </h3>
            <div class="proj-grid">${items.map((p) => projectCard(p, i++, tokens, false)).join("")}</div>
          </div>`;
      })
      .join("");
  }

  // ---------- Recenti ----------
  function renderRecent() {
    const items = storage
      .recent()
      .map((id) => byId.get(id))
      .filter(Boolean);
    recentBlock.hidden = items.length === 0;
    recentList.innerHTML = items
      .map(
        (p) => `
        <a class="recent__item" href="${escapeHtml(p.link)}" target="_blank" rel="noopener"
          data-open="${escapeHtml(p.id)}">
          <i class="fas ${p.icon}"></i><span>${escapeHtml(p.name)}</span>
        </a>`,
      )
      .join("");
  }

  // ---------- Vista principale ----------
  function render() {
    const tokens = tokenize(state.query);
    let html = "";
    let count = 0;
    let status = "";

    let scope = projects;
    if (state.cat === FAV)
      scope = storage
        .favorites()
        .map((id) => byId.get(id))
        .filter(Boolean);
    else if (state.cat !== ALL) scope = catByKey.get(state.cat).projects;

    if (tokens.length) {
      const results = scope.filter((p) =>
        tokens.every((t) => p.search.includes(t)),
      );
      count = results.length;
      html = groupedProjects(results, tokens);
      status = `${count} ${count === 1 ? "risultato" : "risultati"} per “${state.query.trim()}”`;
      emptyText.textContent =
        "Prova con un'altra parola o cerca in tutte le categorie.";
    } else if (state.cat === ALL) {
      count = categories.length;
      html = `<div class="cat-grid">${categories.map(categoryCard).join("")}</div>`;
      status = `${categories.length} categorie · ${projects.length} progetti`;
    } else if (state.cat === FAV) {
      count = scope.length;
      html = groupedProjects(scope, tokens);
      status = `${count} ${count === 1 ? "preferito" : "preferiti"}`;
      emptyText.textContent =
        "Non hai ancora preferiti: tocca la stella su un progetto per salvarlo qui.";
    } else {
      const c = catByKey.get(state.cat);
      count = c.projects.length;
      html = `
        <div class="cat-head" style="--h:${c.hue}">
          <span class="tile"><i class="fas ${c.icon}"></i></span>
          <div class="cat-head__text">
            <h3>${escapeHtml(c.name)}</h3>
            <p>${count} ${count === 1 ? "progetto" : "progetti"} in questa categoria</p>
          </div>
          <button type="button" class="btn btn--ghost" data-cat="${ALL}">
            <i class="fas fa-arrow-left"></i> Tutte le categorie
          </button>
        </div>
        <div class="proj-grid">${c.projects.map((p, i) => projectCard(p, i, tokens, false)).join("")}</div>`;
      status = c.name;
    }

    viewEl.innerHTML = count ? html : "";
    emptyEl.hidden = count > 0;
    statusEl.textContent = status;
    renderChips();
    renderRecent();
    writeUrl();
    listeners.forEach((fn) => fn({ ...state }));
  }

  // ---------- Eventi ----------
  function openProject(id) {
    storage.addRecent(id);
    // aggiorna i recenti dopo l'apertura, senza disturbare il click
    setTimeout(renderRecent, 300);
  }

  section.addEventListener("click", async (e) => {
    const catBtn = e.target.closest("[data-cat]");
    if (catBtn) {
      api.setCategory(catBtn.dataset.cat, {
        scroll:
          catBtn.classList.contains("cat-card") ||
          catBtn.classList.contains("btn"),
      });
      return;
    }

    const favBtn = e.target.closest("[data-fav]");
    if (favBtn) {
      const on = storage.toggleFavorite(favBtn.dataset.fav);
      const p = byId.get(favBtn.dataset.fav);
      toast(
        on ? `★ “${p.name}” aggiunto ai preferiti` : `Rimosso dai preferiti`,
      );
      if (state.cat === FAV) render();
      else {
        favBtn.classList.toggle("is-fav", on);
        favBtn.setAttribute("aria-pressed", on);
        favBtn.innerHTML = `<i class="${on ? "fas" : "far"} fa-star"></i>`;
        renderChips();
      }
      return;
    }

    const copyBtn = e.target.closest("[data-copy]");
    if (copyBtn) {
      const url = new URL(copyBtn.dataset.copy, location.href).href;
      try {
        await navigator.clipboard.writeText(url);
        toast("Link copiato negli appunti");
      } catch {
        toast(url);
      }
      return;
    }

    const link = e.target.closest("[data-open]");
    if (link) openProject(link.dataset.open);
  });

  // Rotella del mouse = scorrimento orizzontale sui chip
  chipsEl.addEventListener(
    "wheel",
    (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        chipsEl.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    },
    { passive: false },
  );

  // ---------- API ----------
  const api = {
    setCategory(cat, { scroll = false } = {}) {
      state.cat = cat === FAV || catByKey.has(cat) ? cat : ALL;
      render();
      if (scroll) section.scrollIntoView({ behavior: "smooth" });
    },
    setQuery(query) {
      state.query = query;
      render();
    },
    reset() {
      state.cat = ALL;
      state.query = "";
      render();
    },
    openProject,
    get state() {
      return { ...state };
    },
    onChange(fn) {
      listeners.add(fn);
    },
  };

  readUrl();
  render();
  return api;
}
