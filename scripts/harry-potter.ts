/**
 * Importe les personnages de Harry Potter depuis le Wiki Harry Potter (Fandom, en français).
 *
 *   npm run wiki:harry-potter
 *
 * Le wiki compte plus de 2 500 personnages, dont beaucoup ne viennent que des
 * jeux vidéo : on part donc d'une liste choisie à la main (CHARACTERS, plus
 * bas). Les personnages de MINOR ne sortent qu'en mode hardcore.
 *
 * Pour chacun, d'après son infobox : genre, espèce et statut du sang (champ
 * « sang »), maison de Poudlard, groupes (Ordre du Phénix, Mangemorts…),
 * tome de sa première apparition, mort ou vivant, interprète dans les films,
 * patronus, parents et conjoint (pour le Quiz), surnoms et nom anglais (pour
 * la recherche), et les premières phrases de sa page (mode Description).
 *
 * Pas d'images : le serveur d'images du wiki refuse les téléchargements automatiques.
 *
 * Les pages lues sont gardées en cache (node_modules/.cache) : si le réseau
 * coupe, relancer le script reprend où il s'était arrêté. Avec --refresh, on
 * relit tout ; avec --offline, on n'utilise que le cache.
 *
 * Résultat : src/universes/harry-potter/characters.json (ne pas modifier à la
 * main ; les corrections vont dans overrides.ts).
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { links, pages, parseInfobox, plainText, type PageInfo, type Wiki } from "./lib/mediawiki";
import { normalize } from "../src/modes/shared/search";
import { HOUSES, type Character } from "../src/universes/harry-potter/characters";

const WIKI: Wiki = { api: "https://harrypotter.fandom.com/fr/api.php" };
const OUT_JSON = "src/universes/harry-potter/characters.json";
/** Les pages déjà lues (le wiki peut être très lent) : relancer le script reprend là où il s'était arrêté. */
const CACHE = "node_modules/.cache/greg-games/harry-potter/pages.json";
/** --refresh : relit toutes les pages sur le wiki. */
const REFRESH = process.argv.includes("--refresh");
/** --offline : seulement les pages en cache (pour retoucher la lecture des infobox sans réseau). */
const OFFLINE = process.argv.includes("--offline");

