/**
 * Importe les données de Clair Obscur : Expedition 33.
 *
 *   npm run wiki:clair-obscur
 *
 * - Nevrons et boss : Clair Obscur Wiki anglais (Fandom), le seul à avoir une
 *   page par ennemi. Pour chacun : faiblesses et résistances élémentaires
 *   (infobox) et zones où on le combat (section « Enemies » des pages de lieux,
 *   qui dit aussi s'il s'agit d'un boss). Beaucoup de noms de Nevrons sont déjà
 *   français dans la version anglaise ; les autres sont corrigés dans overrides.ts.
 * - Noms français des lieux et Pictos : Wiki Clair Obscur français (effet,
 *   statistiques, coût en Lumina, où le trouver).
 *
 * Les pages sont gardées en cache dans node_modules/.cache : si le réseau coupe,
 * relancer le script reprend où il s'était arrêté. Avec --refresh, on relit
 * tout ; avec --offline, on n'utilise que le cache.
 *
 * Résultat : src/universes/clair-obscur/nevrons.json et pictos.json (ne pas
 * modifier à la main ; les corrections vont dans overrides.ts).
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { categoryMembers, intros, links, pages, parseInfobox, plainText, type Wiki } from "./lib/mediawiki";
import type { Element, Nevron, Picto } from "../src/universes/clair-obscur/data";

const EN: Wiki = { api: "https://clair-obscur.fandom.com/api.php" };
const FR: Wiki = { api: "https://clair-obscur.fandom.com/fr/api.php" };

const CACHE_DIR = "node_modules/.cache/greg-games/clair-obscur";
const CACHE = `${CACHE_DIR}/pages.json`;
const OUT_NEVRONS = "src/universes/clair-obscur/nevrons.json";
const OUT_PICTOS = "src/universes/clair-obscur/pictos.json";

const REFRESH = process.argv.includes("--refresh");
const OFFLINE = process.argv.includes("--offline");

const ELEMENTS: Record<string, Element> = {
  physical: "Physique",
  fire: "Feu",
  ice: "Glace",
  lightning: "Foudre",
  earth: "Terre",
  light: "Clair",
  dark: "Obscur",
  void: "Néant",
};

/**
 * Lieux absents du wiki français (ou sans lien vers l'anglais) : leur nom dans
 * la version française du jeu, d'après les Pictos du wiki français.
 */
const ZONES_FR: Record<string, string> = {
  "Flying Manor": "Manoir suspendu",
  "Endless Night Sanctuary": "Sanctuaire de la nuit éternelle",
  "Endless Tower": "Tour éternelle",
  "Frozen Hearts": "Cœur gelé",
  "Sacred River": "Fleuve sacré",
  "Renoir's Drafts": "Esquisses de Renoir",
  "Hidden Gestral Arena": "Arène secrète des Gestrals",
  "Dark Gestral Arena": "Arène clandestine des Gestrals",
  "Dark Shores": "Rives obscures",
  "Crimson Forest": "Bois pourpres",
  "Esoteric Ruins": "Ruines ésotériques",
  "The Reacher": "L'Aspirante",
  "Monolith": "Monolithe",
  "Gestral Village": "Village des Gestrals",
  "Lumière": "Lumière",
};

interface Cache {
  enemies: string[];
  bosses: string[];
  locations: string[];
  frPlaces: string[];
  frPictos: string[];
  en: Record<string, { title: string; wikitext: string }>;
  fr: Record<string, { title: string; wikitext: string; translation?: string }>;
}

const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

async function load(): Promise<Cache> {
  const cache: Cache =
    !REFRESH && existsSync(CACHE)
      ? JSON.parse(await readFile(CACHE, "utf8"))
      : { enemies: [], bosses: [], locations: [], frPlaces: [], frPictos: [], en: {}, fr: {} };
  if (OFFLINE) return cache;
  await mkdir(CACHE_DIR, { recursive: true });
  const save = () => writeFile(CACHE, JSON.stringify(cache));

  console.log("Listes du wiki anglais…");
  cache.enemies = await categoryMembers(EN, "Enemies");
  cache.bosses = await categoryMembers(EN, "Bosses");
  cache.locations = await categoryMembers(EN, "Locations");
  const en = [...new Set([...cache.enemies, ...cache.bosses, ...cache.locations])].filter((t) => !cache.en[t]);
  for (let i = 0; i < en.length; i += 10) {
    console.log(`  pages ${i + 1} à ${Math.min(i + 10, en.length)} sur ${en.length}…`);
    for (const [title, page] of await pages(EN, en.slice(i, i + 10), "fr", 10)) cache.en[title] = { title: page.title, wikitext: page.wikitext };
    await save();
  }

  console.log("Listes du wiki français…");
  cache.frPlaces = await categoryMembers(FR, "Lieux");
  cache.frPictos = await categoryMembers(FR, "Pictos");
  const fr = [...cache.frPlaces, ...cache.frPictos].filter((t) => !cache.fr[t]);
  for (let i = 0; i < fr.length; i += 25) {
    console.log(`  pages ${i + 1} à ${Math.min(i + 25, fr.length)} sur ${fr.length}…`);
    for (const [title, page] of await intros(FR, fr.slice(i, i + 25), "en")) cache.fr[title] = { title: page.title, wikitext: page.wikitext, translation: page.translation };
    await save();
  }
  return cache;
}

