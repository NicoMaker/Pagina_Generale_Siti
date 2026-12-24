// ==========================================================
// Caricamento e normalizzazione di data/index.json
// + un file JSON per ogni categoria: data/components/<Cat>.json
// ==========================================================
import { hueFrom, hueFromHex, normalize } from "./utils.js";

const INDEX_URL = "data/index.json";
const COMPONENTS = "data/components";

/**
 * Restituisce:
 *  - categories: [{ key, name, icon, hue, projects: [...] }] in ordine alfabetico
 *  - projects:   elenco piatto di tutti i progetti
 *  - byId:       Map id -> progetto
 */
export async function loadCatalog() {
  // 1) indice delle categorie
  const indexRes = await fetch(INDEX_URL, { cache: "no-cache" });
  if (!indexRes.ok) throw new Error(`HTTP ${indexRes.status}`);
  const index = await indexRes.json();
  const catList = index.categories || []; // [{ key, file }]

  const collator = new Intl.Collator("it", { sensitivity: "base" });

  // 2) carica in parallelo il file di ogni categoria
  const loaded = await Promise.all(
    catList.map(async ({ key, file }) => {
      const res = await fetch(`${COMPONENTS}/${file}`, { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status} su ${file}`);
      const cat = await res.json();
      return { key: cat.key || key, cat };
    }),
  );

  // 3) normalizza (stessa logica di prima)
  const categories = loaded
    .map(({ key, cat }) => {
      const name = (cat.name || key).replace(/_/g, " ");
      const icon = cat.icon || "fa-folder";
      // colore scelto nel JSON della categoria ("color": "#22aa66"); se manca o non è valido lo ricava dal nome
      const hue = hueFromHex(cat.color) ?? hueFrom(key);

      const projects = (cat.projects || [])
        .map((p) => ({
          id: p.link,
          name: p.name,
          link: p.link,
          external: /^https?:\/\//i.test(p.link),
          folder: p.link.startsWith("Site/")
            ? p.link.split("/").slice(0, 2).join("/")
            : "",
          catKey: key,
          catName: name,
          icon,
          hue,
          // si cerca nel nome, nella categoria e nel percorso della cartella
          search: normalize(
            `${p.name} ${name} ${p.link.replace(/[_/-]+/g, " ")}`,
          ),
        }))
        .sort((a, b) => collator.compare(a.name, b.name));

      return { key, name, icon, hue, projects };
    })
    .sort((a, b) => collator.compare(a.name, b.name));

  const projects = categories.flatMap((c) => c.projects);
  const byId = new Map(projects.map((p) => [p.id, p]));

  return { categories, projects, byId };
}
