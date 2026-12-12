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
