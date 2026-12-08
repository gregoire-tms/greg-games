/**
 * Petit client pour l'API des wikis MediaWiki (hollowknight.wiki, wikis Fandom…).
 * Réutilisable pour tous les univers : catégories, contenu des pages, images,
 * liens vers les autres langues.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export interface Wiki {
  /** Ex. https://hollowknight.wiki/mw/api.php */
  api: string;
}

const USER_AGENT = "fan-minigames-data-import/0.1";
const BATCH = 50;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Appel brut à l'API, avec une petite pause pour ne pas surcharger le wiki. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- les réponses de l'API ne sont pas typées
export async function call(wiki: Wiki, params: Record<string, string>): Promise<any> {
  const url = new URL(wiki.api);
  for (const [k, v] of Object.entries({ format: "json", formatversion: "2", ...params })) url.searchParams.set(k, v);
  for (let attempt = 1; ; attempt++) {
    await sleep(150);
    let res: Response;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- voir plus haut
    let json: any;
    try {
      res = await fetch(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(300_000) });
      if (res.ok) json = await res.json();
    } catch (error) {
      // Réseau lent ou coupé (délai de connexion dépassé…) : on réessaie un peu plus tard.
      if (attempt >= 6) throw error;
      console.warn(`  réseau : ${(error as Error).message}, nouvel essai dans ${5 * attempt} s…`);
      await sleep(5000 * attempt);
      continue;
    }
    if (json) {
      if (json.error) throw new Error(`${json.error.code}: ${json.error.info}`);
      return json;
    }
    if (attempt >= 3) throw new Error(`HTTP ${res.status} sur ${url}`);
    await sleep(1000 * attempt);
  }
}

/** Les titres des pages (espace principal) d'une catégorie. */
export async function categoryMembers(wiki: Wiki, category: string): Promise<string[]> {
  const titles: string[] = [];
  let cont: Record<string, string> = {};
  do {
    const json = await call(wiki, {
      action: "query",
      list: "categorymembers",
      cmtitle: `Category:${category}`,
      cmnamespace: "0",
      cmlimit: "500",
      ...cont,
    });
    titles.push(...json.query.categorymembers.map((m: { title: string }) => m.title));
    cont = json.continue ?? {};
  } while (Object.keys(cont).length > 0);
  return titles.filter((t) => !t.startsWith(category));
}

/** Le wikitexte d'une page. */
export async function wikitext(wiki: Wiki, title: string): Promise<string> {
  const json = await call(wiki, { action: "parse", page: title, prop: "wikitext", redirects: "1" });
  return json.parse.wikitext as string;
}

export interface PageInfo {
  title: string;
  wikitext: string;
  /** Image principale de la page (nom de fichier sans « File: »). */
  pageImage?: string;
  /** Titre de la page dans une autre langue (ex. le wiki français). */
  translation?: string;
}

/**
 * Contenu, image principale et traduction de plusieurs pages (par lots de 50,
 * ou moins pour des pages longues sur un réseau lent).
 */
export async function pages(wiki: Wiki, titles: readonly string[], lang = "fr", size = BATCH): Promise<Map<string, PageInfo>> {
  const out = new Map<string, PageInfo>();
  for (let i = 0; i < titles.length; i += size) {
    const batch = titles.slice(i, i + size);
    let cont: Record<string, string> = {};
    do {
      const json = await call(wiki, {
        action: "query",
        titles: batch.join("|"),
        redirects: "1",
        prop: "revisions|pageimages|langlinks",
        rvprop: "content",
        rvslots: "main",
        piprop: "name",
        lllang: lang,
        lllimit: "max",
        ...cont,
      });
      // Les redirections : chaque titre demandé reçoit la page vers laquelle il pointe.
      const redirectedFrom = new Map<string, string[]>();
      for (const r of json.query.redirects ?? []) redirectedFrom.set(r.to, [...(redirectedFrom.get(r.to) ?? []), r.from]);
      for (const p of json.query.pages ?? []) {
        if (p.missing) continue;
        const keys = batch.includes(p.title) ? [p.title] : [];
        keys.push(...(redirectedFrom.get(p.title) ?? []));
        for (const key of keys) {
          const prev = out.get(key);
          out.set(key, {
            title: p.title,
            wikitext: p.revisions?.[0]?.slots?.main?.content ?? prev?.wikitext ?? "",
            pageImage: p.pageimage ?? prev?.pageImage,
            translation: p.langlinks?.[0]?.title ?? prev?.translation,
          });
        }
      }
      cont = json.continue ?? {};
    } while (Object.keys(cont).length > 0);
  }
  return out;
}

