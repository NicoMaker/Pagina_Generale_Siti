// ==========================================================
// Preferiti e progetti recenti (salvati nel browser)
// ==========================================================

const FAV_KEY = "pgs-favorites";
const RECENT_KEY = "pgs-recent";
const MAX_RECENT = 6;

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
    recent = [id, ...recent.filter((r) => r !== id)].slice(0, MAX_RECENT);
    write(RECENT_KEY, recent);
  },
  recent() {
    return [...recent];
  },
};
