/**
 * Importe les lieux d'Outer Wilds depuis le Wiki Outer Wilds français (Fandom),
 * pour le mode Description : les premières phrases de la page de chaque lieu.
 *
 *   npm run wiki:outer-wilds
 *
 * La liste des lieux est écrite à la main (PLACES) : le wiki est petit et ses
 * catégories incomplètes. Avec --offline, on n'utilise que le cache.
 *
 * Résultat : src/universes/outer-wilds/places.json (ne pas modifier à la main).
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { intros, leadSentences, type IntroInfo, type Wiki } from "./lib/mediawiki";
import type { Place } from "../src/universes/outer-wilds/places";

const WIKI: Wiki = { api: "https://outer-wilds.fandom.com/fr/api.php" };
const CACHE_DIR = "node_modules/.cache/greg-games/outer-wilds";
const CACHE = `${CACHE_DIR}/intros.json`;
const OUT_JSON = "src/universes/outer-wilds/places.json";
const OFFLINE = process.argv.includes("--offline");

/** [titre de la page, nom affiché, type, extension Echoes of the Eye ?] */
const PLACES: [string, string, Place["type"], boolean][] = [
  ["Le Soleil", "Le Soleil", "Étoile", false],
  ["Les Sablières", "Les Sablières", "Planète", false],
  ["Âtrebois", "Âtrebois", "Planète", false],
  ["La Rocaille", "La Rocaille", "Lune", false],
  ["Cravité", "Cravité", "Planète", false],
  ["La Lanterne", "La Lanterne", "Lune", false],
  ["Léviathe", "Léviathe", "Planète", false],
  ["Sombronces", "Sombronces", "Planète", false],
  ["L'Intrus", "L'Intrus", "Comète", false],
  ["Lune quantique", "La Lune quantique", "Lune", false],
  ["Œil de l 'Univers", "L'Œil de l'Univers", "Mystère", false],
  ["Station solaire", "La Station solaire", "Construction", false],
  ["Station du trou blanc", "La Station du trou blanc", "Construction", false],
  ["Lance-sonde orbital", "Le Lance-sonde orbital", "Construction", false],
  ["Projet Sablière Noire", "Le Projet Sablière Noire", "Construction", false],
  ["Vaisseau", "Le Vaisseau", "Construction", false],
  ["Observatoire", "L'Observatoire", "Construction", false],
  ["L'Étranger", "L'Étranger", "Construction", true],
  ["Plaines Fluviales", "Les Plaines Fluviales", "Lieu de l'Étranger", true],
  ["Gorge Cachée", "La Gorge Cachée", "Lieu de l'Étranger", true],
  ["Réservoir", "Le Réservoir", "Lieu de l'Étranger", true],
  ["Îles Cendrées", "Les Îles Cendrées", "Lieu de l'Étranger", true],
  ["Crique Étoilée", "La Crique Étoilée", "Monde des rêves", true],
  ["Forêt Nébuleuse", "La Forêt Nébuleuse", "Monde des rêves", true],
  ["Canyon Infini", "Le Canyon Infini", "Monde des rêves", true],
  ["Lac souterrain", "Le Lac souterrain", "Monde des rêves", true],
];

const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/œ/gi, "oe")
    .toLowerCase()
    .replace(/['’ ]+/g, "-")
    .replace(/[^a-z0-9-]+/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

async function load(): Promise<Map<string, IntroInfo>> {
  const info = new Map<string, IntroInfo>(existsSync(CACHE) ? Object.entries(JSON.parse(await readFile(CACHE, "utf8"))) : []);
  if (OFFLINE) return info;
  const missing = PLACES.map(([t]) => t).filter((t) => !info.has(t));
  if (missing.length) for (const [title, page] of await intros(WIKI, missing, "en")) info.set(title, page);
  await mkdir(CACHE_DIR, { recursive: true });
  await writeFile(CACHE, JSON.stringify(Object.fromEntries(info)));
  return info;
}

async function main() {
  const info = await load();
  const places: Place[] = [];
  const empty: string[] = [];
  for (const [title, name, type, echoes] of PLACES) {
    const page = info.get(title);
    // Les bandeaux « ATTENTION : spoilers » ne sont pas des descriptions.
    const lead = page ? leadSentences(page.wikitext, 4).filter((s) => !/^ATTENTION/i.test(s)) : [];
    if (lead.length === 0) {
      empty.push(title);
      continue;
    }
    places.push({ id: slug(name.replace(/^(?:Les\s+|Le\s+|La\s+|L')/i, "")), wiki: title, name, type, echoes, lead });
  }
  await writeFile(OUT_JSON, JSON.stringify(places, null, 2) + "\n");
  console.log(`✓ ${places.length} lieux écrits dans ${OUT_JSON}`);
  if (empty.length) console.log(`Sans description (${empty.length}) : ${empty.join(", ")}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
