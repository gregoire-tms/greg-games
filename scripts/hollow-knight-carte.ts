/**
 * Importe les lieux du mode Carte de Hollow Knight depuis hollowknight.wiki.
 *
 *   npm run carte:hollow-knight
 *
 * Sur le wiki, beaucoup de pages (objets, ennemis, PNJ…) montrent une capture
 * d'écran d'un endroit et un extrait de la carte du jeu où cet endroit est
 * entouré en rouge (les fichiers « Mapshot HK … »). Le script :
 *   1. reconstitue la carte complète sans cercles (médiane des cartes entières) ;
 *   2. associe chaque capture à son extrait de carte (même nom de fichier, ou
 *      même ligne d'un tableau) ;
 *   3. retrouve l'extrait sur la carte complète, puis le cercle dedans : c'est
 *      la position de la capture ;
 *   4. écrit src/universes/hollow-knight/carte.json et, dans
 *      public/universes/hollow-knight/carte/, la carte et les captures (noms
 *      illisibles : ils ne dévoilent pas la réponse).
 *
 * Les téléchargements et les positions calculées sont gardés en cache dans
 * node_modules/.cache : relancer le script ne refait que ce qui a changé.
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import sharp from "sharp";
import { call, fetchBytes, type Wiki } from "./lib/mediawiki";
import { cleanMap, indexMap, locate, redMarks, type Mark, type Placement } from "./lib/maplocate";

const WIKI: Wiki = { api: "https://hollowknight.wiki/mw/api.php" };
const OUT_JSON = "src/universes/hollow-knight/carte.json";
const IMG_DIR = "public/universes/hollow-knight/carte";
const IMG_URL = "/universes/hollow-knight/carte";
const CACHE = "node_modules/.cache/greg-games/hollow-knight-carte";

/** En dessous, l'extrait n'a sans doute pas été retrouvé sur la carte. */
const MIN_SCORE = 0.45;
/** Taille des captures exportées. */
const SHOT_WIDTH = 1280;
/** Largeur de la carte exportée (l'originale fait 4498 pixels). */
const MAP_WIDTH = 4498;

interface WikiFile {
  name: string;
  url: string;
  width: number;
  height: number;
  sha1: string;
}

interface Pair {
  shot: string;
  map: string;
  page?: string;
}

interface Located {
  placement: Placement | null;
  marks: Mark[];
}

export interface CartePlace {
  id: string;
  picture: string;
  /** Position sur la carte, en pixels de l'image de la carte. */
  x: number;
  y: number;
  /** Fichier du wiki d'où vient la capture (crédit et relecture). */
  file: string;
}

async function allImages(prefix: string): Promise<WikiFile[]> {
  const out: WikiFile[] = [];
  let cont: Record<string, string> = {};
  do {
    const json = await call(WIKI, { action: "query", list: "allimages", aiprefix: prefix, ailimit: "500", aiprop: "url|size|sha1", ...cont });
    out.push(...json.query.allimages);
    cont = json.continue ?? {};
  } while (Object.keys(cont).length > 0);
  return out;
}

const norm = (file: string) => file.replace(/_/g, " ").trim();
const suffix = (file: string) =>
  norm(file)
    .replace(/^(Screenshot|Mapshot) HK /i, "")
    .replace(/\.\w+$/, "")
    .toLowerCase();

/** Identifiant stable d'un lieu, tiré du nom de la capture : « whispering-root-02 ». */
const idOf = (shot: string) =>
  suffix(shot)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * Le point tombe-t-il dans une salle ? Les salles sont remplies de gris, le
 * fond de la carte est noir : un cercle dans le noir veut dire que l'extrait a
 * été mal retrouvé.
 */
function inRoom(map: { data: Buffer; width: number; height: number }, x: number, y: number, r = 8): boolean {
  let lit = 0;
  let total = 0;
  for (let j = Math.max(0, y - r); j <= Math.min(map.height - 1, y + r); j++) {
    for (let i = Math.max(0, x - r); i <= Math.min(map.width - 1, x + r); i++) {
      const p = (j * map.width + i) * 3;
      total++;
      if (Math.max(map.data[p], map.data[p + 1], map.data[p + 2]) > 18) lit++;
    }
  }
  return total > 0 && lit / total >= 0.3;
}

