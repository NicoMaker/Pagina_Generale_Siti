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

  // Menu mobile
  const openMenu = () => {
    menu.hidden = false;
    document.body.classList.add("is-locked");
    menuToggle.setAttribute("aria-expanded", "true");
    menu.querySelector(".mobile-menu__link")?.focus();
  };
  const closeMenu = () => {
    menu.hidden = true;
    document.body.classList.remove("is-locked");
    menuToggle.setAttribute("aria-expanded", "false");
  };
  menuToggle.addEventListener("click", openMenu);
  menu
    .querySelectorAll("[data-close-menu], .mobile-menu__link")
    .forEach((el) => el.addEventListener("click", closeMenu));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !menu.hidden) closeMenu();
  });
  window.matchMedia("(min-width: 901px)").addEventListener("change", (e) => {
    if (e.matches) closeMenu();
  });

  // Link attivo in base alla sezione visibile
  const links = document.querySelectorAll("[data-section]");
  const setActive = (id) => {
    links.forEach((l) => {
      const on = l.dataset.section === id;
      l.classList.toggle("is-active", on);
      if (on) l.setAttribute("aria-current", "true");
      else l.removeAttribute("aria-current");
    });
  };
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  ["home", "progetti", "contatti"].forEach((id) => {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  });
  setActive("home");
}
