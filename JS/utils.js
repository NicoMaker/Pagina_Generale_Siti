// ==========================================================
// Utilità condivise
// ==========================================================

/** Escape per inserire testo in HTML in sicurezza. */
export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Minuscolo e senza accenti: "Utilità" -> "utilita". */
export function normalize(value) {
  return String(value).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Divide la ricerca in parole. */
export function tokenize(query) {
  return normalize(query).split(/\s+/).filter(Boolean);
}

/**
 * Restituisce l'HTML del testo con le parole cercate evidenziate,
 * ignorando accenti e maiuscole.
 */
export function highlight(text, tokens) {
  if (!tokens.length) return escapeHtml(text);

  // normalizza carattere per carattere mantenendo la mappa degli indici
  const chars = Array.from(text);
  let norm = "";
  const map = [];
  chars.forEach((ch, i) => {
    const n = normalize(ch);
    for (let k = 0; k < n.length; k++) map.push(i);
    norm += n;
  });

  const marked = new Array(chars.length).fill(false);
  tokens.forEach((t) => {
    let from = 0;
    let idx;
    while ((idx = norm.indexOf(t, from)) !== -1) {
      for (let k = idx; k < idx + t.length; k++) marked[map[k]] = true;
      from = idx + t.length;
    }
  });

  let out = "";
  let open = false;
  chars.forEach((ch, i) => {
    if (marked[i] && !open) {
      out += "<mark>";
      open = true;
    } else if (!marked[i] && open) {
      out += "</mark>";
      open = false;
    }
    out += escapeHtml(ch);
  });
  if (open) out += "</mark>";
  return out;
}

/** Tinta stabile (0-359) a partire da una stringa. */
export function hueFrom(str) {
  let h = 0;
  for (const ch of str) h = (h * 31 + ch.codePointAt(0)) % 360;
  return h;
}

/** Tinta (0-359) di un colore esadecimale (#rgb o #rrggbb); null se non valido. */
export function hueFromHex(hex) {
  let s = String(hex || "")
    .trim()
    .replace(/^#/, "");
  if (s.length === 3) s = [...s].map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(s)) return null;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d === 0) return 0;
  const h =
    max === r
      ? ((g - b) / d) % 6
      : max === g
        ? (b - r) / d + 2
        : (r - g) / d + 4;
  return Math.round((h * 60 + 360) % 360);
}

/** Anima un numero da 0 al valore finale. */
export function animateNumber(el, end, duration = 1200) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) {
    el.textContent = end;
    return;
  }
  const start = performance.now();
  const step = (now) => {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(end * eased);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

let toastTimer;
/** Messaggio temporaneo in basso. */
export function toast(message) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2400);
}
