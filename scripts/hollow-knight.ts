/**
 * Importe les personnages de Hollow Knight et Silksong depuis hollowknight.wiki.
 *
 *   npm run wiki:hollow-knight            → met à jour wiki.json + télécharge les images manquantes
 *   npm run wiki:hollow-knight -- --force → retélécharge toutes les images
 *
 * Résultat : src/universes/hollow-knight/wiki.json (relu et corrigé à la main
 * dans overrides.ts) et, dans public/universes/hollow-knight/ :
 *   <id>.png                    vignette (recherche, tableau des essais)
 *   images/<empreinte>.webp     image en pied du mode Zoom (nom illisible : ne dévoile pas la réponse)
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readdir, readFile, unlink, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import {
  categoryMembers,
  download,
  fetchBytes,
  guessGender,
  imageUrls,
  leadLinks,
  links,
  pages,
  parseGender,
  parseInfobox,
  wikitext,
  type Gender,
  type Wiki,
} from "./lib/mediawiki";
import { makeCloseup } from "./lib/closeup";

const WIKI: Wiki = { api: "https://hollowknight.wiki/mw/api.php" };
const OUT_JSON = "src/universes/hollow-knight/wiki.json";
const IMG_DIR = "public/universes/hollow-knight";
const IMG_URL = "/universes/hollow-knight";
const FORCE = process.argv.includes("--force");

type Game = "Hollow Knight" | "Silksong";

/** Pages ignorées : ce sont des listes, pas des personnages. */
const EXCLUDE = new Set(["Unnamed NPCs (Hollow Knight)", "Dreamers", "Spirits"]);

/** Personnages génériques, anonymes ou très secondaires : réservés au mode hardcore. */
const OBSCURE = new Set([
  "Grub",
  "Unnamed Moth",
  "Flea",
  "Flea Caravan",
  "Beastlings",
  "Broodling",
  "Cogwork Statues",
  "Snail Shamans (Silksong)",
  "Unnamed Skarr",
  "Bay Hermit Crab",
  "Mask Maker (Silksong)",
  "Thistlewind",
  "Conductor Ballador",
]);
const OBSCURE_PATTERN = /Pilgrim/;

/** Sections des pages « NPCs » dont les PNJ sont réservés au mode hardcore (sauf correction dans overrides.ts). */
const HARDCORE_SECTIONS = new Set(["Miscellaneous", "Pilgrims", ""]);

/** Variantes (boss de rêve, versions Godhome, retours en acte 3…) rattachées au personnage principal. */
const MERGE: Record<string, string[]> = {
  "Hornet Protector": ["Hornet (Hollow Knight)"],
  "Hornet Sentinel": ["Hornet (Hollow Knight)"],
  "Great Nailsage Sly": ["Sly"],
  "Brothers Oro & Mato": ["Nailmaster Oro", "Nailmaster Mato"],
  "Paintmaster Sheo": ["Nailmaster Sheo"],
  "Nightmare King Grimm": ["Troupe Master Grimm"],
  "Absolute Radiance": ["The Radiance"],
  "Failed Champion": ["False Knight"],
  "Lost Kin": ["Broken Vessel"],
  "Soul Tyrant": ["Soul Master"],
  "Winged Nosk": ["Nosk"],
  "Enraged Guardian": ["Crystal Guardian"],
  "Mister Mushroom (Silksong)": ["Mister Mushroom (Hollow Knight)"],
  "Lost Garmond": ["Garmond and Zaza"],
  "Lost Lace": ["Lace"],
  "Tormented Trobbio": ["Trobbio"],
};

/** Sections des pages « NPCs » du wiki → rôle affiché dans le jeu. */
const SECTION_ROLE: Record<string, string> = {
  Merchants: "Marchand",
  Nailmasters: "Maître du clou",
  Wanderers: "Voyageur",
  "Quest NPCs": "Quête",
  Miscellaneous: "PNJ",
};

const PACKS = ["Hidden Dreams", "The Grimm Troupe", "Lifeblood", "Godmaster"];

interface Draft {
  base: string;
  titles: Set<string>;
  games: Set<Game>;
  roles: Set<string>;
  sections: Set<string>;
  npc: boolean;
}

interface Entry {
  id: string;
  wiki: string;
  name: { en: string; fr: string | null };
  games: Game[];
  roles: string[];
  zones: { en: string; fr: string | null }[];
  gender: Gender;
  genderSource: "infobox" | "pronoms";
  zonesSource: "infobox" | "intro";
  apparition: string;
  /** Réservé au mode hardcore, et pourquoi. */
  hardcore: string | null;
  image: string | null;
  /** Mode Zoom : l'image en pied et le point où zoomer (0-1). null si le wiki n'a pas d'image détourée. */
  closeup: { src: string; focus: { x: number; y: number } } | null;
}

