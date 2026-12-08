/**
 * Importe les personnages de Game of Thrones (la série) depuis le Wiki Game of
 * Thrones (Fandom, en français).
 *
 *   npm run wiki:game-of-thrones
 *
 * Tous les personnages de la catégorie « Personnages Game of Thrones » qui
 * apparaissent dans au moins un épisode. Pour chacun, d'après l'introduction de
 * sa page (infobox et catégories) : genre, allégeances (maisons, Garde de
 * Nuit…), région d'origine, religion, mort ou vivant, saisons et nombre
 * d'épisodes, interprète, surnoms et nom anglais, premières phrases de la page
 * (mode Description).
 *
 * Seule l'introduction de chaque page est lue (quelques Ko) ; elle est gardée en
 * cache dans node_modules/.cache : si le réseau coupe, relancer le script
 * reprend où il s'était arrêté. Avec --refresh, on relit tout ; avec
 * --offline, on n'utilise que le cache.
 *
 * Pas d'images : le serveur d'images du wiki refuse les téléchargements automatiques.
 *
 * Résultat : src/universes/game-of-thrones/characters.json (ne pas modifier à
 * la main ; les corrections vont dans overrides.ts).
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { categoryMembers, intros, leadSentences, links, parseInfobox, plainText, templateParams, type IntroInfo, type Wiki } from "./lib/mediawiki";
import { normalize } from "../src/modes/shared/search";
import type { Character } from "../src/universes/game-of-thrones/characters";

const WIKI: Wiki = { api: "https://gameofthrones.fandom.com/fr/api.php" };
const CATEGORY = "Personnages Game of Thrones";
const OUT_JSON = "src/universes/game-of-thrones/characters.json";
const CACHE_DIR = "node_modules/.cache/greg-games/game-of-thrones";
const CACHE = `${CACHE_DIR}/intros.json`;
const REFRESH = process.argv.includes("--refresh");
const OFFLINE = process.argv.includes("--offline");

/** Catégorie « Personnages du Nord »… → région. Les villes d'Essos sont regroupées. */
const REGIONS: [RegExp, string][] = [
  [/^Personnages du Nord$/, "Nord"],
  [/^Personnages d'Au-delà du Mur$/, "Au-delà du Mur"],
  [/^Personnages du Conflans$/, "Conflans"],
  [/^Personnages du Val$/, "Val"],
  [/^Personnages de l'Ouest$/, "Ouest"],
  [/^Personnages du Bief$/, "Bief"],
  [/^Personnages de l'Orage$/, "Terres de l'Orage"],
  [/^Personnages de la Couronne$/, "Terres de la Couronne"],
  [/^Personnages de Dorne$/, "Dorne"],
  [/^Personnages des Îles de Fer$/, "Îles de Fer"],
  [
    /^Personnages (?:d'Essos|de Braavos|de Pentos|de Lys|de Myr|de Tyrosh|de Volantis|de Norvos|de Qohor|de Lorath|de Qarth|de Meereen|de Yunkaï|d'Astapor|de la Baie des Serfs|de la Mer Dothrak|de Lhazar|d'Asshai|des Cités libres)$/,
    "Essos",
  ],
  [/^Personnages (?:des Îles d’Été|de Sothoryos)$/, "Ailleurs"],
];

const RELIGIONS: [RegExp, string][] = [
  [/sept/, "Foi des Sept"],
  [/anciens dieux/, "Anciens Dieux"],
  [/dieu noye/, "Dieu Noyé"],
  [/r'hllor|maitre de la lumiere/, "Maître de la Lumière"],
  [/grand etalon/, "Grand Étalon"],
  [/multiface/, "Dieu Multiface"],
  [/^aucune/, "Aucune"],
];

/** Groupes retenus comme allégeances, en plus des maisons. */
const GROUPS = new Set([
  "Garde de Nuit",
  "Garde Royale",
  "Peuple libre",
  "Fraternité sans Bannières",
  "Second Fils",
  "Immaculés",
  "Sans-Visage",
  "Compagnie Dorée",
  "Foi Militante",
  "Dothrakis",
]);

const FEMININE = /^(Ladies|Reines.*|Princesses|Prostituées|Septas)$/;
const MASCULINE = /^(Lords|Rois.*|Princes|Chevaliers|Mestres|Khals|Septons|Lords Commandant.*|Patrouilleurs.*|Membres de la Garde de Nuit|Garde Royale)$/;

/** Minuscules sans accents, en gardant les tirets et apostrophes. */
function fold(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function slug(title: string): string {
  return normalize(title).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** Le texte lisible d'un champ, sans <small>, références ni modèles. */
/** Titres qui précèdent le nom de celui qui parle : « Mestre Aemon à Jon Snow ». */
const TITLES = /^(?:grand |petit )?(?:mestre|lord|lady|ser|roi|reine|prince|princesse|septa|septon|capitaine|commandant|khal|khaleesi|le|la|les|l')\s*/;

/**
 * La citation d'en-tête de la page ({{Citation|texte|qui|épisode}}), seulement
 * si c'est le personnage lui-même qui parle (les deux premiers mots de « qui »,
 * sans les titres, contiennent un mot de son nom).
 */
function ownQuote(wikitext: string, names: readonly string[]): string | null {
  const [quote, speaker] = templateParams(wikitext, /Citation\b/) ?? [];
  if (!quote || !speaker) return null;
  let who = fold(text(speaker));
  while (TITLES.test(who)) who = who.replace(TITLES, "");
  const first = who.split(/[^a-z0-9-]+/).filter(Boolean).slice(0, 2);
  const own = new Set(names.flatMap((n) => fold(n).split(/[^a-z0-9-]+/)).filter((w) => w.length >= 3));
  if (!first.some((w) => own.has(w))) return null;
  // Une réplique sur plusieurs lignes (chanson, traduction…) tient sur une seule.
  const clean = text(quote)
    .replace(/\s+/g, " ")
    .replace(/^[«"“\s]+|[»"”\s]+$/g, "");
  return clean.length >= 20 && clean.length <= 300 ? clean : null;
}

function text(value: string | undefined): string {
  return plainText((value ?? "").replace(/<small>[\s\S]*?<\/small>/gi, "").replace(/<br\s*\/?>/gi, "\n"))
    .replace(/[ \t]+/g, " ")
    .trim();
}

/** Les éléments d'un champ séparés par des <br/> ou des retours à la ligne. */
function items(value: string | undefined): string[] {
  return (value ?? "")
    .split(/<br\s*\/?>|\n/i)
    .map((l) => l.replace(/^\*+/, "").trim())
    .filter(Boolean);
}

function parseGender(box: Record<string, string>, categories: string[], lead: string[]): Character["gender"] {
  const status = fold(text(box.statut));
  if (/^(vivante|decedee)/.test(status)) return "Féminin";
  if (/^(vivant|decede)\b/.test(status)) return "Masculin";
  if (categories.some((c) => FEMININE.test(c))) return "Féminin";
  if (categories.some((c) => MASCULINE.test(c))) return "Masculin";
  const prose = lead.join(" ");
  // « Elle est interprétée par… » : l'accord suffit.
  if (/interprétée par/.test(prose)) return "Féminin";
  if (/interprété par/.test(prose)) return "Masculin";
  const she = (prose.match(/\b(Elle|elle)\b/g) ?? []).length;
  const he = (prose.match(/\b(Il|il)\b/g) ?? []).length;
  if (she > he) return "Féminin";
  if (he > she) return "Masculin";
  return null;
}

function parseAllegiances(box: Record<string, string>, categories: string[]): string[] {
  const out = new Set<string>();
  const add = (name: string) => {
    // « Maison Baratheon de Peyredragon » → Baratheon ; « Maison de Bronn » → Bronn.
    const house = name.match(/^Maison (?:de |d')?([^(]+?)(?: de .*)?$/);
    if (house) out.add(house[1].trim());
    else if (GROUPS.has(name)) out.add(name);
  };
  for (const target of links(box.allégeance ?? "")) add(target.trim());
  for (const c of categories) add(c);
  return [...out].sort();
}

function parseEpisodes(value: string | undefined): number | null {
  const n = Number.parseInt(text(value), 10);
  if (!Number.isNaN(n)) return n;
  // Un seul épisode : le wiki donne son titre.
  return /\[\[/.test(value ?? "") ? 1 : null;
}

function parseActor(value: string | undefined): string | null {
  const first = items((value ?? "").replace(/<small>[\s\S]*?<\/small>/gi, ""))[0];
  if (!first) return null;
  const link = first.match(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/);
  return (link ? (link[2] ?? link[1]) : text(first)).replace(/\s*\([^)]*\)\s*$/, "").trim() || null;
}

function parseAliases(box: Record<string, string>, name: string, translation: string | undefined): string[] {
  const out = [text(box.nom)];
  for (const line of items(box.surnoms).slice(0, 8)) {
    const alias = text(line);
    if (alias && alias.length <= 32) out.push(alias);
  }
  if (translation) out.push(translation);
  return [...new Set(out)].filter((a) => a && a !== name);
}

async function load(): Promise<Map<string, IntroInfo>> {
  const info = new Map<string, IntroInfo>(!REFRESH && existsSync(CACHE) ? Object.entries(JSON.parse(await readFile(CACHE, "utf8"))) : []);
  if (OFFLINE) return info;
  console.log("Liste des personnages…");
  const titles = await categoryMembers(WIKI, CATEGORY);
  const missing = titles.filter((t) => !info.has(t));
  await mkdir(CACHE_DIR, { recursive: true });
  for (let i = 0; i < missing.length; i += 25) {
    console.log(`  pages ${i + 1} à ${Math.min(i + 25, missing.length)} sur ${missing.length}…`);
    for (const [title, page] of await intros(WIKI, missing.slice(i, i + 25))) info.set(title, page);
    await writeFile(CACHE, JSON.stringify(Object.fromEntries(info)));
  }
  // Les pages retirées de la catégorie depuis la dernière fois.
  for (const title of [...info.keys()]) if (!titles.includes(title)) info.delete(title);
  return info;
}

async function main() {
  const info = await load();
  const entries: Character[] = [];
  const skipped: string[] = [];
  for (const [title, page] of [...info].sort(([a], [b]) => a.localeCompare(b))) {
    const wikitext = page.wikitext.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, "");
    const box = parseInfobox(wikitext, /Infobox[^|}]*/);
    const seasons = [...new Set([...(box.saisons ?? "").matchAll(/\[\[\s*Saison (\d)/gi)].map((m) => Number(m[1])))].sort();
    const episodes = parseEpisodes(box["nbr. apparition"]);
    if (seasons.length === 0 || episodes === null) {
      skipped.push(`${title} (dans aucun épisode)`);
      continue;
    }
    // « Aggo (Saison 6) » : un autre acteur pour le même personnage.
    if (/\(Saison \d\)/.test(title)) {
      skipped.push(`${title} (doublon)`);
      continue;
    }
    // Les phrases sur la série elle-même (saisons, acteur, premier épisode) donneraient la réponse.
    const intro = leadSentences(page.wikitext, 10);
    const lead = intro
      .filter((sentence) => !/personnage (?:principal|récurrent|recurrent|mineur|secondaire)|interprétée? par|fait (?:ses|son) (?:débuts|apparition)|Game of Thrones/i.test(sentence))
      .slice(0, 3);
    const status = fold(text(box.statut));
    const religion = fold(links(box.religion ?? "")[0] ?? text(box.religion));
    const name = title.replace(/\s*\([^)]*\)$/, "");
    const aliases = parseAliases(box, name, page.translation);
    entries.push({
      id: slug(title),
      wiki: title,
      name,
      aliases,
      gender: parseGender(box, page.categories, intro),
      allegiances: parseAllegiances(box, page.categories),
      region: REGIONS.find(([re]) => page.categories.some((c) => re.test(c)))?.[1] ?? null,
      religion: religion ? (RELIGIONS.find(([re]) => re.test(religion))?.[1] ?? null) : null,
      dead: /^decede/.test(status) || (!/^(vivant|incertain)/.test(status) && page.categories.includes("Personnages décédés")),
      seasons,
      episodes,
      actor: parseActor(box.acteur),
      lead,
      quote: ownQuote(page.wikitext, [name, title, ...aliases]),
    });
  }

  // « Grand Septon (avant…) » et « Grand Septon (après…) » : on garde la précision quand le nom seul est en double.
  const count = new Map<string, number>();
  for (const e of entries) count.set(e.name, (count.get(e.name) ?? 0) + 1);
  for (const e of entries) if ((count.get(e.name) ?? 0) > 1) e.name = e.wiki;

  await writeFile(OUT_JSON, JSON.stringify(entries, null, 2) + "\n");

  const report = (label: string, l: Character[], show = (e: Character) => e.id) =>
    l.length && console.log(`\n${label} (${l.length}) :\n  ${l.map(show).join(", ")}`);
  console.log(`\n✓ ${entries.length} personnages écrits dans ${OUT_JSON}`);
  if (skipped.length) console.log(`\nIgnorés (${skipped.length}) : ${skipped.slice(0, 30).join(", ")}${skipped.length > 30 ? "…" : ""}`);
  const known = entries.filter((e) => (e.episodes ?? 0) >= 2);
  report("Genre inconnu (2 épisodes ou plus)", known.filter((e) => !e.gender));
  report("Région inconnue (2 épisodes ou plus)", known.filter((e) => !e.region));

}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
