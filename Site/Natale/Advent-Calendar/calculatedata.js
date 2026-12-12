/* Calendario dell'Avvento: ogni casella si apre alla mezzanotte (ora italiana) del suo giorno di dicembre. */
const MEDIA = [
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSCB80GQCF_MFIekmIUw74ZDEGJOtp235SN2A&usqp=CAU",
  "https://bottegaludica.it/cdn/shop/products/pacco.png?v=1596548564",
  "Img/giorni/15dffaecac722d70.jpg",
  "Img/giorni/61fbce0ea36bc3c8.png",
  "Img/giorni/a2fa994dec1c8e15.jpg",
  "Img/giorni/82c9b4f89ae5d00d.jpg",
  "https://tse2.mm.bing.net/th/id/OIP.h7fYBcGA5cD3sexN1VGcrwHaE1?cb=ucfimg2&ucfimg=1&rs=1&pid=ImgDetMain&o=7&rm=3",
  "https://i.pinimg.com/236x/56/fb/07/56fb0721181aeaaed862466bcfc1e719.jpg",
  "https://images.eprice.it/nobrand/0/lightbox/213/214245213/E5AC98F1-8F73-4511-9312-ACF22919959D.jpg",
  "https://static.sky.it/images/skytg24/it/lifestyle/2020/12/15/albero-natale-addobbi-2020/09_albero-natale.jpg.transform/hero-mobile/ce4125f28fdda1c4ce38e08fba87b4fa7a071659/img.jpg",
  "https://staticfanpage.akamaized.net/wp-content/uploads/sites/6/2019/12/Immagini-natale-gratis-whatsapp-2.gif",
  "https://zenone.eu/wp-content/uploads/2021/11/decorazioni-natalizie-naturali-artigianali-191-1200x799-1.jpg",
  "Img/giorni/cc45bd428f02f5ec.jpg",
  "https://www.papolab.com/media/Blog/fatti-in-casa-a-natale.jpg",
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQCvJLQCzu3JWEmJA5tMTgNf372LFBFvUnhVw&usqp=CAU",
  "https://i.pinimg.com/originals/00/06/7d/00067d85ac9d696e8a4a0ebd30c87672.gif",
  "https://media.gettyimages.com/id/183250304/it/foto/decorazione-natalizia.jpg?s=612x612&w=gi&k=20&c=Wa7iPy2COVQXtLTpJaRgZ6J2A28mVV7bMDyQAdSyqkE=",
  "https://cdnm.westwing.com/image/upload/v1/contenthub/app/uploads/it/2020/10/18144445/sfondi-natalizi-per-telefono-5.jpg",
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSBegF4aEQT0zP9oV3RNI3zTihNvwMZD4B3pA&usqp=CAU",
  "https://i.pinimg.com/originals/25/9c/b6/259cb61b17d7f33ae389c38e744f8a95.gif",
  "Img/giorni/fe172863a0b5b679.jpg",
  "https://i.pinimg.com/originals/79/4d/c7/794dc781fac63ab4d0788544d09a28d0.gif",
  "https://i.pinimg.com/originals/78/b9/d0/78b9d0566062f37a1b308cb5ababdc20.jpg",
  "https://i.pinimg.com/originals/7d/ea/95/7dea95bd12faaed5c6d30d95da5801d3.gif",
  "https://media.tenor.com/vG9flBcY818AAAAC/renne-babbo-natale.gif",
];

const BASE = document.body.dataset.day ? "../" : "";
const DAY = Number(document.body.dataset.day || 0);
let skew = 0; // differenza fra l'orologio del server e quello del dispositivo
const now = () => Date.now() + skew;
const year = () => new Date(now() + 36e5).getUTCFullYear();
// mezzanotte italiana (a dicembre UTC+1)
const opensAt = (n) => Date.UTC(year(), 11, n) - 36e5;
const isOpen = (n) => now() >= opensAt(n);
const nextDay = () => {
  for (let n = 1; n <= 25; n++) if (!isOpen(n)) return n;
  return 0;
};
const href = (n) => `${BASE}Giorni/${n}.html`;
const p2 = (v) => String(v).padStart(2, "0");