const stripGame = (title: string) => title.replace(/ \((Hollow Knight|Silksong)\)$/, "");

function slug(title: string): string {
  return stripGame(title)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, "and")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Lit une page « NPCs (…) » : section de chaque PNJ et nom de son icône. */
function readNpcIndex(text: string) {
  const section = new Map<string, string>();
  const icon = new Map<string, string>();
  let current = "";
  for (const line of text.split("\n")) {
    const heading = line.match(/^==\s*([^=]+?)\s*==\s*$/);
    if (heading) {
      current = heading[1];
      continue;
    }
    for (const m of line.matchAll(/\[\[File:([^|\]]+)\|[^\]]*?link=([^|\]]+)/g)) {
      const title = m[2].replace(/_/g, " ").trim();
      icon.set(title, m[1].trim());
      section.set(title, current);
    }
    for (const t of links(line)) if (!section.has(t)) section.set(t, current);
  }
  // {{Steel Soul Icon Mini|…}} [[Titre]] : PNJ qu'on ne croise qu'en mode Âme d'acier.
  const steelSoul = new Set([...text.matchAll(/\{\{Steel Soul Icon Mini\|[^}]*\}\}\s*\[\[([^|\]]+)/g)].map((m) => m[1].trim()));
  return { section, icon, steelSoul };
}

/** Les extensions marquées par {{HK CP Icon Mini|<pack>}} [[Titre]]. */
function readPacks(text: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of text.matchAll(/\{\{HK CP Icon Mini\|([^}|]+)\}\}\s*\[\[([^|\]]+)/g)) {
    if (!out.has(m[2].trim())) out.set(m[2].trim(), m[1].trim());
  }
  return out;
}

/** Pourquoi un personnage est réservé au mode hardcore (null s'il est assez connu). */
function hardcoreReason(d: Draft): string | null {
  const titles = [d.base, ...d.titles];
  if (titles.some((t) => OBSCURE.has(t) || OBSCURE_PATTERN.test(t))) return "générique ou anonyme";
  if (d.sections.has("Steel Soul")) return "mode Âme d'acier seulement";
  if (d.roles.has("Boss")) return null;
  if ([...d.sections].every((s) => HARDCORE_SECTIONS.has(s))) return "PNJ secondaire";
  return null;
}

