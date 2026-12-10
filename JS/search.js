// ==========================================================
// Ricerca: campo nella hero, campo nel catalogo, scorciatoie
// ==========================================================

export function initSearch(catalog) {
  const heroInput = document.getElementById("searchInput");
  const input = document.getElementById("catalogSearch");
  const section = document.getElementById("progetti");

  input.value = catalog.state.query;

  let timer;
  input.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => catalog.setQuery(input.value), 120);
  });

  // Porta il cursore nella barra del catalogo (che resta fissa in alto)
  function focusCatalogSearch() {
    section.scrollIntoView({ behavior: "smooth" });
    input.focus({ preventScroll: true });
    const end = input.value.length;
    input.setSelectionRange(end, end);
  }

  // Dalla hero: appena si scrive, il testo passa nel catalogo
  heroInput.addEventListener("input", () => {
    input.value = heroInput.value;
    heroInput.value = "";
    catalog.setQuery(input.value);
    focusCatalogSearch();
  });
  heroInput
    .closest("label")
    ?.addEventListener("submit", (e) => e.preventDefault());

  document
    .querySelectorAll("[data-focus-search]")
    .forEach((btn) => btn.addEventListener("click", focusCatalogSearch));

  document.querySelectorAll("[data-reset]").forEach((btn) =>
    btn.addEventListener("click", () => {
      input.value = "";
      catalog.reset();
    }),
  );

  // Scorciatoie: "/" o Ctrl/Cmd+K per cercare, Esc per svuotare
  document.addEventListener("keydown", (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(
      document.activeElement?.tagName,
    );
    if (
      (e.key === "/" && !typing) ||
      ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")
    ) {
      e.preventDefault();
      focusCatalogSearch();
    }
    if (e.key === "Escape" && document.activeElement === input && input.value) {
      input.value = "";
      catalog.setQuery("");
    }
  });

  // Invio = apre il primo risultato
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    clearTimeout(timer);
    catalog.setQuery(input.value);
    const first = document.querySelector("#catalogView [data-open]");
    if (first && input.value.trim()) {
      catalog.openProject(first.dataset.open);
      window.open(first.href, "_blank", "noopener");
    }
  });
}