// Usa l'ora del server (se il sito è online): cambiare la data del dispositivo non serve.
async function syncClock() {
  if (!location.protocol.startsWith("http")) return;
  try {
    const c = new AbortController();
    setTimeout(() => c.abort(), 3000);
    const r = await fetch(location.href, {
      method: "HEAD",
      cache: "no-store",
      signal: c.signal,
    });
    const t = Date.parse(r.headers.get("date"));
    if (t) skew = t - Date.now();
  } catch {
    /* offline: resta l'ora del dispositivo */
  }
}

const left = (n) => {
  const s = Math.max(0, Math.ceil((opensAt(n) - now()) / 1000));
  return [
    Math.floor(s / 86400),
    Math.floor((s % 86400) / 3600),
    Math.floor((s % 3600) / 60),
    s % 60,
  ];
};
const countdown = (n) =>
  `<div class="cdw" data-cd="${n}">${["giorni", "ore", "min", "sec"].map((k) => `<div class="cdb"><b>00</b><small>${k}</small></div>`).join("")}</div>`;

const ornament = (n) => {
  const open = isOpen(n);
  const cls = `day b${n % 3} ${open ? "ready" : "wait locked"}${n === nextDay() ? " next" : ""}`;
  return open
    ? `<a class="${cls}" href="${href(n)}" title="${n} dicembre · aperta">${n}</a>`
    : `<a class="${cls}" role="link" aria-disabled="true" data-closed="${n}" title="${n} dicembre · chiusa">${n}</a>`;
};

// striscia con i numeri da 1 a 25 (come in AoC): verdi = aperte, spente = chiuse, oro = giorno corrente
const chips = (cur) =>
  Array.from({ length: 25 }, (_, i) => i + 1)
    .map((i) =>
      isOpen(i)
        ? `<a class="chip2 ready ${i === cur ? "cur" : ""}" href="${href(i)}" title="${i} dicembre · aperta">${i}</a>`
        : `<a class="chip2 locked" aria-disabled="true" data-closed="${i}" title="${i} dicembre · chiusa">${i}</a>`,
    )
    .join("");
// ultimo giorno aperto (0 se il calendario non è ancora iniziato)
const lastOpen = () => (nextDay() ? nextDay() - 1 : 25);
const homeBar = () => {
  const r = lastOpen();
  return `<aoc-nav><div class="bar nav"><span class="note mid">${r ? `${r}/25 apert${r === 1 ? "a" : "e"}` : "Si parte il 1° dicembre"}</span></div><div class="strip" role="group" aria-label="Giorni 1–25">${chips(r)}</div></aoc-nav>`;
};

function home() {
  const nx = nextDay(),
    ready = nx ? nx - 1 : 25;
  let n = 1,
    h = `${homeBar()}<h1>🎄 Calendario dell'Avvento ${year()}</h1>
  <p class="sub">${ready ? `Tocca un giorno · ${ready} apert${ready === 1 ? "o" : "i"}, ${25 - ready} in arrivo` : "Il calendario si apre il 1° dicembre"}</p>
  ${nx ? `<div class="next-w"><p class="note">Prossima casella: ${nx} dicembre</p>${countdown(nx)}</div>` : `<p class="sub">🎅 Tutte le caselle sono aperte. Buon Natale!</p>`}
  <div class="xtree"><div class="star">⭐</div>`;
  TREE_TIERS.forEach((rows, t) => {
    h += `<div class="tier t${t}"><aoc-decor t="${t}"></aoc-decor>`;
    for (const c of rows) {
      h += '<div class="row">';
      for (let i = 0; i < c; i++, n++) h += ornament(n);
      h += "</div>";
    }
    h += "</div>";
  });
  return (
    h +
    `<div class="trunk"></div><div class="gifts"><span>🎁</span><span>🎄</span><span>🎁</span></div><span class="santa-w">🎅<em>Ho ho ho!</em></span><span class="side l1">⛄</span><span class="rudolph">🦌<b></b></span><span class="side l2">🔔</span><span class="side r1">🦌</span><span class="side r2">🧦</span><span class="side l3">🍬</span><span class="side r3">❄️</span></div>
  <p class="merry">Merry Christmas! 🎄<br>© ${year()} Calendario dell'Avvento</p>`
  );
}

const arrow = (n, cls, sym, label) =>
  n >= 1 && n <= 25 && isOpen(n)
    ? `<a class="back ${cls}" href="${href(n)}" aria-label="${label}">${sym}</a>`
    : `<a class="back ${cls} off" aria-disabled="true"${n >= 1 && n <= 25 ? ` data-closed="${n}"` : ""}>${sym}</a>`;
