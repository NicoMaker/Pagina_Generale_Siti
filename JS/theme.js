// ==========================================================
// Tema chiaro / scuro (segue il sistema finché non scegli tu)
// ==========================================================
const KEY = "pgs-theme";
const root = document.documentElement;

function apply(theme) {
  root.dataset.theme = theme;
  const favicon = document.getElementById("theme-favicon");
  if (favicon) {
    favicon.href =
      theme === "dark" ? "Icons/Logo_chiaro.jpg" : "Icons/Logo Scuro.jpg";
  }
  document.querySelectorAll("[data-theme-icon]").forEach((icon) => {
    icon.className = theme === "dark" ? "fas fa-sun" : "fas fa-moon";
  });
  const label =
    theme === "dark" ? "Passa al tema chiaro" : "Passa al tema scuro";
  const state = document.querySelector(".theme-switch small");
  if (state) state.textContent = theme === "dark" ? "Scuro" : "Chiaro";
  document
    .querySelectorAll("#themeToggle, #themeToggleMobile")
    .forEach((btn) => {
      btn.setAttribute("aria-label", label);
      btn.title = label;
    });
}

export function initTheme() {
  apply(root.dataset.theme === "dark" ? "dark" : "light");

  const toggle = () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    // dissolvenza tra i due temi, dove il browser la supporta
    if (document.startViewTransition)
      document.startViewTransition(() => apply(next));
    else apply(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* ignorato */
    }
  };

  document.getElementById("themeToggle")?.addEventListener("click", toggle);
  document
    .getElementById("themeToggleMobile")
    ?.addEventListener("click", toggle);

  // Se l'utente non ha scelto, segui i cambi del sistema
  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", (e) => {
      let saved = null;
      try {
        saved = localStorage.getItem(KEY);
      } catch {
        /* ignorato */
      }
      if (!saved) apply(e.matches ? "dark" : "light");
    });
}
