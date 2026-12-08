/**
 * Importe les cartes de Clash Royale depuis le Clash Royale Wiki (Fandom).
 *
 *   npm run wiki:clash-royale
 *
 * Pour chaque carte jouable (troupes, sorts, bâtiments ; pas les cartes
 * retirées du jeu ni les troupes de tour) : coût en élixir, rareté, type,
 * arène où on la débloque, année de sortie et ce qu'elle cible (lu dans
 * l'introduction de la page : « ground-targeting », « air-targeting »…).
 *
 * Noms et descriptions (mode Description) en français : la traduction officielle (tirée du jeu) publiée par RoyaleAPI
 * (cr-api-data, à jour jusqu'à fin 2023), sinon le lien interlangue du wiki
 * (moins fiable : majuscules, singulier/pluriel), sinon le nom anglais.
 *
 * Images : celles des cartes publiées par RoyaleAPI (cr-api-assets), gardées
 * en cache dans node_modules/.cache (le téléchargement peut être lent : on
 * relance le script pour compléter). Par défaut en 150 px de large ; avec
 * --full, en grand (302 px, ~150 Ko chacune), utilisées dès qu'elles sont là.
 *
 *   npm run wiki:clash-royale -- --full
 *   npm run wiki:clash-royale -- --images    (sans relire le wiki : complète seulement les images)
 *   npm run wiki:clash-royale -- --offline   (sans réseau : textes et images en cache seulement)
 *
 * Elles donnent les vignettes (public/universes/clash-royale/cards/<id>.webp)
 * et les images du mode Zoom (cards/images/<empreinte>.webp).
 *
 * Résultat : src/universes/clash-royale/cards.json (ne pas modifier à la main ;
 * les corrections vont dans overrides.ts).
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { makeFramedCloseup } from "./lib/closeup";
import { categoryMembers, pages, parseInfobox, plainText, type Wiki } from "./lib/mediawiki";
import type { Target } from "../src/universes/clash-royale/overrides";

const WIKI: Wiki = { api: "https://clashroyale.fandom.com/api.php" };
const I18N = "https://raw.githubusercontent.com/RoyaleAPI/cr-api-data/master/docs/json/cards_i18n.json";
const USER_AGENT = "fan-minigames-data-import/0.1";
const OUT_JSON = "src/universes/clash-royale/cards.json";
/** Copie locale des traductions de RoyaleAPI (le fichier est gros et ne change plus). */
const I18N_CACHE = "node_modules/.cache/greg-games/clash-royale/cards_i18n.json";
const ASSETS = "https://raw.githubusercontent.com/RoyaleAPI/cr-api-assets/master";
const FULL = process.argv.includes("--full");
/** Sans réseau : repart de cards.json et n'utilise que ce qui est en cache. */
const OFFLINE = process.argv.includes("--offline");
/** Repart de cards.json sans relire le wiki, mais télécharge les images manquantes. */
const SKIP_WIKI = OFFLINE || process.argv.includes("--images");
const IMG_CACHE = "node_modules/.cache/greg-games/clash-royale/cards";
const IMG_DIR = "public/universes/clash-royale/cards";
const IMG_URL = "/universes/clash-royale/cards";
/** L'illustration dans le cadre des images de RoyaleAPI : le gros plan du mode Zoom reste dedans. */
const ART = { left: 0.13, top: 0.1, right: 0.87, bottom: 0.9 };
/** Largeur des vignettes (tableau des essais, recherche). */
const THUMB_WIDTH = 160;

const KINDS = ["Troop Cards", "Spell Cards", "Building Cards"];
const TYPES = new Set(["Troop", "Spell", "Building"]);
const RARITIES = new Set(["Common", "Rare", "Epic", "Legendary", "Champion"]);

export interface CardEntry {
  id: string;
  /** Titre de la page sur le wiki anglais. */
  wiki: string;
  name: { en: string; fr: string | null };
  /** La description officielle de la carte dans le jeu, en français (mode Description). */
  description: string | null;
  cost: number | null;
  rarity: string;
  type: string;
  /** 0 = Camp d'entraînement. */
  arena: number | null;
  arenaName: string | null;
  year: number | null;
  target: Target | null;
  evolution: boolean;
  /** Vignette, chemin depuis /public. */
  image: string | null;
  /** Mode Zoom : la carte entière (nom illisible) et le point où zoomer, dans l'illustration. */
  closeup: { src: string; focus: { x: number; y: number } } | null;
}