async function cached(file: WikiFile): Promise<Buffer> {
  const path = join(CACHE, "files", `${file.sha1}${extname(file.name)}`);
  if (existsSync(path)) return readFile(path);
  const bytes = await fetchBytes(file.url);
  await mkdir(join(CACHE, "files"), { recursive: true });
  await writeFile(path, bytes);
  return bytes;
}

/** Les lignes de tableau qui ont exactement une capture et un extrait de carte. */
async function tablePairs(mapshots: readonly WikiFile[]): Promise<Pair[]> {
  const titles = new Set<string>();
  for (let i = 0; i < mapshots.length; i += 50) {
    let cont: Record<string, string> = {};
    do {
      const json = await call(WIKI, {
        action: "query",
        prop: "fileusage",
        fulimit: "500",
        funamespace: "0",
        titles: mapshots
          .slice(i, i + 50)
          .map((f) => `File:${f.name}`)
          .join("|"),
        ...cont,
      });
      for (const p of json.query.pages) for (const u of p.fileusage ?? []) titles.add(u.title);
      cont = json.continue ?? {};
    } while (Object.keys(cont).length > 0);
  }
  const pairs: Pair[] = [];
  const list = [...titles];
  for (let i = 0; i < list.length; i += 50) {
    const json = await call(WIKI, { action: "query", prop: "revisions", rvprop: "content", rvslots: "main", titles: list.slice(i, i + 50).join("|") });
    for (const p of json.query.pages) {
      const text: string = p.revisions?.[0]?.slots.main.content ?? "";
      for (const row of text.split(/\n\|-/)) {
        const shots = [...row.matchAll(/(Screenshot[ _]HK[^|\]=\n]+?\.(?:png|jpg))/gi)].map((m) => norm(m[1]));
        const maps = [...row.matchAll(/(Mapshot[ _]HK[^|\]=\n]+?\.(?:png|jpg))/gi)].map((m) => norm(m[1]));
        if (new Set(shots).size === 1 && new Set(maps).size === 1) pairs.push({ shot: shots[0], map: maps[0], page: p.title });
      }
    }
  }
  return pairs;
}