/** « {{Element|Ice}}<br>{{Element|Fire}} », « Lightning », « None » → ["Glace", "Feu"]… */
function parseElements(value: string | undefined): Element[] {
  if (!value) return [];
  const names = [...value.matchAll(/\{\{\s*e(?:lement)?\s*\|\s*([a-z]+)/gi)].map((m) => m[1]);
  if (names.length === 0) names.push(...plainText(value).split(/[,/]|<br\s*\/?>|\band\b/));
  return [...new Set(names.map((n) => ELEMENTS[n.trim().toLowerCase()]).filter(Boolean))];
}

/** Section « Enemies » d'une page de lieu : [nom de la page, mention (boss…)]. */
function locationEnemies(wikitext: string): [string, string][] {
  const section = /==\s*Enem(?:y|ies)\s*==([\s\S]*?)(?:\n==[^=]|$)/i.exec(wikitext)?.[1] ?? "";
  const out: [string, string][] = [];
  for (const line of section.split("\n")) {
    if (!/^\s*\*/.test(line)) continue;
    const target = links(line)[0];
    if (target) out.push([target, line.slice(line.indexOf("]]") + 2).toLowerCase()]);
  }
  return out;
}

/** Textes du modèle {{Aptitude|…}} du wiki français. */
const APTITUDES: Record<string, string> = { crit: "dégâts critiques", pa: "PA", soin: "soin" };

/**
 * Remplace les modèles du wiki français par le texte qu'ils affichent :
 * « {{Effet|Brûlure}} » → « Brûlure », « {{Aptitude|pa}} » → « PA »,
 * « {{Élément|néant}} » → « néant ».
 */
function renderTemplates(text: string): string {
  return text
    .replace(/\{\{\s*Effet\s*\|\s*([^|}]+?)\s*(?:\|\s*([^|}]*?)\s*)?\}\}/gi, (_, effect: string, label?: string) => label || effect)
    .replace(/\{\{\s*Élément\s*\|\s*([^|}]+?)\s*(?:\|[^}]*)?\}\}/gi, (_, element: string) =>
      element.toLowerCase() === "physique" ? "physiques" : element.toLowerCase(),
    )
    .replace(/\{\{\s*Aptitude\s*\|\s*([^|}]+?)\s*(?:\|[^|}]*(?:\|\s*([^|}]*?)\s*)?)?\}\}/gi, (_, aptitude: string, label?: string) => {
      const key = aptitude.toLowerCase();
      return label || APTITUDES[key] || key.charAt(0).toUpperCase() + key.slice(1);
    });
}

/** Les PV au niveau le plus bas où on le combat : première valeur du tableau de statistiques. */
function parseHp(wikitext: string): number | null {
  const table = /!\s*colspan="\d+"\s*\|\s*HP[\s\S]*?\n\|-\n\|[^\n]*?\|\s*([\d,. ]+)\n/.exec(wikitext);
  const hp = table ? Number(table[1].replace(/[,. ]/g, "")) : NaN;
  return Number.isFinite(hp) && hp > 0 ? hp : null;
}