const bar = (d, mid = "") =>
  `${arrow(d - 1, "prev", "‹", "Giorno precedente")}<aoc-home><a class="back" href="${BASE}index.html">🏠 Home</a></aoc-home>${mid}${arrow(d + 1, "next", "›", "Giorno successivo")}`;

function dayPage(d) {
  const open = isOpen(d);
  const strip = chips(d);
  const body = open
    ? `<div class="card gift-card${d === 25 ? " xmas" : ""}">
        <span class="stt ready">✅ Casella aperta</span>
        <div class="daybadge"><b>${d}</b><small>dicembre</small></div>
        <h2>${d === 25 ? "Buon Natale! 🎅" : "La sorpresa di oggi"}</h2>
        <figure class="frame"></figure>
        <div class="prog" role="progressbar" aria-valuemin="1" aria-valuemax="25" aria-valuenow="${d}" aria-label="Avanzamento verso Natale"><i style="width:${(d / 25) * 100}%"></i></div>
        <p class="note">${d === 25 ? "Tutte le caselle sono aperte ✨" : `Giorno ${d} di 25 · mancano ${25 - d} giorn${25 - d === 1 ? "o" : "i"} a Natale`}</p>
      </div>`
    : `<div class="card locked-page"><span class="stt wait">⏳ Casella chiusa</span><div class="santa big">🎅</div><h2>Non è ancora il momento!</h2><p>La casella ${d} si apre il ${d} dicembre ${year()} a mezzanotte.</p>${countdown(d)}</div>`;
  return `<aoc-nav><div class="bar nav">${bar(d, `<span class="note mid">${d}/25</span>`)}</div><div class="strip">${strip}</div></aoc-nav>${body}<aoc-foot><div class="bar foot">${bar(d)}</div></aoc-foot>`;
}

// l'immagine viene inserita solo se la casella è aperta
function showPicture(d) {
  const box = document.querySelector(".frame");
  if (!box) return;
  const img = new Image(),
    src = MEDIA[d - 1];
  img.alt = `Sorpresa del ${d} dicembre`;
  img.referrerPolicy = "no-referrer";
  img.onerror = () =>
    (box.innerHTML =
      '<div class="nofoto" role="img" aria-label="Immagine non disponibile">🎁</div>');
  img.src = /^https?:/.test(src) ? src : BASE + src;
  box.append(img);
}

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

let state = "";
const stateKey = () => `${year()}-${nextDay()}`;
function render() {
  state = stateKey();
  const app = document.getElementById("app");
  app.innerHTML = `<adv-app>${DAY ? dayPage(DAY) : home()}</adv-app>`;
  if (!DAY)
    app
      .querySelectorAll(".tier")
      .forEach((e, t) => (e.style.clipPath = branchy(t)));
  if (DAY && isOpen(DAY)) showPicture(DAY);
  const s = app.querySelector(".strip"),
    c = s && s.querySelector(".cur");
  if (c) s.scrollLeft = c.offsetLeft - s.clientWidth / 2 + c.offsetWidth / 2;
  tick();
}

function tick() {
  document.querySelectorAll("[data-cd]").forEach((el) => {
    const v = left(+el.dataset.cd);
    el.querySelectorAll("b").forEach((b, i) => (b.textContent = p2(v[i])));
  });
}

function music() {
  const audio = new Audio();
  audio.loop = true;
  audio.volume = 0.5;
  audio.preload = "none";
  audio.src = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3";
  const b = document.createElement("button");
  b.className = "audio-button";
  const label = () => {
    b.textContent = audio.paused ? "🔔 Musica" : "🔕 Ferma";
    b.classList.toggle("playing", !audio.paused);
  };
  b.onclick = () => (audio.paused ? audio.play().catch(label) : audio.pause());
  audio.onplay = audio.onpause = label;
  label();
  document.body.append(b);
}

syncClock().then(() => {
  // Casella futura aperta scrivendo l'indirizzo a mano: si torna alla home
  if (DAY && !isOpen(DAY)) {
    location.replace(`${BASE}index.html?chiusa=${DAY}`);
    return;
  }
  render();
  const q = new URLSearchParams(location.search).get("chiusa");
  if (!DAY && q && +q >= 1 && +q <= 25 && !isOpen(+q)) {
    toast(+q);
    history.replaceState(null, "", location.pathname);
  }
  music();
  setInterval(() => (stateKey() !== state ? render() : tick()), 1000);
});