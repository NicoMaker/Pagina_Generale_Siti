let state = "";
const stateKey = () => `${year()}-${nextDay()}-${natale()}`;
function render() {
  state = stateKey();
  const app = document.getElementById("app");
  app.innerHTML = `<adv-app>${DAY ? dayPage(DAY) : home()}</adv-app>`;
  if (!DAY)
    app
      .querySelectorAll(".tier")
      .forEach((e, t) => (e.style.clipPath = branchy(t)));
  if (DAY && isOpen(DAY)) showPicture(DAY);
  misuraBarra();
  tick();
}

function tick() {
  document.querySelectorAll("[data-cd]").forEach((el) => {
    const v = left(+el.dataset.cd);
    el.querySelectorAll("b").forEach((b, i) => (b.textContent = p2(v[i])));
  });
}


// lo spazio sopra la pagina segue l'altezza della barra (una o più righe)
function misuraBarra() {
  const n = document.querySelector("adv-nav");
  if (n) document.body.style.setProperty("--barra", n.offsetHeight + "px");
}
addEventListener("resize", misuraBarra);