async function main() {
  const cache = await load();

  // Noms français des lieux : wiki français (lien vers la page anglaise), puis ZONES_FR.
  const zoneFr = new Map<string, string>(Object.entries(ZONES_FR));
  for (const title of cache.frPlaces) {
    const page = cache.fr[title];
    if (page?.translation) zoneFr.set(page.translation, title.replace(/\s*\(lieu\)$/, ""));
  }

  /** « The Monolith », « The Continent » : même lieu que « Monolith », « Continent ». */
  const zoneOf = (title: string) => {
    for (const t of [title, cache.en[title]?.title ?? title, title.replace(/^The /, "")]) {
      const fr = zoneFr.get(t) ?? (cache.frPlaces.includes(t) ? t : undefined);
      if (fr) return fr;
    }
    return undefined;
  };

  // Où combat-on chaque ennemi, et en tant que boss ou non.
  const zones = new Map<string, string[]>();
  const roles = new Map<string, Set<string>>();
  const untranslated = new Set<string>();
  for (const location of cache.locations) {
    const page = cache.en[location];
    if (!page || /\(Alpha\)/.test(location)) continue;
    const zone = zoneOf(location);
    for (const [target, note] of locationEnemies(page.wikitext)) {
      const enemy = cache.en[target]?.title ?? target;
      if (zone) zones.set(enemy, [...new Set([...(zones.get(enemy) ?? []), zone])]);
      else untranslated.add(location);
      const role = /optional/.test(note) ? "Boss optionnel" : /boss/.test(note) ? "Boss" : "Nevron";
      roles.set(enemy, new Set([...(roles.get(enemy) ?? []), role]));
    }
  }

  const nevrons: Nevron[] = [];
  const noInfobox: string[] = [];
  for (const title of [...new Set([...cache.enemies, ...cache.bosses])].sort((a, b) => a.localeCompare(b))) {
    const page = cache.en[title];
    if (!page) continue;
    const box = parseInfobox(page.wikitext, /Enemy[^|}]*/);
    if (Object.keys(box).length === 0) {
      noInfobox.push(title);
      continue;
    }
    const role = roles.get(page.title) ?? new Set<string>();
    const isBoss = cache.bosses.includes(title);
    const boxType = plainText(box.type ?? "").toLowerCase();
    const type =
      role.has("Boss") || (role.size === 0 && /^boss|axon/.test(boxType))
        ? "Boss"
        : role.has("Boss optionnel") || /optional/.test(boxType) || (isBoss && /chromatic/i.test(title))
          ? "Boss optionnel"
          : isBoss
            ? "Boss"
            : "Nevron";
    // Zones : d'après les pages de lieux, sinon d'après l'infobox ou la section « Locations » de sa page.
    let found = zones.get(page.title) ?? [];
    if (found.length === 0) {
      const own = /==\s*Locations?\s*==([\s\S]*?)(?:\n==[^=]|$)/i.exec(page.wikitext)?.[1] ?? "";
      found = [...new Set([...links(box.location ?? ""), ...links(own)].flatMap((t) => zoneOf(t) ?? []))];
    }
    nevrons.push({
      id: slug(title),
      wiki: title,
      name: plainText(box.name ?? "").trim() || title,
      type,
      weaknesses: parseElements(box.weakness),
      resistances: [...new Set([...parseElements(box.resistance), ...parseElements(box.nullify), ...parseElements(box.absorb)])],
      absorbs: parseElements(box.absorb),
      zones: found,
      hp: parseHp(page.wikitext),
    });
  }
  await writeFile(OUT_NEVRONS, JSON.stringify(nevrons, null, 2) + "\n");

  // Une seule orthographe par zone : « Coeur Gelé » → « Cœur gelé », « Feuilles ambrées » → « Feuilles Ambrées ».
  const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/œ/g, "oe").toLowerCase();
  const canonical = new Map([...zoneFr.values()].map((z) => [fold(z), z]));
  canonical.set(fold("Village Gestral"), "Village des Gestrals");
  const zoneName = (z: string) => canonical.get(fold(z)) ?? z;

  const pictos: Picto[] = [];
  for (const title of [...cache.frPictos].sort((a, b) => a.localeCompare(b))) {
    const page = cache.fr[title];
    if (!page) continue;
    const box = parseInfobox(page.wikitext, /Infobox pictos[^|}]*/);
    const effect = plainText(renderTemplates(box.effet ?? ""))
      .replace(/\s+/g, " ")
      .replace(/\s+([.,])/g, "$1")
      .trim();
    if (!effect) continue;
    const location = plainText(box.localisation ?? "")
      .replace(/\s+/g, " ")
      .trim();
    const zone = links(box.localisation ?? "")[0] ?? (location || null);
    pictos.push({
      id: slug(title),
      wiki: title,
      name: title.replace(/\s*\(picto\)$/i, ""),
      english: page.translation ?? null,
      effect,
      zone: zone && zoneName(zone),
      location: location || null,
      stats: [box.stat1, box.stat2, box.stat3].map((s) => plainText(s ?? "").trim()).filter(Boolean),
      lumina: Number(box.points_lumina) || null,
    });
  }
  await writeFile(OUT_PICTOS, JSON.stringify(pictos, null, 2) + "\n");

  const report = (label: string, l: string[]) => l.length && console.log(`\n${label} (${l.length}) :\n  ${l.join(", ")}`);
  console.log(`\n✓ ${nevrons.length} Nevrons et boss écrits dans ${OUT_NEVRONS}`);
  console.log(`✓ ${pictos.length} Pictos écrits dans ${OUT_PICTOS}`);
  report("Sans infobox (ignorés)", noInfobox);
  report("Lieux sans nom français (à ajouter dans ZONES_FR)", [...untranslated]);
  report("Sans zone", nevrons.filter((n) => n.zones.length === 0).map((n) => n.id));
  report("Sans faiblesse", nevrons.filter((n) => n.weaknesses.length === 0).map((n) => n.id));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
