/**
 * Importe les répliques des personnages de Hollow Knight et Silksong pour le
 * mode Citation, depuis le wiki français (fr.hollowknight.wiki).
 *
 *   npm run citations:hollow-knight
 *
 * Pour chaque personnage de wiki.json qui a une page sur le wiki français : la
 * citation d'en-tête ({{Quote|…}}) et les répliques du modèle de dialogues
 * (paramètres « TitleN_DialogueM »), découpées en phrases lisibles. On écarte
 * les répliques trop courtes, trop longues ou qui contiennent le nom du
 * personnage (ça donnerait la réponse).
 *
 * Résultat : src/universes/hollow-knight/citations.json (ne pas modifier à la
 * main ; les répliques à écarter vont dans citation.ts).
 */
import { writeFile } from "node:fs/promises";
import { normalize } from "../src/modes/shared/search";
import { pages, plainText, type Wiki } from "./lib/mediawiki";
import wiki from "../src/universes/hollow-knight/wiki.json";

const EN: Wiki = { api: "https://hollowknight.wiki/mw/api.php" };
const FR: Wiki = { api: "https://fr.hollowknight.wiki/mw/api.php" };
const OUT_JSON = "src/universes/hollow-knight/citations.json";

const MIN_LENGTH = 35;
const MAX_LENGTH = 240;
/** Répliques gardées par personnage, au plus. */
const MAX_QUOTES = 20;

/** Nettoie une réplique : liens, gras, balises, espaces. */
function clean(text: string): string {
  return plainText(text)
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.!?…])/g, (_, p) => (p === "!" || p === "?" ? ` ${p}` : p))
    .replace(/^[*•\-–\s]+/, "")
    .replace(/^["«»“”\s]+|["«»“”\s]+$/g, "")
    .trim();
}

/** Découpe un dialogue en répliques (une par ligne du jeu). */
function lines(dialogue: string): string[] {
  return dialogue
    .replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, "")
    .split(/<br\s*\/?>|\n/i)
    .map(clean)
    .filter(Boolean);
}

/**
 * Le contenu des {{Quote|texte|qui}} (si c'est bien le personnage qui parle) et
 * des paramètres TitleN_DialogueM du modèle de dialogues.
 */
function extract(wikitext: string, names: readonly string[]): string[] {
  const out: string[] = [];
  const own = new Set(names.map(normalize));
  for (const m of wikitext.matchAll(/\{\{\s*Quote\s*\|([^|}]+)(?:\|([^|}]*))?/gi)) {
    const who = normalize(clean(m[2] ?? ""));
    if (!who || own.has(who)) out.push(...lines(m[1]));
  }
  for (const m of wikitext.matchAll(/\|\s*Title\d+_Dialogue\d+\s*=([\s\S]*?)(?=\n\s*\||\n\s*\}\}|$)/g)) out.push(...lines(m[1]));
  return out;
}

/** Les mots du nom qui dévoileraient la réponse (« Zote », « Hornet »…). */
function spoilers(names: readonly string[]): string[] {
  const stop = new Set(["le", "la", "les", "l", "de", "du", "des", "the", "of", "et", "and", "a"]);
  return [...new Set(names.flatMap((n) => normalize(n).split(/[^a-z0-9]+/)))].filter((w) => w.length >= 3 && !stop.has(w));
}

function usable(line: string, banned: readonly string[]): boolean {
  if (line.length < MIN_LENGTH || line.length > MAX_LENGTH) return false;
  if (/[{}[\]|=<>]/.test(line)) return false;
  // Une vraie réplique finit par une ponctuation ; pas les conditions (« Si Hornet a… ») ni les titres (« … : »).
  if (!/[.!?…»"”)]$/.test(line)) return false;
  // Les listes du wiki (« Station de la Reine : … »).
  if (/^[^.!?:]{2,40}\s?:\s/.test(line)) return false;
  const words = new Set(normalize(line).split(/[^a-z0-9]+/));
  return !banned.some((w) => words.has(w));
}

async function main() {
  const entries = wiki as { id: string; wiki: string; name: { en: string; fr: string | null }; games: string[] }[];
  console.log(`${entries.length} personnages : recherche des pages françaises…`);
  const en = await pages(EN, entries.map((e) => e.wiki));
  // Candidats sur le wiki français : la page liée depuis le wiki anglais, puis le même titre qu'en
  // anglais (quand le lien mène à une page d'homonymie, ou qu'il n'y a pas de lien).
  const candidates = new Map<string, string[]>();
  for (const e of entries) {
    const t = en.get(e.wiki)?.translation;
    // Page d'homonymie « Monsieur Champignon » → « Monsieur Champignon (Hollow Knight) ».
    const suffix = e.wiki.match(/\((Hollow Knight|Silksong)\)$/)?.[0] ?? `(${e.games[0]})`;
    const list = [t, t && `${t} ${suffix}`, e.wiki];
    candidates.set(e.id, [...new Set(list.filter((x): x is string => Boolean(x)))]);
  }
  console.log("Lecture des pages du wiki français…");
  const fr = await pages(FR, [...new Set([...candidates.values()].flat())], "en");
  const frTitles = new Map<string, string>();
  for (const [id, list] of candidates) {
    const found = list.find((c) => {
      const text = fr.get(c)?.wikitext;
      return text && !/^\s*\{\{\s*(Disambiguation|Homonymie)/i.test(text);
    });
    if (found) frTitles.set(id, found);
  }
  console.log(`${frTitles.size} pages françaises trouvées`);

  const result: Record<string, string[]> = {};
  const none: string[] = [];
  for (const e of entries) {
    const title = frTitles.get(e.id);
    const text = title ? fr.get(title)?.wikitext : undefined;
    if (!text) continue;
    const names = [e.name.en, e.name.fr ?? "", title ?? "", fr.get(title ?? "")?.title ?? ""].filter(Boolean);
    const banned = spoilers(names);
    const quotes = [...new Set(extract(text, names))].filter((l) => usable(l, banned));
    if (quotes.length === 0) {
      none.push(e.id);
      continue;
    }
    // Les répliques de longueur moyenne d'abord : assez de contexte sans être un pavé.
    const score = (q: string) => Math.abs(q.length - 110);
    result[e.id] = [...quotes].sort((a, b) => score(a) - score(b)).slice(0, MAX_QUOTES);
  }

  await writeFile(OUT_JSON, JSON.stringify(result, null, 2) + "\n");
  const count = Object.values(result).reduce((n, q) => n + q.length, 0);
  console.log(`\n${Object.keys(result).length} personnages, ${count} répliques → ${OUT_JSON}`);
  console.log(`Sans réplique utilisable (${none.length}) : ${none.join(", ")}`);
  console.log(`Sans page française (${entries.length - frTitles.size}) : ${entries.filter((e) => !frTitles.has(e.id)).map((e) => e.id).join(", ")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
