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