/** Les personnages connus de la saga (titres des pages du wiki français). Ne pas retirer d'entrée : les id en dépendent. */
const CHARACTERS = [
  // Le trio et les familles
  "Harry Potter",
  "Ron Weasley",
  "Hermione Granger",
  "Ginny Weasley",
  "Fred Weasley",
  "George Weasley",
  "Percy Weasley",
  "Bill Weasley",
  "Charlie Weasley",
  "Molly Weasley",
  "Arthur Weasley",
  "James Potter",
  "Lily Potter",
  "Vernon Dursley",
  "Pétunia Dursley",
  "Dudley Dursley",
  "Marjorie Dursley",
  "Teddy Lupin",
  // Poudlard
  "Albus Dumbledore",
  "Minerva McGonagall",
  "Severus Rogue",
  "Rubeus Hagrid",
  "Filius Flitwick",
  "Pomona Chourave",
  "Horace Slughorn",
  "Sibylle Trelawney",
  "Remus Lupin",
  "Gilderoy Lockhart",
  "Quirinus Quirrell",
  "Dolores Ombrage",
  "Alastor Maugrey",
  "Argus Rusard",
  "Pompom Pomfresh",
  "Renée Bibine",
  "Cuthbert Binns",
  "Firenze",
  "Wilhelmina Gobe-Planche",
  "Charity Burbage",
  "Amycus Carrow",
  "Alecto Carrow",
  "Phineas Black",
  // Élèves
  "Drago Malefoy",
  "Neville Londubat",
  "Luna Lovegood",
  "Cho Chang",
  "Cedric Diggory",
  "Seamus Finnigan",
  "Dean Thomas",
  "Lavande Brown",
  "Parvati Patil",
  "Padma Patil",
  "Vincent Crabbe",
  "Gregory Goyle",
  "Pansy Parkinson",
  "Olivier Dubois",
  "Angelina Johnson",
  "Katie Bell",
  "Lee Jordan",
  "Colin Crivey",
  "Ernie Macmillan",
  "Justin Finch-Fletchley",
  "Hannah Abbot",
  "Romilda Vane",
  "Cormac McLaggen",
  "Blaise Zabini",
  "Marcus Flint",
  // Fantômes et tableaux
  "Mimi Geignarde",
  "Nick Quasi-Sans-Tête",
  "Peeves",
  "Baron Sanglant",
  "Dame Grise",
  "Moine Gras",
  // Les fondateurs
  "Godric Gryffondor",
  "Salazar Serpentard",
  "Rowena Serdaigle",
  "Helga Poufsouffle",
  // Les Maraudeurs, l'Ordre du Phénix et leurs proches
  "Sirius Black",
  "Peter Pettigrow",
  "Regulus Black",
  "Nymphadora Tonks",
  "Kingsley Shacklebolt",
  "Mondingus Fletcher",
  "Arabella Figg",
  "Elphias Doge",
  "Abelforth Dumbledore",
  "Ariana Dumbledore",
  "Frank Londubat",
  "Alice Londubat",
  "Augusta Londubat",
  "Andromeda Tonks",
  "Ted Tonks",
  // Voldemort et les Mangemorts
  "Tom Jedusor",
  "Lucius Malefoy",
  "Narcissa Malefoy",
  "Bellatrix Lestrange",
  "Barty Croupton Jr.",
  "Fenrir Greyback",
  "Antonin Dolohov",
  "Walden Macnair",
  "Corban Yaxley",
  "Igor Karkaroff",
  "Merope Gaunt",
  // Le ministère et la presse
  "Cornelius Fudge",
  "Rufus Scrimgeour",
  "Pius Thicknesse",
  "Barty Croupton Sr.",
  "Ludo Verpey",
  "Amos Diggory",
  "Mafalda Hopkrik",
  "Rita Skeeter",
  // Le Tournoi des Trois Sorciers
  "Fleur Delacour",
  "Gabrielle Delacour",
  "Viktor Krum",
  "Olympe Maxime",
  // Ailleurs dans le monde des sorciers
  "Gellert Grindelwald",
  "Bathilda Tourdesac",
  "Xenophilius Lovegood",
  "Garrick Ollivander",
  "Nicolas Flamel",
  "Madame Rosmerta",
  "Stan Rocade",
  // Créatures
  "Dobby",
  "Kreattur",
  "Winky",
  "Gripsec",
  "Graup",
  "Aragog",
  "Buck",
  "Nagini",
  "Hedwige",
  "Fumseck",
  "Pattenrond",
  "Miss Teigne",
  "Crockdur",
  "Touffu",
] as const;

/** Personnages secondaires : seulement en mode hardcore. */
const MINOR = [
  "Alicia Spinnet",
  "Dennis Crivey",
  "Susan Bones",
  "Zacharias Smith",
  "Marietta Edgecombe",
  "Michael Corner",
  "Terry Boot",
  "Theodore Nott",
  "Rodolphus Lestrange",
  "Augustus Rookwood",
  "Thorfinn Rowle",
  "Amelia Bones",
  "Bertha Jorkins",
  "Dedalus Diggle",
  "Sturgis Podmore",
  "Emmeline Vance",
  "Morfin Gaunt",
  "Tom Jedusor Sr.",
  "Frank Bryce",
  "Kendra Dumbledore",
  "Walburga Black",
  "Irma Pince",
  "Armando Dippet",
  "Florian Fortarôme",
  "Mykew Gregorovitch",
  "Bane",
  "Grosse dame",
  "Errol",
  "Coquecigrue",
  "Scorpius Malefoy",
  "Albus Potter",
  "Rose Granger-Weasley",
] as const;

