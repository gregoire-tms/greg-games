/**
 * Importe les personnages du Marvel Cinematic Universe depuis le Wiki Univers
 * Cinématographique Marvel (Fandom, en français).
 *
 *   npm run wiki:mcu
 *
 * Seuls les personnages vus dans au moins un film du MCU (pas une simple
 * mention ni une photo) sont gardés. Pour chacun, d'après l'introduction de sa
 * page (infobox et catégories) : genre, espèce, groupes (Avengers,
 * S.H.I.E.L.D.…), mort ou vivant, films et année du premier, interprète,
 * noms de code et nom anglais, premières phrases de la page (mode
 * Description).
 *
 * Seule l'introduction de chaque page est lue ; elle est gardée en cache dans
 * node_modules/.cache : si le réseau coupe, relancer le script reprend où il
 * s'était arrêté. Avec --refresh, on relit tout ; avec --offline, on n'utilise
 * que le cache.
 *
 * Pas d'images : le serveur d'images du wiki refuse les téléchargements automatiques.
 *
 * Résultat : src/universes/mcu/characters.json (ne pas modifier à la main ; les
 * corrections vont dans overrides.ts).
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { categoryMembers, intros, leadSentences, links, parseInfobox, plainText, type IntroInfo, type Wiki } from "./lib/mediawiki";
import { normalize } from "../src/modes/shared/search";
import type { Character } from "../src/universes/mcu/characters";

const WIKI: Wiki = { api: "https://marvel-cinematic-universe.fandom.com/fr/api.php" };
const CATEGORY = "Personnages";
const OUT_JSON = "src/universes/mcu/characters.json";
const CACHE_DIR = "node_modules/.cache/greg-games/mcu";
const CACHE = `${CACHE_DIR}/intros.json`;
const REFRESH = process.argv.includes("--refresh");
const OFFLINE = process.argv.includes("--offline");

/** Les films du MCU (titre de la page du wiki → date de sortie en France), dans l'ordre. À compléter à chaque sortie. */
const FILMS: [string, string][] = [
  ["Iron Man (film)", "2008-04-30"],
  ["L'Incroyable Hulk", "2008-07-23"],
  ["Iron Man 2", "2010-04-28"],
  ["Thor (film)", "2011-04-27"],
  ["Captain America : First Avenger", "2011-08-17"],
  ["Avengers (film)", "2012-04-25"],
  ["Iron Man 3", "2013-04-24"],
  ["Thor : Le Monde des ténèbres", "2013-10-30"],
  ["Captain America : Le Soldat de l'hiver", "2014-03-26"],
  ["Les Gardiens de la galaxie (film)", "2014-08-13"],
  ["Avengers : L'Ère d'Ultron", "2015-04-22"],
  ["Ant-Man (film)", "2015-07-14"],
  ["Captain America : Civil War", "2016-04-27"],
  ["Doctor Strange (film)", "2016-10-26"],
  ["Les Gardiens de la galaxie Vol. 2", "2017-04-26"],
  ["Spider-Man : Homecoming", "2017-07-12"],
  ["Thor : Ragnarok", "2017-10-25"],
  ["Black Panther (film)", "2018-02-14"],
  ["Avengers : Infinity War", "2018-04-25"],
  ["Ant-Man et la Guêpe", "2018-07-18"],
  ["Captain Marvel (film)", "2019-03-06"],
  ["Avengers : Endgame", "2019-04-24"],
  ["Spider-Man : Far From Home", "2019-07-03"],
  ["Black Widow (film)", "2021-07-07"],
  ["Shang-Chi et la Légende des Dix Anneaux", "2021-09-01"],
  ["Les Éternels (film)", "2021-11-03"],
  ["Spider-Man : No Way Home", "2021-12-15"],
  ["Doctor Strange in the Multiverse of Madness", "2022-05-04"],
  ["Thor : Love and Thunder", "2022-07-13"],
  ["Black Panther : Wakanda Forever", "2022-11-09"],
  ["Ant-Man et la Guêpe : Quantumania", "2023-02-15"],
  ["Les Gardiens de la galaxie Volume 3", "2023-05-03"],
  ["The Marvels", "2023-11-08"],
  ["Deadpool & Wolverine", "2024-07-24"],
  ["Captain America : Brave New World", "2025-02-12"],
  ["Thunderbolts*", "2025-04-30"],
  ["Les 4 Fantastiques : Premiers pas", "2025-07-23"],
  ["Spider-Man : Brand New Day", "2026-07-29"],
  ["Avengers : Doomsday", "2026-12-16"],
];

