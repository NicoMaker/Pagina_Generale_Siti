const arrow = (n, cls, sym, label) =>
  n >= 1 && n <= 25 && isOpen(n)
    ? `<a class="back ${cls}" href="${href(n)}" aria-label="${label}">${sym}</a>`
    : `<a class="back ${cls} off" aria-disabled="true"${n >= 1 && n <= 25 ? ` data-closed="${n}"` : ""}>${sym}</a>`;
const bar = (d, mid = "") =>
  `${arrow(d - 1, "prev", "‹", "Giorno precedente")}${mid}${arrow(d + 1, "next", "›", "Giorno successivo")}`;