async function main() {
  console.log("Liste des fichiers du wiki…");
  const shots = new Map((await allImages("Screenshot_HK")).map((f) => [norm(f.name), f]));
  const maps = new Map((await allImages("Mapshot_HK")).map((f) => [norm(f.name), f]));
  console.log(`  ${shots.size} captures, ${maps.size} extraits de carte`);

  // 1. La carte complète, sans cercles.
  const full = [...maps.values()].filter((f) => f.width === MAP_WIDTH && f.height > 2800);
  console.log(`Carte complète (médiane de ${full.length} cartes entières)…`);
  const clean = await cleanMap(await Promise.all(full.map(cached)));
  const mapPng = await sharp(clean.data, { raw: { width: clean.width, height: clean.height, channels: 3 } }).png().toBuffer();
  const index = await indexMap(mapPng);

  // 2. Les paires capture ↔ extrait.
  const byName = new Map([...maps.values()].map((m) => [suffix(m.name), norm(m.name)]));
  const pairs: Pair[] = [];
  for (const s of shots.keys()) {
    const m = byName.get(suffix(s));
    if (m) pairs.push({ shot: s, map: m });
  }
  console.log("Lecture des pages qui utilisent les extraits de carte…");
  pairs.push(...(await tablePairs([...maps.values()])));

  // 3. Positions.
  const cachePath = join(CACHE, "positions.json");
  const located: Record<string, Located> = existsSync(cachePath) ? JSON.parse(await readFile(cachePath, "utf8")) : {};
  const mapKey = createHash("sha1").update(mapPng).digest("hex").slice(0, 8);
  const rejected: Record<string, string[]> = {};
  const reject = (why: string, what: string) => (rejected[why] ??= []).push(what);
  const points = new Map<string, { x: number; y: number; pair: Pair }[]>();
  const weak: string[] = [];

  const unique = [...new Set(pairs.map((p) => p.map))];
  console.log(`Recherche de ${unique.length} extraits sur la carte…`);
  let done = 0;
  for (const name of unique) {
    const file = maps.get(name);
    if (!file) continue;
    const key = `${mapKey}:${file.sha1}`;
    if (!located[key]) {
      const png = await cached(file);
      located[key] = { placement: await locate(index, png, file.width), marks: await redMarks(png) };
      if (++done % 20 === 0) {
        console.log(`  ${done}…`);
        await mkdir(CACHE, { recursive: true });
        await writeFile(cachePath, JSON.stringify(located));
      }
    }
  }
  await mkdir(CACHE, { recursive: true });
  await writeFile(cachePath, JSON.stringify(located));

  for (const pair of pairs) {
    const shot = shots.get(pair.shot);
    const file = maps.get(pair.map);
    if (!shot || !file) {
      reject("fichier introuvable", `${pair.shot} / ${pair.map}`);
      continue;
    }
    const ratio = shot.width / shot.height;
    if (ratio < 1.7 || ratio > 1.8 || shot.width < 1280) {
      reject("pas une capture 16:9 en haute définition", pair.shot);
      continue;
    }
    const { placement, marks } = located[`${mapKey}:${file.sha1}`];
    if (!placement || placement.score < MIN_SCORE) {
      reject("extrait introuvable sur la carte", `${pair.map} (${placement?.score.toFixed(2)})`);
      continue;
    }
    if (marks.length !== 1) {
      reject(marks.length ? "plusieurs cercles rouges" : "aucun cercle rouge", pair.map);
      continue;
    }
    const x = Math.round(placement.x + marks[0].x * placement.scale);
    const y = Math.round(placement.y + marks[0].y * placement.scale);
    if (!inRoom(clean, x, y)) {
      reject("cercle hors des salles de la carte (extrait mal retrouvé)", `${pair.map} (${placement.score.toFixed(2)})`);
      continue;
    }
    if (placement.score < 0.6) weak.push(`${idOf(pair.shot)} (${placement.score.toFixed(2)})`);
    points.set(pair.shot, [...(points.get(pair.shot) ?? []), { x, y, pair }]);
  }

  // Une même capture associée à deux endroits différents : on ne sait pas lequel est le bon.
  const places: CartePlace[] = [];
  for (const [shot, list] of points) {
    const far = list.some((p) => Math.hypot(p.x - list[0].x, p.y - list[0].y) > 60);
    if (far) {
      reject("capture associée à plusieurs endroits", shot);
      continue;
    }
    const id = idOf(shot);
    const digest = createHash("sha256").update(`gg-carte:${id}`).digest("hex");
    places.push({ id, picture: `${IMG_URL}/${digest.slice(0, 12)}.webp`, x: list[0].x, y: list[0].y, file: shot });
  }
  places.sort((a, b) => a.id.localeCompare(b.id));
  if (new Set(places.map((p) => p.id)).size !== places.length) throw new Error("Deux lieux ont le même identifiant");

  // 4. Images.
  await mkdir(IMG_DIR, { recursive: true });
  const mapOut = join(IMG_DIR, "hallownest.webp");
  await sharp(mapPng).webp({ quality: 82 }).toFile(mapOut);
  console.log(`Captures (${places.length})…`);
  const keep = new Set(["hallownest.webp"]);
  for (const place of places) {
    const name = place.picture.split("/").pop()!;
    keep.add(name);
    const dest = join(IMG_DIR, name);
    if (existsSync(dest)) continue;
    await sharp(await cached(shots.get(place.file)!))
      .resize(SHOT_WIDTH)
      .webp({ quality: 72 })
      .toFile(dest);
  }
  for (const f of await readdir(IMG_DIR)) if (!keep.has(f)) await unlink(join(IMG_DIR, f));

  await writeFile(OUT_JSON, JSON.stringify({ map: { src: `${IMG_URL}/hallownest.webp`, width: clean.width, height: clean.height }, places }, null, 2) + "\n");

  console.log(`\n${places.length} lieux → ${OUT_JSON}`);
  console.log(`Placements les moins sûrs, à vérifier (${weak.length}) : ${weak.join(", ")}`);
  for (const [why, list] of Object.entries(rejected)) {
    console.log(`\nRefusés : ${why} (${list.length})`);
    console.log("  " + [...new Set(list)].slice(0, 40).join(", ") + (list.length > 40 ? ", …" : ""));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
