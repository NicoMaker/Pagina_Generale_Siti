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
  const toolbar = document.getElementById("toolbar");
  const sourceEl = document.getElementById("sourceFilter");
  const searchInput = document.getElementById("catalogSearch");
  const expandBtn = document.getElementById("expandCats");
  const prevBtn = toolbar.querySelector('[data-scroll="-1"]');
  const nextBtn = toolbar.querySelector('[data-scroll="1"]');

  // cats = categorie selezionate (vuoto = tutte), fav = solo preferiti
  const state = { cats: new Set(), fav: false, src: "all", query: "" };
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
    if (["site", "ext"].includes(params.get("src")))
      state.src = params.get("src");
  }
  function writeUrl() {
    const params = new URLSearchParams();
    if (state.cats.size) params.set("cat", [...state.cats].join(","));
    if (state.fav) params.set("fav", "1");
    if (state.query) params.set("q", state.query);
    if (state.src !== "all") params.set("src", state.src);
    const qs = params.toString();
    history.replaceState(
      null,
      "",
      `${location.pathname}${qs ? `?${qs}` : ""}${location.hash}`,
    );
  }

  // Provenienza: cartella Site oppure sito esterno
  const bySource = (list) =>
    state.src === "all"
      ? list
      : list.filter((p) => p.external === (state.src === "ext"));
  function favoritesIn(list) {
    const favs = new Set(storage.favorites());
    return list.filter((p) => favs.has(p.id));
  }
  // Tutto ciò che è visibile prima di scegliere categorie e parole
  const pool = () =>
    state.fav ? favoritesIn(bySource(projects)) : bySource(projects);

  // ---------- Chip (selezione multipla) ----------
  function renderChips() {
    const base = pool();
    const counts = new Map();
    base.forEach((p) => counts.set(p.catKey, (counts.get(p.catKey) || 0) + 1));
    const chip = (attr, icon, label, count, pressed, extra = "") => `
      <button type="button" class="chip ${extra}" ${attr}
        aria-pressed="${pressed}">
        <i class="${icon}"></i>${escapeHtml(label)}<small>${count}</small>
      </button>`;

    const keep = chipsEl.scrollLeft;
    chipsEl.innerHTML =
      chip("data-all", "fas fa-grip", "Tutte", base.length, state.cats.size === 0) +
      chip("data-favtoggle", "fas fa-star", "Preferiti",
        favoritesIn(bySource(projects)).length, state.fav, "chip--fav") +
      categories
        // nei preferiti (o con un filtro) restano solo le categorie che hanno qualcosa
        .filter((c) => counts.has(c.key) || state.cats.has(c.key))
        .map((c) =>
          chip(`data-cat="${escapeHtml(c.key)}"`, `fas ${c.icon}`, c.name,
            counts.get(c.key) || 0, state.cats.has(c.key)),
        )
        .join("");
    chipsEl.scrollLeft = keep;

    const all = state.fav ? favoritesIn(projects) : projects;
    const ext = all.filter((p) => p.external).length;
    const totals = { all: all.length, site: all.length - ext, ext };
    sourceEl.querySelectorAll("[data-src]").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.dataset.src === state.src);
      btn.querySelector("small").textContent = totals[btn.dataset.src];
    });

    clearBtn.hidden = !(state.cats.size || state.fav || state.src !== "all");
    selectedInfo.textContent = state.cats.size
      ? `${state.cats.size} ${state.cats.size === 1 ? "selezionata" : "selezionate"}`
      : "tutte";

    const names = [...state.cats].map((k) => catByKey.get(k).name);
    const scope = names.length
      ? names.join(", ")
      : state.fav
        ? `${counts.size} categorie`
        : "tutte le categorie";
    searchInput.placeholder = `Cerca ${state.fav ? "nei preferiti di" : "in"} ${scope}…`;
    updateArrows();
  }

  // ---------- Card ----------
  function categoryCard(c, i) {
    const items = bySource(c.projects);
    const list = items
      .map(
        (p) => `<li><a href="${escapeHtml(p.link)}" target="_blank" rel="noopener"
          data-open="${escapeHtml(p.id)}">${escapeHtml(p.name)}</a>
          <small class="${p.external ? "is-ext" : "is-site"}">${p.external ? "esterno" : "Site"}</small></li>`,
      )
      .join("");
    return `
      <article class="cat-card" style="--h:${c.hue}; animation-delay:${Math.min(i * 30, 600)}ms">
        <button type="button" class="cat-card__head" data-cat="${escapeHtml(c.key)}">
          <span class="tile"><i class="fas ${c.icon}"></i></span>
          <span>
            <strong>${escapeHtml(c.name)}</strong>
            <span class="cat-card__count">${items.length} ${items.length === 1 ? "progetto" : "progetti"}</span>
          </span>
          <i class="fas fa-arrow-right cat-card__go" aria-hidden="true"></i>
        </button>
        <ul class="cat-card__preview" tabindex="0" aria-label="Progetti di ${escapeHtml(c.name)}">${list}</ul>
      </article>`;
  }

  function projectCard(p, i, tokens, showCategory) {
    const fav = storage.isFavorite(p.id);
    const where = p.external
      ? `<span class="badge badge--ext" title="${escapeHtml(p.link)}"><i class="fas fa-globe"></i> esterno</span>`
      : `<span class="badge badge--site" title="${escapeHtml(p.link)}"><i class="fas fa-folder"></i> cartella Site</span>`;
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
  function selectionHead(scope) {
    const keys = state.cats.size
      ? [...state.cats]
      : [...new Set(scope.map((p) => p.catKey))];
    const first = state.cats.size === 1 ? catByKey.get(keys[0]) : null;
    const title = state.fav
      ? "I tuoi preferiti"
      : first
        ? first.name
        : `${keys.length} categorie`;
    const icon = state.fav ? "fa-star" : first ? first.icon : "fa-layer-group";
    const tags = keys
      .map((k) => catByKey.get(k))
      .map((c) => {
        const n = scope.filter((p) => p.catKey === c.key).length;
        return `<span class="cat-tag" style="--h:${c.hue}"><i class="fas ${c.icon}"></i> ${escapeHtml(c.name)} <small>${n}</small></span>`;
      })
      .join("");
    return `
      <div class="cat-head" style="--h:${first ? first.hue : 170}">
        <span class="tile"><i class="fas ${icon}"></i></span>
        <div class="cat-head__text">
          <h3>${escapeHtml(title)}</h3>
          <p>${scope.length} ${scope.length === 1 ? "progetto" : "progetti"}</p>
        </div>
        <button type="button" class="btn btn--ghost" data-clear>
          <i class="fas fa-arrow-left"></i> Tutte le categorie
        </button>
        <div class="cat-head__tags">${tags}</div>
      </div>`;
  }

  function render() {
    const tokens = tokenize(state.query);
    let scope = pool();
    if (state.cats.size) scope = scope.filter((p) => state.cats.has(p.catKey));
    if (tokens.length)
      scope = scope.filter((p) => tokens.every((t) => p.search.includes(t)));

    const filtered = state.cats.size > 0 || state.fav || tokens.length > 0;
    const nCats = new Set(scope.map((p) => p.catKey)).size;
    const cats = `${nCats} ${nCats === 1 ? "categoria" : "categorie"}`;
    let html = "";
    let status = "";

    if (!filtered) {
      // Nessun filtro: griglia con tutte le categorie e i loro progetti
      const visible = categories.filter((c) => bySource(c.projects).length);
      html = `<div class="cat-grid">${visible.map(categoryCard).join("")}</div>`;
      status = `${cats} · ${scope.length} progetti`;
    } else {
      const head = state.cats.size || state.fav ? selectionHead(scope) : "";
      html = head + groupedProjects(scope, tokens, state.fav || nCats > 1);
      if (tokens.length)
        status = `${scope.length} ${scope.length === 1 ? "risultato" : "risultati"} per “${state.query.trim()}” in ${cats}`;
      else if (state.fav)
        status = `${scope.length} ${scope.length === 1 ? "preferito" : "preferiti"} · ${cats}`;
      else status = `${scope.length} progetti · ${cats}`;
    }

    emptyText.textContent = state.fav
      ? "Nessun preferito qui: tocca la stella su un progetto per salvarlo, oppure cambia le categorie scelte."
      : "Prova con un'altra parola o aggiungi altre categorie.";
    viewEl.innerHTML = scope.length ? html : "";
    emptyEl.hidden = scope.length > 0;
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
    // chip "Tutte": toglie le categorie ma resta nei preferiti
    if (e.target.closest("[data-all]")) {
      state.cats.clear();
      render();
      return;
    }
    if (e.target.closest("[data-clear]")) {
      api.clearCategories();
      return;
    }
    const srcBtn = e.target.closest("[data-src]");
    if (srcBtn) {
      state.src = srcBtn.dataset.src;
      render();
      return;
    }
    const arrow = e.target.closest("[data-scroll]");
    if (arrow) {
      chipsEl.scrollBy({
        left: Number(arrow.dataset.scroll) * chipsEl.clientWidth * 0.8,
        behavior: "smooth",
      });
      return;
    }
    if (e.target.closest("#expandCats")) {
      const open = toolbar.classList.toggle("is-expanded");
      expandBtn.setAttribute("aria-expanded", open);
      expandBtn.querySelector("span").textContent = open ? "Riduci" : "Vedi tutte";
      updateArrows();
      return;
    }
    if (e.target.closest("[data-favtoggle]")) {
      api.toggleFav();
      return;
    }
    // card categoria nella griglia: apre quella categoria
    const card = e.target.closest(".cat-card__head");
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

  // Frecce: attive solo se c'è ancora qualcosa da scorrere
  function updateArrows() {
    const max = chipsEl.scrollWidth - chipsEl.clientWidth - 1;
    prevBtn.disabled = chipsEl.scrollLeft <= 0;
    nextBtn.disabled = chipsEl.scrollLeft >= max;
  }
  chipsEl.addEventListener("scroll", updateArrows, { passive: true });
  window.addEventListener("resize", updateArrows);

  // Trascina con il mouse per spostarti tra le categorie
  let drag = null;
  let dragged = false;
  chipsEl.addEventListener("pointerdown", (e) => {
    dragged = false;
    if (e.pointerType === "mouse" && e.button === 0)
      drag = { x: e.clientX, left: chipsEl.scrollLeft };
  });
  window.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 5) dragged = true;
    if (dragged) chipsEl.scrollLeft = drag.left - dx;
  });
  window.addEventListener("pointerup", () => (drag = null));
  // dopo un trascinamento il rilascio non deve selezionare la categoria
  chipsEl.addEventListener(
    "click",
    (e) => {
      if (dragged) e.stopPropagation();
      dragged = false;
    },
    true,
  );

  // Rotella del mouse = scorrimento orizzontale sui chip
  chipsEl.addEventListener(
    "wheel",
    (e) => {
      if (
        !toolbar.classList.contains("is-expanded") &&
        Math.abs(e.deltaY) > Math.abs(e.deltaX)
      ) {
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
      state.src = "all";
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
      state.src = "all";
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
