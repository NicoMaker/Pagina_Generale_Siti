// Avviso a comparsa quando si prova ad aprire una casella futura
let toastTimer;
function toast(n) {
  document.querySelector(".toast")?.remove();
  const t = document.createElement("div");
  t.className = "toast";
  t.setAttribute("role", "status");
  t.textContent = `🔒 La casella ${n} si apre il ${n} dicembre a mezzanotte`;
  document.body.append(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.remove(), 3500);
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-closed]");
  if (el) {
    e.preventDefault();
    toast(+el.dataset.closed);
  }
});
