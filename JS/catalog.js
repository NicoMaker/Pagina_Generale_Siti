// ==========================================================
// Catalogo: chip, griglia categorie, elenco progetti, preferiti
// ==========================================================
import { escapeHtml, highlight, tokenize, toast } from "./utils.js";
import { storage } from "./storage.js";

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
  const clearBtn = document.getElementById("clearCats");
  const selectedInfo = document.getElementById("selectedInfo");

  // cats = categorie selezionate (vuoto = tutte), fav = solo preferiti
  const state = { cats: new Set(), fav: false, query: "" };
  const listeners = new Set();
  const catByKey = new Map(categories.map((c) => [c.key, c]));

  // ---------- Stato in URL (?cat=a,b&fav=1&q=...) ----------
  function readUrl() {
    const params = new URLSearchParams(location.search);
    (params.get("cat") || "")
      .split(",")
      .filter((k) => catByKey.has(k))
      .forEach((k) => state.cats.add(k));
    state.fav = params.get("fav") === "1" || params.get("cat") === FAV;
    state.query = params.get("q") || "";
  }
  function writeUrl() {
    const params = new URLSearchParams();
    if (state.cats.size) params.set("cat", [...state.cats].join(","));
    if (state.fav) params.set("fav", "1");
    if (state.query) params.set("q", state.query);
    const qs = params.toString();
    history.replaceState(
      null,
      "",
      `${location.pathname}${qs ? `?${qs}` : ""}${location.hash}`,
    );
  }

  // Progetti nell'ambito scelto: categorie selezionate (o tutte)
  function scopeProjects() {
    return state.cats.size
      ? [...state.cats].flatMap((k) => catByKey.get(k).projects)
      : projects;
  }
  function favoritesIn(list) {
    const favs = new Set(storage.favorites());
    return list.filter((p) => favs.has(p.id));
  }

  // ---------- Chip (selezione multipla) ----------
  function renderChips() {
    const favCount = favoritesIn(scopeProjects()).length;
    const chip = (attr, icon, label, count, pressed, extra = "") => `
      <button type="button" class="chip ${extra}" ${attr}
        aria-pressed="${pressed}">
        <i class="fas ${icon}"></i>${escapeHtml(label)}<small>${count}</small>
      </button>`;

    const keep = chipsEl.scrollLeft;
    chipsEl.innerHTML =
      chip("data-all", "fa-grip", "Tutte", projects.length, state.cats.size === 0) +
      chip("data-favtoggle", "fa-star", "Preferiti", favCount, state.fav, "chip--fav") +
      categories
        .map((c) =>
          chip(
            `data-cat="${escapeHtml(c.key)}"`,
            c.icon,
            c.name,
            c.projects.length,
            state.cats.has(c.key),
          ),
        )
        .join("");
    chipsEl.scrollLeft = keep;

    clearBtn.hidden = !(state.cats.size || state.fav);
    selectedInfo.textContent = state.cats.size
      ? `${state.cats.size} ${state.cats.size === 1 ? "selezionata" : "selezionate"}`
      : "tutte";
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

  function groupedProjects(list, tokens, showCategory = false) {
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
            <div class="proj-grid">${items.map((p) => projectCard(p, i++, tokens, showCategory)).join("")}</div>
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
  function selectionHead(count) {
    const names = [...state.cats].map((k) => catByKey.get(k).name);
    const title = state.fav
      ? names.length
        ? `Preferiti · ${names.join(", ")}`
        : "I tuoi preferiti"
      : names.join(", ");
    const first = state.cats.size === 1 ? catByKey.get([...state.cats][0]) : null;
    const icon = state.fav ? "fa-star" : first ? first.icon : "fa-layer-group";
    const hue = first ? first.hue : 20;
    const sub = `${count} ${count === 1 ? "progetto" : "progetti"}${
      state.cats.size > 1 ? ` in ${state.cats.size} categorie` : ""
    }`;
    return `
      <div class="cat-head" style="--h:${hue}">
        <span class="tile"><i class="fas ${icon}"></i></span>
        <div class="cat-head__text">
          <h3>${escapeHtml(title)}</h3>
          <p>${sub}</p>
        </div>
        <button type="button" class="btn btn--ghost" data-clear>
          <i class="fas fa-arrow-left"></i> Tutte le categorie
        </button>
      </div>`;
  }

  function render() {
    const tokens = tokenize(state.query);
    let scope = scopeProjects();
    if (state.fav) scope = favoritesIn(scope);
    if (tokens.length)
      scope = scope.filter((p) => tokens.every((t) => p.search.includes(t)));

    const filtered = state.cats.size > 0 || state.fav || tokens.length > 0;
    let html = "";
    let count = 0;
    let status = "";

    if (!filtered) {
      // Nessun filtro: griglia con tutte le categorie
      count = categories.length;
      html = `<div class="cat-grid">${categories.map(categoryCard).join("")}</div>`;
      status = `${categories.length} categorie · ${projects.length} progetti`;
      emptyText.textContent = "Prova con un'altra parola o cambia categoria.";
    } else {
      count = scope.length;
      const head = state.cats.size || state.fav ? selectionHead(count) : "";
      html = head + groupedProjects(scope, tokens, state.fav);

      const nCats = new Set(scope.map((p) => p.catKey)).size;
      const where = state.cats.size
        ? `${state.cats.size} ${state.cats.size === 1 ? "categoria" : "categorie"}`
        : "tutte le categorie";
      if (tokens.length)
        status = `${count} ${count === 1 ? "risultato" : "risultati"} per “${state.query.trim()}” in ${where}`;
      else if (state.fav)
        status = `${count} ${count === 1 ? "preferito" : "preferiti"} · ${nCats} ${nCats === 1 ? "categoria" : "categorie"}`;
      else status = `${count} progetti · ${nCats} categorie`;

      emptyText.textContent = state.fav
        ? "Nessun preferito qui: tocca la stella su un progetto per salvarlo, oppure cambia le categorie scelte."
        : "Prova con un'altra parola o aggiungi altre categorie.";
    }

    viewEl.innerHTML = count ? html : "";
    emptyEl.hidden = count > 0;
    statusEl.textContent = status;
    renderChips();
    renderRecent();
    writeUrl();
    listeners.forEach((fn) => fn({ ...state, cats: [...state.cats] }));
  }

  // ---------- Eventi ----------
  function openProject(id) {
    storage.addRecent(id);
    // aggiorna i recenti dopo l'apertura, senza disturbare il click
    setTimeout(renderRecent, 300);
  }

  section.addEventListener("click", async (e) => {
    // chip categoria: seleziona / deseleziona (anche piu' di una)
    const chipCat = e.target.closest(".chip[data-cat]");
    if (chipCat) {
      api.toggleCategory(chipCat.dataset.cat);
      return;
    }
    if (e.target.closest("[data-all]") || e.target.closest("[data-clear]")) {
      api.clearCategories();
      return;
    }
    if (e.target.closest("[data-favtoggle]")) {
      api.toggleFav();
      return;
    }
    // card categoria nella griglia: apre quella categoria
    const card = e.target.closest(".cat-card[data-cat]");
    if (card) {
      api.setCategory(card.dataset.cat, { scroll: true });
      return;
    }

    const favBtn = e.target.closest("[data-fav]");
    if (favBtn) {
      const on = storage.toggleFavorite(favBtn.dataset.fav);
      const p = byId.get(favBtn.dataset.fav);
      toast(
        on ? `★ “${p.name}” aggiunto ai preferiti` : `Rimosso dai preferiti`,
      );
      if (state.fav) render();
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
    // seleziona UNA sola categoria (o "fav" per i preferiti)
    setCategory(cat, { scroll = false } = {}) {
      if (cat === FAV) {
        state.fav = true;
      } else {
        state.cats = new Set(catByKey.has(cat) ? [cat] : []);
      }
      render();
      if (scroll) section.scrollIntoView({ behavior: "smooth" });
    },
    toggleCategory(key) {
      if (!catByKey.has(key)) return;
      if (state.cats.has(key)) state.cats.delete(key);
      else state.cats.add(key);
      render();
    },
    clearCategories() {
      state.cats.clear();
      state.fav = false;
      render();
    },
    toggleFav() {
      state.fav = !state.fav;
      render();
    },
    setQuery(query) {
      state.query = query;
      render();
    },
    reset() {
      state.cats.clear();
      state.fav = false;
      state.query = "";
      render();
    },
    openProject,
    get state() {
      return { ...state, cats: [...state.cats] };
    },
    onChange(fn) {
      listeners.add(fn);
    },
  };

  readUrl();
  render();
  return api;
}
