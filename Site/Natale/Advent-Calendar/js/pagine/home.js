function home() {
  const nx = nextDay(),
    ready = nx ? nx - 1 : 25;
  let n = 1,
    h = `<h1>🎄 Calendario dell'Avvento ${year()}</h1>
  <p class="sub">${ready ? `Tocca un giorno · ${ready} apert${ready === 1 ? "o" : "i"}, ${25 - ready} in arrivo` : "Il calendario si apre il 1° dicembre"}</p>
  ${nx ? `<div class="next-w"><p class="note">Prossima casella: ${nx} dicembre</p>${countdown(nx)}</div>` : `<p class="sub">🎅 Tutte le caselle sono aperte. Buon Natale!</p>`}
  ${natale()}
  <div class="xtree"><div class="star">⭐</div>`;
  TREE_TIERS.forEach((rows, t) => {
    h += `<div class="tier t${t}"><adv-decor t="${t}"></adv-decor>`;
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
  <div class="links"><a class="ext" href="https://nicomaker.github.io/Advent_of_Code_2026/">⭐ Advent of Code</a></div>
  <p class="merry">Merry Christmas! 🎄<br>© ${year()} Calendario dell'Avvento</p>`
  );
}
