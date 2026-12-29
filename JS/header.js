// ==========================================================
// Header: stato allo scroll, menu mobile, link attivo, torna su
// ==========================================================

export function initHeader() {
  const header = document.getElementById("header");
  const toTop = document.getElementById("toTop");
  const menu = document.getElementById("mobileMenu");
  const menuToggle = document.getElementById("menuToggle");

  // Bordo header + pulsante "torna su"
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 8);
    toTop.classList.toggle("is-visible", y > 700);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  toTop.addEventListener("click", () => window.scrollTo({ top: 0 }));

  // Menu mobile: il pannello scende dall'alto e risale quando si chiude.
  // "hidden" si toglie prima dell'apertura e si rimette solo a fine
  // animazione, così anche la chiusura si vede.
  const panel = menu.querySelector(".mobile-menu__panel");
  const isOpen = () => menu.classList.contains("is-open");
  let hideTimer;

  const openMenu = () => {
    clearTimeout(hideTimer);
    menu.hidden = false;
    void menu.offsetWidth; // fa partire la transizione dal punto iniziale
    menu.classList.add("is-open");
    document.body.classList.add("is-locked");
    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Chiudi menu");
    menu.querySelector(".mobile-menu__link")?.focus({ preventScroll: true });
  };
  const closeMenu = ({ instant = false, returnFocus = false } = {}) => {
    if (!isOpen()) return;
    menu.classList.remove("is-open");
    document.body.classList.remove("is-locked");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Apri menu");
    if (returnFocus) menuToggle.focus({ preventScroll: true });
    clearTimeout(hideTimer);
    const hide = () => {
      if (!isOpen()) menu.hidden = true;
    };
    if (instant) return hide();
    // a fine corsa del pannello (con una rete di sicurezza)
    const onEnd = (e) => {
      if (e.target !== panel || e.propertyName !== "clip-path") return;
      panel.removeEventListener("transitionend", onEnd);
      clearTimeout(hideTimer);
      hide();
    };
    panel.addEventListener("transitionend", onEnd);
    hideTimer = setTimeout(() => {
      panel.removeEventListener("transitionend", onEnd);
      hide();
    }, 800);
  };

  menuToggle.addEventListener("click", () =>
    isOpen() ? closeMenu() : openMenu(),
  );
  menu
    .querySelectorAll("[data-close-menu], .mobile-menu__link")
    .forEach((el) => el.addEventListener("click", () => closeMenu()));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen()) closeMenu({ returnFocus: true });
  });
  // passando al layout desktop il menu mobile non deve restare aperto
  window
    .matchMedia("(min-width: 1001px)")
    .addEventListener(
      "change",
      (e) => e.matches && closeMenu({ instant: true }),
    );
  // Link attivo + sezione nell'URL (#home, #progetti, #contatti), come nel portfolio
  const ids = ["home", "progetti", "contatti"];
  const links = document.querySelectorAll("[data-section]");
  let started = false; // finché non siamo alla sezione di partenza non toccare l'URL
  const setActive = (id) => {
    links.forEach((l) => {
      const on = l.dataset.section === id;
      l.classList.toggle("is-active", on);
      if (on) l.setAttribute("aria-current", "true");
      else l.removeAttribute("aria-current");
    });
    if (started && location.hash !== `#${id}`)
      history.replaceState(null, "", `#${id}`);
  };
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  ids.forEach((id) => {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  });

  // Avvio: se l'URL ha una sezione valida parti da lì, altrimenti da Home.
  // Si chiama a catalogo pronto, sotto l'intro, perché l'altezza della pagina è definitiva.
  return {
    start() {
      const wanted = location.hash.slice(1);
      const id = ids.includes(wanted) ? wanted : "home";
      const target = document.getElementById(id);
      if (id === "home" || !target) scrollTo({ top: 0, behavior: "instant" });
      else target.scrollIntoView({ behavior: "instant" });
      started = true;
      setActive(id);
    },
  };
}
