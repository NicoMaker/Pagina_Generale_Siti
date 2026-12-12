const ornament = (n) => {
  const open = isOpen(n);
  const cls = `day b${n % 3} ${open ? "ready" : "wait locked"}${open && n === nextDay() ? " next" : ""}`;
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