const BOOKS = [
  "Harry Potter à l'école des sorciers",
  "Harry Potter et la Chambre des secrets",
  "Harry Potter et le prisonnier d'Azkaban",
  "Harry Potter et la Coupe de feu",
  "Harry Potter et l'Ordre du phénix",
  "Harry Potter et le Prince de sang-mêlé",
  "Harry Potter et les Reliques de la Mort",
].map(normalize);

type CharacterEntry = Character;

/** Minuscules sans accents, en gardant les tirets (« sang-mêlé » → « sang-mele »). */
function fold(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function slug(title: string): string {
  return normalize(title).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** Le texte lisible d'un champ, sans références ni modèles. */
function text(value: string | undefined): string {
  return plainText((value ?? "").replace(/<br\s*\/?>/gi, " ")).replace(/\s+/g, " ").trim();
}

/** Les lignes « *… » d'un champ en liste (une seule ligne s'il n'y a pas de puces). */
function items(value: string | undefined): string[] {
  return (value ?? "")
    .split("\n")
    .map((l) => l.replace(/^\*+/, "").trim())
    .filter(Boolean);
}

const SPECIES: [RegExp, string][] = [
  [/fantome/, "Fantôme"],
  [/esprit frappeur/, "Esprit frappeur"],
  [/elfe de maison/, "Elfe de maison"],
  [/demi-geant/, "Demi-géant"],
  [/geant/, "Géant"],
  [/gobelin/, "Gobelin"],
  [/centaure/, "Centaure"],
  [/hibou|chouette|phenix|hippogriffe|acromantule|acromentule|araignee|serpent|chat|chien|crapaud|rat|dragon|flereur|maledictus/, "Créature"],
  [/sang|moldu|cracmol|sorci|humain/, "Humain"],
];

const STATUS: [RegExp, string][] = [
  [/sang[- ]pure?\b/, "Sang-Pur"],
  [/sang[- ]melee?\b/, "Sang-Mêlé"],
  [/nee?[- ]moldue?\b/, "Né-Moldu"],
  [/cracmol/, "Cracmol"],
  [/moldue?\b/, "Moldu"],
];

const GROUPS: [RegExp, string][] = [
  [/^ordre du phenix$/, "Ordre du Phénix"],
  [/^armee de dumbledore$/, "Armée de Dumbledore"],
  [/^mangemorts?$/, "Mangemorts"],
  [/^ministere de la magie|^bureau des aurors|^departement |^magenmagot|^brigade de police magique/, "Ministère de la Magie"],
];

const STAFF = /professeu?r|directeur|directrice|garde-chasse|concierge|infirmi[eè]re|biblioth[eé]caire/i;

function parseFirstBook(value: string | undefined): number | null {
  const chap = value?.match(/\{\{\s*Chap\s*\|\s*([1-7])x/i);
  if (chap) return Number(chap[1]);
  for (const target of links(value ?? "")) {
    const i = BOOKS.indexOf(normalize(target));
    if (i !== -1) return i + 1;
  }
  return null;
}

/** Le premier interprète des films (pas des jeux vidéo ni de la pièce), sans « (acteur) ». */
function parseActor(value: string | undefined): string | null {
  // Une ligne sans précision, ou précisée « films ».
  const first = items(value).find((line) => {
    const comment = line.match(/\{\{\s*Comment\s*\|(.*?)\}\}/i)?.[1];
    return !comment || /film/i.test(comment);
  });
  if (!first) return null;
  const link = first.match(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/);
  const name = link ? (link[2] ?? link[1]) : text(first);
  return name.replace(/\s*\([^)]*\)\s*$/, "").trim() || null;
}

function parseFamily(value: string | undefined): { relation: string; name: string }[] {
  const out: { relation: string; name: string }[] = [];
  for (const line of items(value)) {
    const target = links(line)[0];
    const relation = line.match(/\{\{\s*Comment\s*\|\s*([^}|]+)\}\}/i)?.[1].trim().toLowerCase();
    if (!target || !relation) continue;
    if (/^(père|mère|époux|épouse|mari|femme|fils|fille|frère|sœur|soeur|parrain|filleul)$/.test(relation)) out.push({ relation, name: target });
  }
  return out;
}

/** Abréviations après lesquelles un point ne termine pas la phrase. */
const ABBREVIATIONS = /(?:^|[\s(])(?:[A-Z]|M|Mr|Mrs|Mme|Mlle|Dr|Jr|Sr|St|Ste|av|apr|J\.-C|etc)\.$/;

/**
 * Les premières phrases de l'introduction de la page (après l'infobox et la
 * citation d'ouverture), en texte : « Dobby est un elfe de maison contraint à
 * servir la famille Malefoy. », … Pour le mode Description.
 */
function parseLead(wikitext: string): string[] {
  const lead = wikitext
    .split(/\n==/)[0]
    .replace(/\{\|[\s\S]*?\|\}/g, "")
    .replace(/__[A-Z]+__/g, "")
    .replace(/^-{4,}/gm, "");
  const paragraphs = plainText(lead)
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !/^[*:#|!;]/.test(l));
  const prose = paragraphs
    .join(" ")
    .replace(/\(\s*[-–,;]?\s*\)/g, "")
    .replace(/\s+([,.)])/g, "$1")
    .replace(/\(\s+/g, "(")
    .replace(/\s+/g, " ")
    .trim();
  const sentences: string[] = [];
  let current = "";
  for (const part of prose.split(/(?<=[.!?…])\s+/)) {
    current = current ? `${current} ${part}` : part;
    if (ABBREVIATIONS.test(current)) continue;
    sentences.push(current);
    current = "";
  }
  if (current) sentences.push(current);
  return sentences.filter((s) => s.length >= 25 && s.length <= 400 && /[.!?…]$/.test(s)).slice(0, 3);
}

function parseAliases(box: Record<string, string>, title: string): string[] {
  const out = [text(box.nom).replace(/[()]/g, " ").replace(/\s+/g, " ").trim()];
  for (const line of items(box.alias).slice(0, 6)) {
    // « Servilus {{comment|par les Maraudeurs}} » : on garde le surnom seul.
    const alias = text(line.replace(/\{\{\s*Comment[^}]*\}\}/gi, ""));
    if (alias && alias.length <= 40) out.push(alias);
  }
  return [...new Set(out)].filter((a) => a && a !== title);
}

async function main() {
  const wanted = [...CHARACTERS.map((t) => ({ title: t, minor: false })), ...MINOR.map((t) => ({ title: t, minor: true }))];
  console.log(`${wanted.length} personnages à lire (les pages sont longues : patience)…`);
  const info = new Map<string, PageInfo>(!REFRESH && existsSync(CACHE) ? Object.entries(JSON.parse(await readFile(CACHE, "utf8"))) : []);
  const missing = OFFLINE ? [] : wanted.map((w) => w.title).filter((t) => !info.has(t));
  await mkdir(dirname(CACHE), { recursive: true });
  for (let i = 0; i < missing.length; i += 10) {
    console.log(`  pages ${i + 1} à ${Math.min(i + 10, missing.length)} sur ${missing.length}…`);
    for (const [title, page] of await pages(WIKI, missing.slice(i, i + 10), "en")) info.set(title, page);
    await writeFile(CACHE, JSON.stringify(Object.fromEntries(info)));
  }

  const entries: CharacterEntry[] = [];
  const skipped: string[] = [];
  const seen = new Set<string>();
  for (const { title, minor } of wanted) {
    const page = info.get(title);
    if (!page) {
      skipped.push(`${title} (page introuvable)`);
      continue;
    }
    if (seen.has(page.title)) {
      skipped.push(`${title} (même page que ${page.title})`);
      continue;
    }
    seen.add(page.title);
    const wikitext = page.wikitext.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, "");
    const box = parseInfobox(wikitext, /Infobox[^|}]*/);
    if (Object.keys(box).length === 0) {
      skipped.push(`${title} (pas d'infobox)`);
      continue;
    }

    const genre = fold(text(box.genre));
    const bloodRaw = fold(`${box.sang ?? ""} ${text(box.sang)}`);
    const species = SPECIES.find(([re]) => re.test(bloodRaw))?.[1] ?? null;
    // « Sang-Pur ou Sang-Mêlé » : on ne sait pas.
    const unsure = /\bou\b/.test(fold(text(box.sang)));
    const status = !unsure && ["Humain", "Demi-géant", "Fantôme"].includes(species ?? "") ? (STATUS.find(([re]) => re.test(bloodRaw))?.[1] ?? null) : null;
    const patronus = text(items(box.patronus)[0]);

    const affiliations = links(box.affiliation ?? "").map((l) => l.trim());
    const categories = [...wikitext.matchAll(/\[\[\s*Catégorie\s*:\s*([^\]|]+)/gi)].map((m) => m[1].trim());
    // La première maison citée : celle des livres passe avant celle des films (Padma Patil).
    const house =
      HOUSES.find((h) => h === affiliations.find((a) => (HOUSES as readonly string[]).includes(a))) ??
      HOUSES.find((h) => categories.some((c) => c === `Élève de ${h}` || c === `Élèves de ${h}`)) ??
      null;

    const groups = new Set<string>();
    for (const a of [...affiliations, ...categories]) {
      const group = GROUPS.find(([re]) => re.test(fold(a)))?.[1];
      if (group) groups.add(group);
    }
    if (affiliations.includes("Poudlard") && STAFF.test(text(box.métier))) groups.add("Personnel de Poudlard");

    const death = text(box.mort);
    entries.push({
      id: slug(title),
      wiki: page.title,
      name: title,
      aliases: [...new Set([...parseAliases(box, title), ...(page.translation ? [page.translation] : [])])].filter((a) => a !== title),
      gender: /^(homme|male|garcon)/.test(genre) ? "Masculin" : /^(femme|femelle|fille)/.test(genre) ? "Féminin" : null,
      blood: text(box.sang),
      species,
      status,
      house,
      groups: [...groups].sort(),
      firstBook: parseFirstBook(box.première ?? box.premiere),
      death: death || null,
      actor: parseActor(box.interprète ?? box.interprete),
      // « Aucun, incapable d'avoir une pensée heureuse » (Voldemort) : pas de patronus.
      patronus: /^(aucun|inconnu)/i.test(patronus) ? null : patronus.replace(/^./, (c) => c.toUpperCase()) || null,
      family: parseFamily(box.famille),
      lead: parseLead(wikitext),
      minor,
    });
  }

  await writeFile(OUT_JSON, JSON.stringify(entries, null, 2) + "\n");

  const report = (label: string, l: CharacterEntry[], show = (e: CharacterEntry) => e.id) =>
    l.length && console.log(`\n${label} (${l.length}) :\n  ${l.map(show).join("\n  ")}`);
  console.log(`\n✓ ${entries.length} personnages écrits dans ${OUT_JSON}`);
  if (skipped.length) console.log(`\nIgnorés (${skipped.length}) :\n  ${skipped.join("\n  ")}`);
  report("Genre inconnu", entries.filter((e) => !e.gender));
  report("Espèce inconnue", entries.filter((e) => !e.species), (e) => `${e.id} : « ${e.blood} »`);
  report("Sang inconnu (humains)", entries.filter((e) => e.species === "Humain" && !e.status), (e) => `${e.id} : « ${e.blood} »`);
  report("Hors des sept tomes", entries.filter((e) => !e.firstBook));
  report("Morts (à vérifier)", entries.filter((e) => e.death), (e) => `${e.id} : ${e.death}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
