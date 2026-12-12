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
  return `<adv-nav><div class="riga"><a class="home" href="${BASE}index.html" title="Home" aria-label="Home">🏠</a><div class="strip" role="group" aria-label="Giorni 1–25">${strip}</div></div></adv-nav>${body}<adv-foot><div class="bar foot">${bar(d)}</div></adv-foot>`;
}

// l'immagine viene inserita solo se la casella è aperta
function showPicture(d) {
  const box = document.querySelector(".frame");
  if (!box) return;
  const img = new Image(),
    src = SORPRESA[d];
  img.alt = `Sorpresa del ${d} dicembre`;
  img.referrerPolicy = "no-referrer";
  img.onerror = () =>
    (box.innerHTML =
      '<div class="nofoto" role="img" aria-label="Immagine non disponibile">🎁</div>');
  img.src = src; // file nella cartella del giorno, oppure indirizzo web
  box.append(img);
}