/** Télécharge `url` dans `file` ; false si ça échoue. */
async function fetchTo(url: string, file: string): Promise<boolean> {
  try {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(30 * 60_000) });
    if (!res.ok) return false;
    const bytes = Buffer.from(await res.arrayBuffer());
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, bytes);
    return true;
  } catch {
    return false;
  }
}

/** L'image de la carte (en cache) : la grande si on l'a, sinon celle de 150 px ; null si le téléchargement échoue. */
async function cardImage(id: string): Promise<string | null> {
  const full = join(IMG_CACHE, `${id}.png`);
  const small = join(IMG_CACHE, "150", `${id}.png`);
  if (existsSync(full) || (FULL && !OFFLINE && (await fetchTo(`${ASSETS}/cards/${id}.png`, full)))) return full;
  if (existsSync(small) || (!OFFLINE && (await fetchTo(`${ASSETS}/cards-150/${id}.png`, small)))) return small;
  return null;
}

/** « Mini P.E.K.K.A » → « mini-pekka ». Ne jamais changer : sert d'id stable. */
export function cardId(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\./g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Ce que cible la carte, d'après l'introduction de sa page. */
function parseTarget(intro: string, type: string): Target | null {
  const t = intro.toLowerCase().replace(/\s+/g, " ");
  if (/building[- ]targeting|only targets? buildings|targets only buildings/.test(t)) return "buildings";
  if (/air[- ]targeting|air and ground[- ]targeting|targets? (both )?air and ground/.test(t)) return "air-ground";
  if (/ground[- ]targeting|only targets? ground/.test(t)) return "ground";
  // Sorts sans dégâts, bâtiments qui produisent des troupes ou de l'élixir.
  if (type === "Spell" || type === "Building") return "none";
  return null;
}

/** « Spell Valley (Arena 4) » → 4 ; « Training Camp » → 0. */
function parseArena(intro: string): number | null {
  const m = intro.match(/\(Arena (\d+)\)/i);
  if (m) return Number(m[1]);
  if (/Training Camp/i.test(intro)) return 0;
  return null;
}

/** Nom et description officiels en français de chaque carte (par nom anglais), d'après RoyaleAPI. */
async function frenchTexts(): Promise<Map<string, { name?: string; description?: string }>> {
  try {
    if (!existsSync(I18N_CACHE)) {
      const res = await fetch(I18N, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(120_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await mkdir(dirname(I18N_CACHE), { recursive: true });
      await writeFile(I18N_CACHE, Buffer.from(await res.arrayBuffer()));
    }
    type I18nCard = { name: string; _lang?: { name?: { fr?: string }; description?: { fr?: string } } };
    const cards = JSON.parse(await readFile(I18N_CACHE, "utf8")) as I18nCard[];
    return new Map(cards.map((c) => [c.name, { name: c._lang?.name?.fr, description: c._lang?.description?.fr }]));
  } catch (e) {
    console.warn(`Textes français de RoyaleAPI indisponibles (${e}) : seuls les liens du wiki serviront.`);
    return new Map();
  }
}

/** Les cartes d'après le wiki (sans les champs calculés ensuite : textes français, images). */
async function fromWiki(skipped: string[]): Promise<CardEntry[]> {
  console.log("Liste des cartes…");
  const titles = new Set<string>();
  for (const kind of KINDS) for (const t of await categoryMembers(WIKI, kind)) if (!t.includes("/")) titles.add(t);
  const removed = new Set(await categoryMembers(WIKI, "Removed Cards"));
  const list = [...titles].filter((t) => !removed.has(t)).sort();
  console.log(`${list.length} cartes (${removed.size} retirées du jeu ignorées)`);

  const info = await pages(WIKI, list);
  const entries: CardEntry[] = [];
  for (const title of list) {
    const page = info.get(title);
    if (!page) {
      skipped.push(`${title} (page introuvable)`);
      continue;
    }
    const box = parseInfobox(page.wikitext, /Card[ _]Infobox/);
    if (!TYPES.has(box.type) || !RARITIES.has(box.rarity)) {
      skipped.push(`${title} (${box.type ?? "?"}, ${box.rarity ?? "?"})`);
      continue;
    }
    const intro = plainText(page.wikitext.split(/\n==/)[0]);
    const cost = Number.parseInt(box.cost, 10);
    const year = Number(box.releasedate?.match(/\b(20\d\d)\b/)?.[1]);
    entries.push({
      id: cardId(page.title),
      wiki: page.title,
      name: { en: page.title, fr: page.translation ?? null },
      description: null,
      cost: Number.isNaN(cost) ? null : cost,
      rarity: box.rarity,
      type: box.type,
      arena: parseArena(intro),
      arenaName: box.arena || null,
      year: Number.isNaN(year) ? null : year,
      target: parseTarget(intro, box.type),
      evolution: /Evolution\s*=\s*yes/i.test(page.wikitext),
      image: null,
      closeup: null,
    });
  }
  return entries;
}

async function main() {
  const skipped: string[] = [];
  // --offline : on garde les données du wiki déjà importées, on ne refait que les textes et les images en cache.
  const entries: CardEntry[] = SKIP_WIKI ? JSON.parse(await readFile(OUT_JSON, "utf8")) : await fromWiki(skipped);

  // Les traductions officielles d'abord : le lien interlangue du wiki se trompe parfois (majuscules, pluriel).
  const fr = await frenchTexts();
  for (const entry of entries) {
    const texts = fr.get(entry.name.en);
    entry.name.fr = texts?.name ?? entry.name.fr;
    entry.description = texts?.description ?? null;
  }

  console.log(`Images : ${entries.length} à vérifier…`);
  await mkdir(IMG_DIR, { recursive: true });
  // Plusieurs téléchargements à la fois : le serveur d'images peut être très lent.
  const queue = [...entries];
  const worker = async () => {
    for (let entry = queue.shift(); entry; entry = queue.shift()) {
      const source = await cardImage(entry.id);
      if (!source) continue;
      // Refaites à chaque fois (c'est rapide) : une image en grand a pu arriver depuis.
      try {
        await sharp(source).resize({ width: THUMB_WIDTH, withoutEnlargement: true }).webp({ quality: 82 }).toFile(join(IMG_DIR, `${entry.id}.webp`));
      } catch (e) {
        console.warn(`Image illisible pour ${entry.id} (${e}) : supprimée du cache, à retélécharger.`);
        await unlink(source);
        continue;
      }
      entry.image = `${IMG_URL}/${entry.id}.webp`;
      // Nom illisible : la réponse ne doit pas apparaître dans l'adresse de l'image.
      const digest = createHash("sha256").update(`gg-zoom:${entry.id}`).digest("hex");
      const out = `images/${digest.slice(0, 12)}.webp`;
      const result = await makeFramedCloseup(await readFile(source), join(IMG_DIR, out), parseInt(digest.slice(12, 20), 16), ART, 360);
      if ("focus" in result) entry.closeup = { src: `${IMG_URL}/${out}`, focus: result.focus };
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));

  entries.sort((a, b) => a.id.localeCompare(b.id));
  await writeFile(OUT_JSON, JSON.stringify(entries, null, 2) + "\n");

  const report = (label: string, l: CardEntry[]) => l.length && console.log(`\n${label} (${l.length}) :\n  ${l.map((e) => e.id).join(", ")}`);
  console.log(`\n✓ ${entries.length} cartes écrites dans ${OUT_JSON}`);
  if (skipped.length) console.log(`\nIgnorées (${skipped.length}) :\n  ${skipped.join("\n  ")}`);
  report("Sans nom français", entries.filter((e) => !e.name.fr));
  report("Cible inconnue", entries.filter((e) => !e.target));
  report("Arène inconnue", entries.filter((e) => e.arena === null));
  report("Coût inconnu", entries.filter((e) => e.cost === null));
  report("Année inconnue", entries.filter((e) => !e.year));
  report("Sans image (relancer le script pour réessayer)", entries.filter((e) => !e.image));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
