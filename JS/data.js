// ==========================================================
// Caricamento e normalizzazione di data/categories.json
// ==========================================================
import { hueFrom, normalize } from "./utils.js";

const DATA_URL = "data/categories.json";

/**
 * Restituisce:
 *  - categories: [{ key, name, icon, hue, projects: [...] }] in ordine alfabetico
 *  - projects:   elenco piatto di tutti i progetti
 *  - byId:       Map id -> progetto
 */
export async function loadCatalog() {
  const response = await fetch(DATA_URL, { cache: "no-cache" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const json = await response.json();
  const raw = json.categories || {};

  const collator = new Intl.Collator("it", { sensitivity: "base" });

  const categories = Object.entries(raw)
    .map(([key, cat]) => {
      const name = key.replace(/_/g, " ");
      const icon = cat.icon || "fa-folder";
      const hue = hueFrom(key);

      const projects = (cat.projects || [])
        .map((p) => ({
          id: p.link,
          name: p.name,
          link: p.link,
          external: /^https?:\/\//i.test(p.link),
          // cartella reale dentro Site, es. "Site/Giochi" (vuota se esterno)
          folder: p.link.startsWith("Site/")
            ? p.link.split("/").slice(0, 2).join("/")
            : "",
          catKey: key,
          catName: name,
          icon,
          hue,
          search: normalize(`${p.name} ${name}`),
        }))
        .sort((a, b) => collator.compare(a.name, b.name));

      return { key, name, icon, hue, projects };
    })
    .sort((a, b) => collator.compare(a.name, b.name));

  const projects = categories.flatMap((c) => c.projects);
  const byId = new Map(projects.map((p) => [p.id, p]));

  return { categories, projects, byId };
}
