// ==========================================================
// Preferiti e progetti recenti (salvati nel browser)
// ==========================================================

const FAV_KEY = "pgs-favorites";
const RECENT_KEY = "pgs-recent";
const CATS_KEY = "pgs-categories"; // categorie selezionate (home + progetti)

function read(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* archiviazione non disponibile: si continua senza salvare */
  }
}

let favorites = new Set(read(FAV_KEY));
let recent = read(RECENT_KEY);

export const storage = {
  isFavorite(id) {
    return favorites.has(id);
  },
  toggleFavorite(id) {
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    write(FAV_KEY, [...favorites]);
    return favorites.has(id);
  },
  favorites() {
    return [...favorites];
  },
  addRecent(id) {
    // si salva tutta la cronologia (senza doppioni): il limite si applica
    // a video, dopo il filtro per categorie
    recent = [id, ...recent.filter((r) => r !== id)];
    write(RECENT_KEY, recent);
  },
  recent() {
    return [...recent];
  },
  // Categorie selezionate: restano memorizzate tra una visita e l'altra
  cats() {
    return read(CATS_KEY);
  },
  setCats(keys) {
    write(CATS_KEY, [...keys]);
  },
};
