// ==========================================================
// Catalogo: chip, griglia categorie, elenco progetti, preferiti
// ==========================================================
import { escapeHtml, highlight, normalize, tokenize, toast } from "./utils.js";
import { storage } from "./storage.js";

const FAV = "fav";
const MAX_RECENT = 5; // quanti "Aperti di recente" mostrare al massimo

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
  const selectAllBtn = document.getElementById("selectAllCats");
  const selectedInfo = document.getElementById("selectedInfo");
  const toolbar = document.getElementById("toolbar");
  const sourceEl = document.getElementById("sourceFilter");
  const searchInput = document.getElementById("catalogSearch");
  const expandBtn = document.getElementById("expandCats");
  const catFilter = document.getElementById("catFilter");
  const catNone = document.getElementById("catNone");

  // riga di spiegazione sotto lo stato della ricerca
  const helpEl = document.createElement("p");
  helpEl.className = "search-help";
  statusEl.after(helpEl);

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
    // Pagina aperta senza filtri nell'indirizzo: si riprende la selezione salvata
    if (!location.search)
      storage
        .cats()
        .filter((k) => catByKey.has(k))
        .forEach((k) => state.cats.add(k));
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

    const focused = chipsEl.contains(document.activeElement)
      ? document.activeElement.dataset
      : null;
    chipsEl.innerHTML =
      chip(
        "data-all",
        "fas fa-grip",
        "Tutte",
        base.length,
        state.cats.size === 0,
      ) +
      chip(
        "data-favtoggle",
        "fas fa-star",
        "Preferiti",
        favoritesIn(bySource(projects)).length,
        state.fav,
        "chip--fav",
      ) +
      categories
        // nei preferiti (o con un filtro) restano solo le categorie che hanno qualcosa
        .filter((c) => counts.has(c.key) || state.cats.has(c.key))
        .map((c) =>
          chip(
            `data-cat="${escapeHtml(c.key)}"`,
            `fas ${c.icon}`,
            c.name,
            counts.get(c.key) || 0,
            state.cats.has(c.key),
          ),
        )
        .join("");
    filterChips();
    if (focused) {
      const sel = focused.cat
        ? `[data-cat="${CSS.escape(focused.cat)}"]`
        : "favtoggle" in focused
          ? "[data-favtoggle]"
          : "[data-all]";
      chipsEl.querySelector(sel)?.focus({ preventScroll: true });
    }

    const all = state.fav ? favoritesIn(projects) : projects;
    const ext = all.filter((p) => p.external).length;
    const totals = { all: all.length, site: all.length - ext, ext };
    sourceEl.querySelectorAll("[data-src]").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.dataset.src === state.src);
      btn.querySelector("small").textContent = totals[btn.dataset.src];
    });

    const allPicked = state.cats.size === categories.length;
    clearBtn.hidden = !(state.cats.size || state.fav || state.src !== "all");
    selectAllBtn.hidden =
      allPicked ||
      (state.fav && [...counts.keys()].every((k) => state.cats.has(k)));
    selectedInfo.textContent = allPicked
      ? "tutte selezionate"
      : state.cats.size
        ? `${state.cats.size} ${state.cats.size === 1 ? "selezionata" : "selezionate"}`
        : "tutte";

    const names = [...state.cats].map((k) => catByKey.get(k).name);
    const scope = names.length
      ? names.join(", ")
      : state.fav
        ? counts.size === 1
          ? catByKey.get([...counts.keys()][0]).name
          : `${counts.size} categorie`
        : "tutte le categorie";
    searchInput.placeholder = `Scrivi il nome di un progetto… cerca ${state.fav ? "nei preferiti di" : "in"} ${scope}`;
  }

  function filterChips() {
    const q = normalize(catFilter.value.trim());
    let found = 0;
    chipsEl.querySelectorAll(".chip[data-cat]").forEach((chip) => {
      const name = normalize(catByKey.get(chip.dataset.cat).name);
      chip.hidden = q !== "" && !name.includes(q);
      if (!chip.hidden) found++;
    });
    toolbar.classList.toggle("is-finding", q !== "");
    catNone.hidden = q === "" || found > 0;
  }

  // ---------- Card ----------
  function favButton(p) {
    const fav = storage.isFavorite(p.id);
    const label = `${fav ? "Rimuovi dai preferiti" : "Aggiungi ai preferiti"}: ${escapeHtml(p.name)}`;
    return `<button type="button" class="mini-btn ${fav ? "is-fav" : ""}" data-fav="${escapeHtml(p.id)}"
      aria-pressed="${fav}" aria-label="${label}" title="${fav ? "Rimuovi dai preferiti" : "Aggiungi ai preferiti"}">
      <i class="${fav ? "fas" : "far"} fa-star"></i></button>`;
  }

  function categoryCard(c, i) {
    const items = bySource(c.projects);
    const list = items
      .map(
        (
          p,
        ) => `<li><a href="${escapeHtml(p.link)}" target="_blank" rel="noopener"
          data-open="${escapeHtml(p.id)}">${escapeHtml(p.name)}
            <small class="${p.external ? "is-ext" : "is-site"}">${escapeHtml(p.folder || "esterno")}</small></a>
          ${favButton(p)}</li>`,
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

  // "Dove si trova": Categoria › cartelle del progetto, oppure sito esterno
  function whereLine(p, tokens) {
    let parts;
    if (p.external) parts = [p.catName, "sito esterno", hostOf(p.link)];
    else {
      const dirs = p.link.split("/").slice(0, -1);
      parts = dirs.map((d) => d.replace(/_/g, " "));
    }
    return `<span class="proj-card__where"><b>Si trova in:</b> ${parts
      .map((t) => highlight(t, tokens))
      .join(" › ")}</span>`;
  }

  function projectCard(p, i, tokens, showCategory) {
    const fav = storage.isFavorite(p.id);
    const where = p.external
      ? `<span class="badge badge--ext" title="${escapeHtml(p.link)}"><i class="fas fa-globe"></i> esterno</span>`
      : `<span class="badge badge--site" title="${escapeHtml(p.link)}"><i class="fas fa-folder"></i> ${escapeHtml(p.folder)}</span>`;
    const cat = showCategory ? `<span>${escapeHtml(p.catName)}</span>` : "";
    return `
      <article class="proj-card" style="--h:${p.hue}; animation-delay:${Math.min(i * 20, 400)}ms">
        <span class="tile"><i class="fas ${p.icon}"></i></span>
        <a class="proj-card__link" href="${escapeHtml(p.link)}" target="_blank" rel="noopener"
          data-open="${escapeHtml(p.id)}">
          <span class="proj-card__name">${highlight(p.name, tokens)}</span>
          <span class="proj-card__meta">${cat}${where}</span>
          ${whereLine(p, tokens)}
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

  // cartelle (e siti esterni) che contengono i progetti di una categoria
  function categoryPlace(items, tokens) {
    const places = new Set(
      items.map((p) =>
        p.external
          ? "siti esterni"
          : p.folder.replace(/\//g, " › ").replace(/_/g, " "),
      ),
    );
    return [...places].map((t) => highlight(t, tokens)).join(", ");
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
          <div class="proj-group" id="grp-${escapeHtml(key)}">
            <h3 class="proj-group__title" style="--h:${c.hue}">
              <span class="tile"><i class="fas ${c.icon}"></i></span>
              ${escapeHtml(c.name)} <small>${items.length}</small>
            </h3>
            <p class="proj-group__where"><b>Si trova in:</b> ${categoryPlace(items, tokens)}</p>
            <div class="proj-grid">${items.map((p) => projectCard(p, i++, tokens, showCategory)).join("")}</div>
          </div>`;
      })
      .join("");
  }

  // ---------- Recenti ----------
  const hostOf = (url) => {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return url;
    }
  };
  // "Site/Animals/Gatto/index.html" -> "Site/Animals/Gatto"
  const pathOf = (link) => link.replace(/\/[^/]*\.html?$/i, "");
  function renderRecent() {
    // solo ciò che rientra in quello che si sta guardando
    // (categorie scelte, preferiti, cartella Site / esterni)
    const visible = new Set(pool().map((p) => p.id));
    const items = storage
      .recent()
      .map((id) => byId.get(id))
      .filter(
        (p) =>
          p &&
          visible.has(p.id) &&
          (!state.cats.size || state.cats.has(p.catKey)),
      )
      .slice(0, MAX_RECENT);
    recentBlock.hidden = items.length === 0;
    recentList.innerHTML = items
      .map((p) => {
        const where = p.external
          ? `<small class="recent__where is-ext"><i class="fas fa-globe"></i> Esterno · ${escapeHtml(hostOf(p.link))}</small>`
          : `<small class="recent__where is-site"><i class="fas fa-folder"></i> ${escapeHtml(pathOf(p.link))}</small>`;
        return `
        <a class="recent__item" href="${escapeHtml(p.link)}" target="_blank" rel="noopener"
          title="${escapeHtml(p.link)}" data-open="${escapeHtml(p.id)}">
          <i class="fas ${p.icon}"></i>
          <span class="recent__text">
            <span class="recent__name">${escapeHtml(p.name)}</span>
            ${where}
          </span>
        </a>`;
      })
      .join("");
  }

  // ---------- Vista principale ----------
  // "1 progetto in 1 categoria", "5 progetti in 3 categorie"
  function countLabel(list) {
    const n = new Set(list.map((p) => p.catKey)).size;
    return `${list.length} ${list.length === 1 ? "progetto" : "progetti"} in ${n} ${n === 1 ? "categoria" : "categorie"}`;
  }

  // Preferiti: si scelgono le categorie direttamente qui, una o più
  function favHead(scope, tokens) {
    const found = pool().filter((p) =>
      tokens.every((t) => p.search.includes(t)),
    );
    const count = (k) => found.filter((p) => p.catKey === k).length;
    // categorie con preferiti, più quelle già scelte (anche se vuote)
    const list = categories.filter(
      (c) => count(c.key) || state.cats.has(c.key),
    );
    const max = Math.max(1, ...list.map((c) => count(c.key)));
    const tag = (attr, hue, icon, name, n, pressed, share) =>
      `<button type="button" class="cat-tag" ${attr} aria-pressed="${pressed}" style="--h:${hue}; --p:${share}%"><span class="cat-tag__icon"><i class="fas ${icon}" aria-hidden="true"></i></span><span class="cat-tag__name">${escapeHtml(name)}</span><small>${n}</small></button>`;
    const tags =
      tag(
        "data-all",
        170,
        "fa-grip",
        "Tutte",
        found.length,
        !state.cats.size,
        100,
      ) +
      list
        .map((c) =>
          tag(
            `data-pick="${escapeHtml(c.key)}"`,
            c.hue,
            state.cats.has(c.key) ? "fa-check" : c.icon,
            c.name,
            count(c.key),
            state.cats.has(c.key),
            Math.round((count(c.key) / max) * 100),
          ),
        )
        .join("");
    const picked = state.cats.size
      ? ` · ${state.cats.size} ${state.cats.size === 1 ? "categoria scelta" : "categorie scelte"}`
      : "";
    return `
      <div class="cat-head" style="--h:170">
        <span class="tile"><i class="fas fa-star"></i></span>
        <div class="cat-head__text">
          <h3>I tuoi preferiti</h3>
          <p>${countLabel(scope)}${picked}</p>
        </div>
        <button type="button" class="btn btn--ghost" data-favtoggle>
          <i class="fas fa-arrow-left"></i> Esci dai preferiti
        </button>
        <div class="cat-head__tags" role="group" aria-label="Categorie dei preferiti">${tags}</div>
      </div>`;
  }

  function selectionHead(scope, searching) {
    // durante la ricerca contano solo le categorie che hanno risultati
    const keys =
      state.cats.size && !searching
        ? [...state.cats]
        : [...new Set(scope.map((p) => p.catKey))];
    // con una sola categoria rimasta (scelta o per via della ricerca) si mostra il suo nome
    const first = keys.length === 1 ? catByKey.get(keys[0]) : null;
    const title = first ? first.name : `${keys.length} categorie`;
    const icon = first ? first.icon : "fa-layer-group";
    const max = Math.max(
      1,
      ...keys.map((k) => scope.filter((p) => p.catKey === k).length),
    );
    const tags = keys
      .map((k) => catByKey.get(k))
      .map((c) => {
        const n = scope.filter((p) => p.catKey === c.key).length;
        const share = Math.round((n / max) * 100);
        return `<button type="button" class="cat-tag" data-goto="grp-${escapeHtml(c.key)}" style="--h:${c.hue}; --p:${share}%" title="Vai a ${escapeHtml(c.name)}"><span class="cat-tag__icon"><i class="fas ${c.icon}" aria-hidden="true"></i></span><span class="cat-tag__name">${escapeHtml(c.name)}</span><small>${n}</small></button>`;
      })
      .join("");
    const hasSelection = state.cats.size > 0;
    return `
      <div class="cat-head" style="--h:${first ? first.hue : 170}">
        <span class="tile"><i class="fas ${icon}"></i></span>
        <div class="cat-head__text">
          <h3>${escapeHtml(title)}</h3>
          <p>${countLabel(scope)}</p>
        </div>
        ${
          hasSelection
            ? `<button type="button" class="btn btn--ghost" data-clear>
          <i class="fas fa-arrow-left"></i> Tutte le categorie
        </button>`
            : ""
        }
        <div class="cat-head__tags">${tags}</div>
      </div>`;
  }

  function render() {
    const tokens = tokenize(state.query);
    let scope = pool();
    if (state.cats.size) scope = scope.filter((p) => state.cats.has(p.catKey));
    if (tokens.length)
      scope = scope.filter((p) => tokens.every((t) => p.search.includes(t)));

    const nCats = new Set(scope.map((p) => p.catKey)).size;
    const cats = `${nCats} ${nCats === 1 ? "categoria" : "categorie"}`;
    let html = "";
    let status = "";

    // Sempre divisi per categoria: con "Tutte" una sezione per ogni categoria
    const head = state.fav
      ? favHead(scope, tokens)
      : selectionHead(scope, tokens.length > 0);
    html = head + groupedProjects(scope, tokens, state.fav || nCats > 1);
    if (tokens.length)
      status = `${scope.length} ${scope.length === 1 ? "risultato" : "risultati"} per “${state.query.trim()}” in ${cats}`;
    else if (state.fav)
      status = `${scope.length} ${scope.length === 1 ? "preferito" : "preferiti"} · ${cats}`;
    else
      status = `${scope.length} ${scope.length === 1 ? "progetto" : "progetti"} · ${cats}`;

    emptyText.textContent = state.fav
      ? "Nessun preferito qui: tocca la stella su un progetto per salvarlo, oppure cambia le categorie scelte."
      : "Prova con un'altra parola o aggiungi altre categorie.";
    // nei preferiti la scelta delle categorie resta anche senza risultati
    const focusedPick = viewEl.contains(document.activeElement)
      ? document.activeElement.dataset.pick
      : undefined;
    viewEl.innerHTML = scope.length ? html : state.fav ? head : "";
    if (focusedPick)
      viewEl
        .querySelector(`[data-pick="${CSS.escape(focusedPick)}"]`)
        ?.focus({ preventScroll: true });
    emptyEl.hidden = scope.length > 0;
    statusEl.textContent = status;
    helpEl.textContent = tokens.length
      ? "Sotto ogni risultato vedi dove si trova il progetto. Invio apre il primo, Esc svuota la ricerca."
      : "Scrivi il nome di un progetto, una categoria o una cartella (es. “math euclide”). Con più parole devono esserci tutte.";
    renderChips();
    renderRecent();
    writeUrl();
    storage.setCats(state.cats); // memorizzata: la home e i progetti restano allineati
    listeners.forEach((fn) => fn({ ...state, cats: [...state.cats] }));
  }

  // ---------- Eventi ----------
  function openProject(id) {
    storage.addRecent(id);
    // aggiorna i recenti dopo l'apertura, senza disturbare il click
    setTimeout(renderRecent, 300);
  }

  section.addEventListener("click", async (e) => {
    // tag nella testata: scorre alla sezione di quella categoria
    const goto = e.target.closest("[data-goto]");
    if (goto) {
      document
        .getElementById(goto.dataset.goto)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    // categorie dentro i preferiti
    const pick = e.target.closest("[data-pick]");
    if (pick) {
      api.toggleCategory(pick.dataset.pick);
      return;
    }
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
    if (e.target.closest("#selectAllCats")) {
      api.selectAll();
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
    if (e.target.closest("#expandCats")) {
      const open = toolbar.classList.toggle("is-expanded");
      expandBtn.setAttribute("aria-expanded", open);
      expandBtn.querySelector("span").textContent = open
        ? "Mostra meno"
        : "Tutte le categorie";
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

  // ---------- Trova categoria: filtra i chip, Invio sceglie la prima ----------
  catFilter.addEventListener("input", filterChips);
  catFilter.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      catFilter.value = "";
      filterChips();
    }
    if (e.key !== "Enter") return;
    const first = chipsEl.querySelector(".chip[data-cat]:not([hidden])");
    if (!first || !catFilter.value.trim()) return;
    catFilter.value = "";
    api.toggleCategory(first.dataset.cat);
  });

  // ---------- Frecce ----------
  // Tastiera: ← → ↑ ↓ spostano tra le categorie, Invio o Spazio selezionano
  const shown = () =>
    [...chipsEl.querySelectorAll(".chip")].filter((c) => c.offsetParent);
  chipsEl.addEventListener("keydown", (e) => {
    const list = shown();
    const i = list.indexOf(document.activeElement);
    if (i < 0) return;
    const here = list[i];
    let next;
    if (e.key === "ArrowRight") next = list[(i + 1) % list.length];
    else if (e.key === "ArrowLeft")
      next = list[(i - 1 + list.length) % list.length];
    else if (e.key === "Home") next = list[0];
    else if (e.key === "End") next = list.at(-1);
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      // la categoria più vicina nella riga sotto o sopra
      const down = e.key === "ArrowDown";
      const rows = list.filter((c) =>
        down ? c.offsetTop > here.offsetTop : c.offsetTop < here.offsetTop,
      );
      if (rows.length) {
        const top = (down ? Math.min : Math.max)(
          ...rows.map((c) => c.offsetTop),
        );
        const mid = (c) => c.offsetLeft + c.offsetWidth / 2;
        next = rows
          .filter((c) => c.offsetTop === top)
          .sort(
            (a, b) =>
              Math.abs(mid(a) - mid(here)) - Math.abs(mid(b) - mid(here)),
          )[0];
      }
    } else return;
    e.preventDefault();
    next?.focus();
  });
  // dalla casella "Trova una categoria" la freccia giù entra nell'elenco
  catFilter.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowDown") return;
    e.preventDefault();
    (shown().find((c) => c.dataset.cat) || shown()[0])?.focus();
  });

  // ---------- API ----------
  const api = {
    refresh: render,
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
    // seleziona tutte le categorie in un colpo solo
    selectAll() {
      state.cats = new Set(
        state.fav ? pool().map((p) => p.catKey) : categories.map((c) => c.key),
      );
      render();
    },
    // seleziona/deseleziona tutte (usato dal bottone nella home)
    toggleAll() {
      if (state.cats.size === categories.length) state.cats.clear();
      else state.cats = new Set(categories.map((c) => c.key));
      render();
    },
    isSelected(key) {
      return state.cats.has(key);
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