export interface IntroInfo {
  title: string;
  /** Le wikitexte de l'introduction seulement (infobox comprise), bien plus léger que la page entière. */
  wikitext: string;
  /** Catégories visibles, sans « Catégorie: ». */
  categories: string[];
  /** Titre de la page dans une autre langue. */
  translation?: string;
}

/** Introduction, catégories et traduction de plusieurs pages (par lots de 50), clé : le titre demandé. */
export async function intros(wiki: Wiki, titles: readonly string[], lang = "en"): Promise<Map<string, IntroInfo>> {
  const out = new Map<string, IntroInfo>();
  for (let i = 0; i < titles.length; i += BATCH) {
    const batch = titles.slice(i, i + BATCH);
    let cont: Record<string, string> = {};
    do {
      const json = await call(wiki, {
        action: "query",
        titles: batch.join("|"),
        redirects: "1",
        prop: "revisions|categories|langlinks",
        rvprop: "content",
        rvslots: "main",
        rvsection: "0",
        cllimit: "max",
        clshow: "!hidden",
        lllang: lang,
        lllimit: "max",
        ...cont,
      });
      const redirectedFrom = new Map<string, string[]>();
      for (const r of json.query.redirects ?? []) redirectedFrom.set(r.to, [...(redirectedFrom.get(r.to) ?? []), r.from]);
      for (const p of json.query.pages ?? []) {
        if (p.missing) continue;
        const keys = batch.includes(p.title) ? [p.title] : [];
        keys.push(...(redirectedFrom.get(p.title) ?? []));
        for (const key of keys) {
          const prev = out.get(key);
          out.set(key, {
            title: p.title,
            wikitext: p.revisions?.[0]?.slots?.main?.content ?? prev?.wikitext ?? "",
            categories: [
              ...new Set([...(prev?.categories ?? []), ...(p.categories ?? []).map((c: { title: string }) => c.title.replace(/^[^:]+:/, ""))]),
            ],
            translation: p.langlinks?.[0]?.title ?? prev?.translation,
          });
        }
      }
      cont = json.continue ?? {};
    } while (Object.keys(cont).length > 0);
  }
  return out;
}

/** URL d'une miniature pour chaque fichier, tenant dans un carré de `size` pixels. */
export async function imageUrls(wiki: Wiki, files: readonly string[], size = 160): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const unique = [...new Set(files)];
  for (let i = 0; i < unique.length; i += BATCH) {
    const batch = unique.slice(i, i + BATCH);
    const json = await call(wiki, {
      action: "query",
      titles: batch.map((f) => `File:${f}`).join("|"),
      prop: "imageinfo",
      iiprop: "url",
      iiurlwidth: String(size),
      iiurlheight: String(size),
    });
    const normalized = new Map<string, string>();
    for (const n of json.query.normalized ?? []) normalized.set(n.to, n.from);
    for (const p of json.query.pages ?? []) {
      const info = p.imageinfo?.[0];
      if (!info) continue;
      const asked = (normalized.get(p.title) ?? p.title).replace(/^File:/, "");
      out.set(asked, info.thumburl ?? info.url);
    }
  }
  return out;
}