/** Pas une vraie apparition : « (mention) », « (photo) », « (scènes coupées) »… */
const NOT_SEEN = /mention|photo|coupée|archive|représentation|image|portrait|affiche|statue|dessin|non crédité.*voix|voix seulement|audio/i;

const SPECIES: [RegExp, string][] = [
  [/^humaine?s?q?$/, "Humain"],
  [/^asgardiens?$/, "Asgardien"],
  [/^geants? des glaces|^jotun/, "Géant des glaces"],
  [/^kree/, "Kree"],
  [/^skrull/, "Skrull"],
  [/^titans?$/, "Titan"],
  [/^eternels?$/, "Éternel"],
  [/^deviants?$/, "Déviant"],
  [/^celestes?$/, "Céleste"],
  [/^inhumains?$/, "Inhumain"],
  [/^mutants?$/, "Mutant"],
  [/^androides?$|^intelligence artificielle|^ia$|^robots?$|^synthezoide|^vision/, "Androïde / IA"],
  [/^flora colossus/, "Flora colossus"],
  [/^zehoberei|^luphomoides?|^krylorien|^centaurien|^sovereign|^souverains?|^xandarien|^ravageur|^chitauri|^dark elf|^elfes? noirs?|^cyborg|^talokanil|^ta lo|^kronien|^lem$|^pluvien|^sakaarien|^demi-mondien|^duckworldien|^f'saki|^taa-an|^vanir|^nains?$|^fuertonas/, "Extraterrestre"],
  [/^entites? (?:mystiques?|cosmiques?)|^enneade|^olympiens?|^demons?|^faltine|^dieux?$/, "Divinité"],
  [/^chiens?|^flerken|^corbeaux|^loups? asgardiens?|^cacatoes|^dragons?$|^ratons? laveurs?/, "Animal"],
];

/** Groupes retenus (titre de la page du wiki → nom affiché). */
const GROUPS: [RegExp, string][] = [
  [/^avengers$/, "Avengers"],
  [/^s\.h\.i\.e\.l\.d\.?$/, "S.H.I.E.L.D."],
  [/^hydra$/, "HYDRA"],
  [/^gardiens de la galaxie$/, "Gardiens de la galaxie"],
  [/^ordre noir$/, "Ordre noir"],
  [/^ravageurs$/, "Ravageurs"],
  [/^dora milaje$/, "Dora Milaje"],
  [/^thunderbolts/, "Thunderbolts"],
  [/^eternels$/, "Éternels"],
  [/^dix anneaux$/, "Dix Anneaux"],
  [/^tva$|^time variance authority/, "TVA"],
  [/^sword$|^s\.w\.o\.r\.d\.?$/, "S.W.O.R.D."],
  [/^maitres des arts mystiques|^kamar-taj$/, "Maîtres des arts mystiques"],
  [/^4 fantastiques|^quatre fantastiques/, "4 Fantastiques"],
  [/^x-men$/, "X-Men"],
];

/** Minuscules sans accents, en gardant tirets et points. */
function fold(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

function slug(title: string): string {
  return normalize(title).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function text(value: string | undefined): string {
  return plainText((value ?? "").replace(/<small>[\s\S]*?<\/small>/gi, "").replace(/<br\s*\/?>/gi, "\n"))
    .replace(/[ \t]+/g, " ")
    .trim();
}

/** Les éléments d'une liste de l'infobox (séparés par <br>, retours à la ligne ou {{Infobox List|…}}). */
function items(value: string | undefined): string[] {
  return (value ?? "")
    .replace(/\{\{\s*Infobox List\s*\|/gi, "")
    .split(/<br\s*\/?>|\n/i)
    .map((l) => l.replace(/^\*+/, "").trim())
    .filter(Boolean);
}

function parseFilms(value: string | undefined, today: string): string[] {
  const out: string[] = [];
  for (const line of items(value)) {
    const target = links(line)[0];
    const note = line.match(/<small>([\s\S]*?)<\/small>/i)?.[1] ?? "";
    const film = FILMS.find(([title]) => fold(title) === fold(target ?? ""));
    if (!film || NOT_SEEN.test(note) || film[1] > today) continue;
    if (!out.includes(film[0])) out.push(film[0]);
  }
  return out.sort((a, b) => FILMS.findIndex(([t]) => t === a) - FILMS.findIndex(([t]) => t === b));
}

function parseActor(value: string | undefined): string | null {
  for (const line of items(value)) {
    const link = line.match(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/);
    if (!link) continue;
    // « (jeune) », « (motion capture) » : on préfère l'interprète principal, cité en premier.
    return (link[2] ?? link[1]).replace(/\s*\([^)]*\)\s*$/, "").trim();
  }
  return null;
}

function parseAliases(box: Record<string, string>, name: string, translation: string | undefined): string[] {
  const out = [text(box.nomcomplet), text(box.nom)];
  for (const line of items(box.autresnoms).slice(0, 8)) {
    const alias = text(line.replace(/'''<u>[^<]*<\/u>'''|<u>[^<]*<\/u>|'''/g, ""));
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
  for (let i = 0; i < missing.length; i += 20) {
    console.log(`  pages ${i + 1} à ${Math.min(i + 20, missing.length)} sur ${missing.length}…`);
    for (const [title, page] of await intros(WIKI, missing.slice(i, i + 20))) info.set(title, page);
    await writeFile(CACHE, JSON.stringify(Object.fromEntries(info)));
  }
  for (const title of [...info.keys()]) if (!titles.includes(title)) info.delete(title);
  return info;
}

async function main() {
  const info = await load();
  const today = new Date().toISOString().slice(0, 10);
  const entries: Character[] = [];
  let noFilm = 0;
  const unknownFilms = new Map<string, number>();
  for (const [title, page] of [...info].sort(([a], [b]) => a.localeCompare(b))) {
    const wikitext = page.wikitext.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, "");
    const box = parseInfobox(wikitext, /Infobox[^|}]*|Personnage[^|}]*/);
    for (const line of items(box.film)) {
      const target = links(line)[0];
      if (target && !FILMS.some(([t]) => fold(t) === fold(target))) unknownFilms.set(target, (unknownFilms.get(target) ?? 0) + 1);
    }
    const films = parseFilms(box.film, today);
    if (films.length === 0) {
      noFilm++;
      continue;
    }
    const genre = fold(text(box.genre));
    const speciesName = fold(links(box.espèce ?? "")[0] ?? text(box.espèce)).replace(/^''|''$/g, "");
    const status = fold(text(box.statut));
    const groups = new Set<string>();
    for (const target of links(box.affiliations ?? "")) {
      const group = GROUPS.find(([re]) => re.test(fold(target)))?.[1];
      if (group) groups.add(group);
    }
    for (const c of page.categories) if (/^Membres des Avengers$/.test(c)) groups.add("Avengers");
    const name = title.replace(/\s*\([^)]*\)$/, "");
    entries.push({
      id: slug(title),
      wiki: title,
      name,
      aliases: parseAliases(box, name, page.translation),
      gender: /^masculin|^homme|^male/.test(genre) ? "Masculin" : /^feminin|^femme|^femelle/.test(genre) ? "Féminin" : page.categories.includes("Personnages féminins") ? "Féminin" : page.categories.includes("Personnages masculins") ? "Masculin" : null,
      species: speciesName ? (SPECIES.find(([re]) => re.test(speciesName))?.[1] ?? null) : null,
      groups: [...groups].sort(),
      dead: status ? /^(decede|mort)/.test(status) : page.categories.includes("Personnages décédés"),
      films,
      firstYear: Number(FILMS.find(([t]) => t === films[0])?.[1].slice(0, 4)),
      actor: parseActor(box.acteur),
      lead: leadSentences(page.wikitext, 3),
    });
  }

  const count = new Map<string, number>();
  for (const e of entries) count.set(e.name, (count.get(e.name) ?? 0) + 1);
  for (const e of entries) if ((count.get(e.name) ?? 0) > 1) e.name = e.wiki;

  await writeFile(OUT_JSON, JSON.stringify(entries, null, 2) + "\n");

  const report = (label: string, l: Character[], show = (e: Character) => e.id) =>
    l.length && console.log(`\n${label} (${l.length}) :\n  ${l.map(show).join(", ")}`);
  console.log(`\n✓ ${entries.length} personnages écrits dans ${OUT_JSON} (${noFilm} sans film ignorés)`);
  const known = entries.filter((e) => e.films.length >= 2);
  report("Genre inconnu (2 films ou plus)", known.filter((e) => !e.gender));
  report("Espèce inconnue (2 films ou plus)", known.filter((e) => !e.species), (e) => e.id);
  const unknown = [...unknownFilms].filter(([, n]) => n >= 3).map(([t, n]) => `${t} (${n})`);
  if (unknown.length) console.log(`\nFilms inconnus (à ajouter dans FILMS s'ils sont du MCU) :\n  ${unknown.join(", ")}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