async function main() {
  console.log("Lecture des catégories…");
  const sources: { title: string; game: Game; kind: "npc" | "boss" }[] = [];
  for (const [category, game, kind] of [
    ["NPCs (Hollow Knight)", "Hollow Knight", "npc"],
    ["Bosses (Hollow Knight)", "Hollow Knight", "boss"],
    ["NPCs (Silksong)", "Silksong", "npc"],
    ["Bosses (Silksong)", "Silksong", "boss"],
  ] as const) {
    for (const title of await categoryMembers(WIKI, category)) sources.push({ title, game, kind });
  }
  const areaGame = new Map<string, Game>();
  for (const a of await categoryMembers(WIKI, "Areas (Hollow Knight)")) areaGame.set(a, "Hollow Knight");
  for (const a of await categoryMembers(WIKI, "Areas (Silksong)")) areaGame.set(a, "Silksong");
  const areaTitles = [...areaGame.keys()];
  const areaSet = new Set(areaTitles);

  const hkIndex = readNpcIndex(await wikitext(WIKI, "NPCs (Hollow Knight)"));
  const ssIndex = readNpcIndex(await wikitext(WIKI, "NPCs (Silksong)"));
  const npcPacks = readPacks(await wikitext(WIKI, "NPCs (Hollow Knight)"));
  const bossPacks = readPacks(await wikitext(WIKI, "Bosses (Hollow Knight)"));

  // Regroupe les pages par personnage.
  const drafts = new Map<string, Draft>();
  for (const { title, game, kind } of sources) {
    if (EXCLUDE.has(title)) continue;
    for (const base of MERGE[title] ?? [title]) {
      const d = drafts.get(base) ?? { base, titles: new Set(), games: new Set(), roles: new Set(), sections: new Set(), npc: false };
      d.titles.add(title);
      d.games.add(game);
      if (kind === "boss") d.roles.add("Boss");
      if (kind === "npc") {
        if (title === base) d.npc = true;
        const index = game === "Hollow Knight" ? hkIndex : ssIndex;
        const section = index.section.get(title) ?? "";
        d.sections.add(index.steelSoul.has(title) ? "Steel Soul" : section);
        d.roles.add(SECTION_ROLE[section] ?? "PNJ");
      }
      drafts.set(base, d);
    }
  }

  console.log(`${drafts.size} personnages. Lecture des pages…`);
  const allTitles = [...new Set([...drafts.values()].flatMap((d) => [...d.titles, d.base]))];
  const info = await pages(WIKI, allTitles);
  const areaInfo = await pages(WIKI, areaTitles);
  const zoneName = (area: string) => ({
    en: stripGame(area),
    fr: areaInfo.get(area)?.translation ? stripGame(areaInfo.get(area)!.translation!) : null,
  });

  // Les infobox pointent souvent vers un lieu précis (« Soul Sanctum ») : on remonte à sa zone (« City of Tears »).
  const locationField = (title: string) => {
    const box = parseInfobox(info.get(title)?.wikitext ?? "");
    return [box.area, box.location, box.areas, box.locations].filter(Boolean).join(" ");
  };
  const places = new Set<string>();
  for (const d of drafts.values())
    for (const t of [d.base, ...d.titles]) for (const l of links(locationField(t))) if (!areaSet.has(l)) places.add(l);
  const placeInfo = await pages(WIKI, [...places]);
  const parentArea = new Map<string, string>();
  for (const [place, p] of placeInfo) {
    const box = parseInfobox(p.wikitext);
    const candidates = [
      p.title, // redirection directe vers une zone
      ...links([box.area, box.location].filter(Boolean).join(" ")),
      ...leadLinks(p.wikitext),
      ...links(box.connection ?? ""),
    ];
    const parent = candidates.find((l) => areaSet.has(l));
    if (parent) parentArea.set(place, parent);
  }

  const entries: Entry[] = [];
  const usedIds = new Set<string>();
  const enNames = new Map<string, number>();
  for (const d of drafts.values()) enNames.set(stripGame(d.base), (enNames.get(stripGame(d.base)) ?? 0) + 1);
  const imageFiles = new Map<string, string>();
  /** Image principale de la page (en pied, détourée) : source du mode Zoom. */
  const closeupFiles = new Map<string, string>();
  for (const d of drafts.values()) {
    // Même nom dans les deux jeux (ex. Mask Maker) : on garde « (Silksong) » pour les distinguer.
    const ambiguous = (enNames.get(stripGame(d.base)) ?? 0) > 1;
    let id = slug(d.base);
    if (usedIds.has(id) || (ambiguous && d.base.endsWith("(Silksong)"))) id += "-silksong";
    usedIds.add(id);
    const page = info.get(d.base);
    const text = page?.wikitext ?? "";

    // Zones : liens vers des zones dans les champs area/location des infobox.
    const zones = new Map<string, { en: string; fr: string | null }>();
    const zoneGames = new Set<Game>();
    let various = false;
    for (const title of [d.base, ...d.titles]) {
      const raw = locationField(title);
      if (/various/i.test(raw)) various = true;
      for (const target of links(raw)) {
        const area = areaSet.has(target) ? target : parentArea.get(target);
        if (area) {
          zones.set(stripGame(area), zoneName(area));
          zoneGames.add(areaGame.get(area)!);
        }
      }
    }
    // Presque tous les boss ont une version dans Godhome : on ne garde Godhome que s'il n'y a rien d'autre.
    if (zones.size > 1) zones.delete("Godhome");
    if (zones.size === 0 && various) zones.set("Plusieurs zones", { en: "Various", fr: "Plusieurs zones" });
    // Dernier recours : les zones citées dans l'introduction de la page.
    let zonesFromLead = false;
    if (zones.size === 0) {
      for (const target of leadLinks(text)) {
        if (areaSet.has(target)) zones.set(stripGame(target), zoneName(target));
      }
      zonesFromLead = zones.size > 0;
    }

    const box = parseInfobox(text);
    const infoboxGender = parseGender(box.gender);
    const gender: Gender = infoboxGender ?? guessGender(text);

    // Un personnage vu dans une zone de l'autre jeu (ex. la Mémoire rouge de Silksong) apparaît dans les deux.
    for (const g of zoneGames) d.games.add(g);
    const games = [...d.games].sort() as Game[];
    let apparition = "Jeu de base";
    if (!d.games.has("Hollow Knight")) apparition = "Silksong";
    else {
      const pack = d.npc ? npcPacks.get(d.base) : bossPacks.get(d.base);
      if (pack && PACKS.includes(pack)) apparition = pack;
    }

    const index = d.games.has("Hollow Knight") ? hkIndex : ssIndex;
    const file =
      index.icon.get(d.base) ?? [...d.titles].map((t) => (d.games.has("Hollow Knight") ? hkIndex : ssIndex).icon.get(t)).find(Boolean) ?? page?.pageImage;
    if (file) imageFiles.set(id, file);
    if (page?.pageImage) closeupFiles.set(id, page.pageImage);

    entries.push({
      id,
      wiki: d.base,
      name: {
        en: ambiguous ? (page?.title ?? d.base) : stripGame(page?.title ?? d.base),
        fr: page?.translation ? stripGame(page.translation) : null,
      },
      games,
      roles: [...d.roles].sort((a, b) => (a === "Boss" ? -1 : b === "Boss" ? 1 : a.localeCompare(b, "fr"))),
      zones: [...zones.values()],
      gender,
      genderSource: infoboxGender ? "infobox" : "pronoms",
      zonesSource: zonesFromLead ? "intro" : "infobox",
      apparition,
      hardcore: hardcoreReason(d),
      image: null,
      closeup: null,
    });
  }

  console.log(`Images : ${imageFiles.size} à vérifier…`);
  const urls = await imageUrls(WIKI, [...imageFiles.values()], 160);
  for (const entry of entries) {
    const file = imageFiles.get(entry.id);
    const url = file ? urls.get(file) : undefined;
    if (!url) continue;
    const ext = extname(new URL(url).pathname).toLowerCase() || ".png";
    const dest = join(IMG_DIR, `${entry.id}${ext}`);
    if (FORCE || !existsSync(dest)) await download(url, dest);
    entry.image = `${IMG_URL}/${entry.id}${ext}`;
  }

  console.log(`Gros plans : ${closeupFiles.size} à vérifier…`);
  const rejected: string[] = [];
  const sourceUrls = await imageUrls(WIKI, [...closeupFiles.values()], 600);
  const previous = new Map<string, Entry["closeup"]>(
    existsSync(OUT_JSON) ? (JSON.parse(await readFile(OUT_JSON, "utf8")) as Entry[]).map((e) => [e.id, e.closeup ?? null]) : [],
  );
  for (const entry of entries) {
    const file = closeupFiles.get(entry.id);
    const url = file ? sourceUrls.get(file) : undefined;
    if (!url) continue;
    // Nom illisible : la réponse ne doit pas apparaître dans l'adresse de l'image.
    const digest = createHash("sha256").update(`gg-zoom:${entry.id}`).digest("hex");
    const out = `images/${digest.slice(0, 12)}.webp`;
    const src = `${IMG_URL}/${out}`;
    const kept = previous.get(entry.id);
    if (!FORCE && kept?.src === src && existsSync(join(IMG_DIR, out))) {
      entry.closeup = kept;
      continue;
    }
    const result = await makeCloseup(await fetchBytes(url), join(IMG_DIR, out), parseInt(digest.slice(12, 20), 16));
    if ("reason" in result) rejected.push(`${entry.id} (${result.reason})`);
    else entry.closeup = { src, focus: result.focus };
  }

  // Supprime les images des personnages qui ne sont plus dans la liste.
  const keep = new Set(
    entries.flatMap((e) => [e.image, e.closeup?.src]).filter(Boolean).map((p) => p!.slice(IMG_URL.length + 1)),
  );
  for (const sub of ["", "images"]) {
    const dir = join(IMG_DIR, sub);
    if (!existsSync(dir)) continue;
    for (const file of await readdir(dir, { withFileTypes: true })) {
      const rel = sub ? `${sub}/${file.name}` : file.name;
      if (file.isFile() && !keep.has(rel)) await unlink(join(dir, file.name));
    }
  }

  entries.sort((a, b) => a.id.localeCompare(b.id));
  await writeFile(OUT_JSON, JSON.stringify(entries, null, 2) + "\n");

  const missing = (label: string, list: typeof entries) =>
    list.length && console.log(`\n${label} (${list.length}) :\n  ${list.map((e) => e.id).join(", ")}`);
  console.log(`\n✓ ${entries.length} personnages écrits dans ${OUT_JSON}`);
  missing("Sans zone", entries.filter((e) => e.zones.length === 0));
  missing("Genre inconnu", entries.filter((e) => e.gender === "Inconnu"));
  missing("Sans image", entries.filter((e) => !e.image));
  missing("Sans gros plan", entries.filter((e) => !e.closeup));
  if (rejected.length) console.log(`
Images refusées pour le mode Zoom :
  ${rejected.join(", ")}`);
  console.log(`
Mode normal : ${entries.filter((e) => !e.hardcore).length} · mode hardcore : ${entries.length}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
