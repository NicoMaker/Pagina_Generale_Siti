const BASE = document.body.dataset.day ? "../../" : "";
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
const href = (n) => `${BASE}Giorni/${p2(n)}/index.html`;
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


// quanti giorni mancano a Natale, contati da OGGI (ora italiana) e non dalla casella aperta
const giorniANatale = () => {
  const d = new Date(now() + 36e5),
    oggi = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Math.round((Date.UTC(d.getUTCFullYear(), 11, 25) - oggi) / 864e5);
};
// frase da mostrare (vuota dopo Natale)
const testoNatale = () => {
  const k = giorniANatale();
  if (k < 0) return "";
  return k > 1
    ? `Mancano ${k} giorni a Natale`
    : k === 1
      ? "Manca 1 giorno a Natale"
      : "Oggi è Natale! 🎅";
};
const natale = () => {
  const testo = testoNatale();
  return testo ? `<div class="natale"><p class="note">${testo}</p></div>` : "";
};