export async function fetchBytes(url: string): Promise<Buffer> {
  await sleep(100);
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`HTTP ${res.status} en téléchargeant ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

export async function download(url: string, dest: string): Promise<void> {
  const bytes = await fetchBytes(url);
  await mkdir(dirname(dest), { recursive: true });
  await writeFile(dest, bytes);
}

// ————— Lecture du wikitexte —————

/** Découpe un modèle {{...}} en paramètres, en respectant les {{ }} et [[ ]] imbriqués. */
function splitTemplate(body: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (let i = 0; i < body.length; i++) {
    const two = body.slice(i, i + 2);
    if (two === "{{" || two === "[[") {
      depth++;
      current += two;
      i++;
    } else if (two === "}}" || two === "]]") {
      depth--;
      current += two;
      i++;
    } else if (body[i] === "|" && depth === 0) {
      parts.push(current);
      current = "";
    } else {
      current += body[i];
    }
  }
  parts.push(current);
  return parts;
}

/** Trouve le premier modèle dont le nom correspond et renvoie son contenu (sans les accolades). */
export function findTemplate(text: string, name: RegExp): string | null {
  const re = new RegExp(`\\{\\{\\s*(${name.source})`, "i");
  const match = re.exec(text);
  if (!match) return null;
  let depth = 0;
  for (let i = match.index; i < text.length - 1; i++) {
    const two = text.slice(i, i + 2);
    if (two === "{{") {
      depth++;
      i++;
    } else if (two === "}}") {
      depth--;
      i++;
      if (depth === 0) return text.slice(match.index + 2, i - 1);
    }
  }
  return null;
}

/** Les paramètres positionnels du premier modèle `name` : {{Citation|texte|qui}} → ["texte", "qui"]. */
export function templateParams(text: string, name: RegExp): string[] | null {
  const body = findTemplate(text.replace(/<!--[\s\S]*?-->/g, ""), name);
  if (!body) return null;
  return splitTemplate(body)
    .slice(1)
    .filter((part) => !/^\s*[\w ]+\s*=/.test(part))
    .map((part) => part.trim());
}

/** Les paramètres nommés d'une infobox : { area: "[[Greenpath]]", gender: "Female", … }. */
export function parseInfobox(text: string, name: RegExp = /\w+ Infobox[^|}]*/): Record<string, string> {
  const body = findTemplate(text.replace(/<!--[\s\S]*?-->/g, ""), name);
  if (!body) return {};
  const params: Record<string, string> = {};
  for (const part of splitTemplate(body).slice(1)) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    params[part.slice(0, eq).trim().toLowerCase()] = part.slice(eq + 1).trim();
  }
  return params;
}

/** Les cibles des liens [[Cible|texte]] d'un texte. */
export function links(text: string): string[] {
  return [...text.matchAll(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]/g)].map((m) => m[1].trim());
}

/** Les liens de l'introduction d'une page (avant le premier titre), hors modèles et références. */
export function leadLinks(text: string): string[] {
  let lead = text.split(/\n==/)[0].replace(/<!--[\s\S]*?-->/g, "").replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, "");
  for (let i = 0; i < 6; i++) lead = lead.replace(/\{\{[^{}]*\}\}/g, "");
  return links(lead);
}

/** Retire modèles, références et liens pour ne garder que le texte lisible. */
export function plainText(text: string): string {
  let out = text.replace(/<!--[\s\S]*?-->/g, "").replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, "");
  for (let i = 0; i < 5; i++) out = out.replace(/\{\{[^{}]*\}\}/g, "");
  return out
    .replace(/\[\[(?:File|Image|Category|Fichier|Catégorie):[^\]]*\]\]/gi, "")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/'{2,}/g, "");
}

/** Abréviations après lesquelles un point ne termine pas la phrase. */
const ABBREVIATIONS = /(?:^|[\s(])(?:[A-Z]|M|Mr|Mrs|Mme|Mlle|Dr|Jr|Sr|St|Ste|av|apr|J\.-C|etc)\.$/;

/**
 * Les premières phrases de l'introduction de la page (après l'infobox et la
 * citation d'ouverture), en texte : « Dobby est un elfe de maison contraint à
 * servir la famille Malefoy. », … Pour les modes Description.
 */
export function leadSentences(wikitext: string, max = 3): string[] {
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
    // « (russe : Дрейков) », « (عامر خان) » : le nom dans une autre écriture.
    .replace(/\s*\([^()]*[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}][^()]*\)/gu, "")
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
  // « Cet article concerne le frère de… » : un bandeau, pas une description.
  const hatnote = /^(Cet article|Pour (?:l'article|les autres|le personnage)|Ne pas confondre|Voir aussi)/;
  return sentences.filter((s) => s.length >= 25 && s.length <= 400 && /[.!?…]$/.test(s) && !hatnote.test(s)).slice(0, max);
}

export type Gender = "Masculin" | "Féminin" | "Inconnu";

/** Devine le genre d'un personnage d'après les pronoms anglais de sa page (à relire !). */
export function guessGender(text: string): Gender {
  const prose = plainText(text).slice(0, 4000).toLowerCase();
  const count = (re: RegExp) => prose.match(re)?.length ?? 0;
  const she = count(/\b(she|her|hers|herself)\b/g);
  const he = count(/\b(he|him|his|himself)\b/g);
  if (she >= 2 && she > he * 2) return "Féminin";
  if (he >= 2 && he > she * 2) return "Masculin";
  return "Inconnu";
}

export function parseGender(value: string | undefined): Gender | null {
  const v = plainText(value ?? "").trim().toLowerCase();
  if (v.startsWith("female")) return "Féminin";
  if (v.startsWith("male")) return "Masculin";
  return null;
}
