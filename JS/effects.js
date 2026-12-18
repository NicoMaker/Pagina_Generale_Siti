// ==========================================================
// Effetti: barra di avanzamento e comparsa allo scorrimento
// ==========================================================

export function initEffects() {
  // Barra in alto che segue lo scorrimento della pagina
  const bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.prepend(bar);

  let ticking = false;
  const update = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty("--p", max > 0 ? Math.min(scrollY / max, 1) : 0);
    ticking = false;
  };
  addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  addEventListener("resize", update);
  update();

  // Le parti statiche compaiono (con un piccolo ritardo a cascata)
  if (!("IntersectionObserver" in window)) return;
  const targets = document.querySelectorAll(
    ".section-head, .toolbar, .recent, .contact-card, .socials, .hero__panel",
  );
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        io.unobserve(e.target);
      }),
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
  );
  targets.forEach((el, i) => {
    el.classList.add("reveal");
    el.style.setProperty("--d", `${(i % 3) * 90}ms`);
    io.observe(el);
  });
}
