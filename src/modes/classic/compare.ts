import type {
  AttributeDef,
  AttributeValue,
  CellResult,
  ClassicConfig,
  Direction,
  Entity,
  Verdict,
} from "./types";

function asList(value: AttributeValue): readonly string[] {
  return Array.isArray(value) ? value : [String(value)];
}

export function formatValue(def: AttributeDef, value: AttributeValue): string {
  if (Array.isArray(value)) return value.join(", ");
  if (def.type === "number" && def.unit) return `${value} ${def.unit}`;
  return String(value);
}

export function compareAttribute(
  def: AttributeDef,
  guess: AttributeValue,
  target: AttributeValue,
): { verdict: Verdict; direction: Direction } {
  switch (def.type) {
    case "multi": {
      const g = new Set(asList(guess));
      const t = new Set(asList(target));
      const common = [...g].filter((v) => t.has(v)).length;
      if (common === g.size && common === t.size) return { verdict: "correct", direction: null };
      return { verdict: common > 0 ? "partial" : "wrong", direction: null };
    }
    case "ordinal": {
      const order = def.order ?? [];
      const gi = order.indexOf(String(guess));
      const ti = order.indexOf(String(target));
      if (gi === ti) return { verdict: "correct", direction: null };
      return { verdict: "wrong", direction: ti > gi ? "up" : "down" };
    }
    case "number": {
      const g = Number(guess);
      const t = Number(target);
      if (g === t) return { verdict: "correct", direction: null };
      return { verdict: "wrong", direction: t > g ? "up" : "down" };
    }
    case "exact":
    default:
      return {
        verdict: String(guess) === String(target) ? "correct" : "wrong",
        direction: null,
      };
  }
}

export function compareEntities(
  config: ClassicConfig,
  guess: Entity,
  target: Entity,
): CellResult[] {
  return config.attributes.map((def) => {
    const g = guess.attrs[def.key];
    const { verdict, direction } = compareAttribute(def, g, target.attrs[def.key]);
    return { key: def.key, verdict, direction, display: formatValue(def, g), values: Array.isArray(g) ? g : [formatValue(def, g)] };
  });
}

/** Minuscules, sans accents ni ponctuation : « Zote le Puissant » → « zote le puissant ». */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Les entités jouables : toutes en mode hardcore, sans les plus obscures sinon. */
export function entityPool(entities: readonly Entity[], hardcore: boolean): readonly Entity[] {
  return hardcore ? entities : entities.filter((e) => !e.hardcoreOnly);
}

/** Les entités dont le nom ou un alias contient la recherche, celles qui commencent par elle en premier. */
export function searchEntities(
  entities: readonly Entity[],
  query: string,
  excludeIds: ReadonlySet<string> = new Set(),
  limit = 8,
): Entity[] {
  const q = normalize(query);
  if (!q) return [];
  const scored: { entity: Entity; score: number }[] = [];
  for (const entity of entities) {
    if (excludeIds.has(entity.id)) continue;
    const names = [entity.name, ...(entity.aliases ?? [])].map(normalize);
    if (names.some((n) => n.startsWith(q))) scored.push({ entity, score: 0 });
    else if (names.some((n) => n.split(" ").some((w) => w.startsWith(q)))) scored.push({ entity, score: 1 });
    else if (names.some((n) => n.includes(q))) scored.push({ entity, score: 2 });
  }
  return scored
    .sort((a, b) => a.score - b.score || a.entity.name.localeCompare(b.entity.name, "fr"))
    .slice(0, limit)
    .map((s) => s.entity);
}

/** Liste les problèmes d'un jeu de données (utilisé par les tests). */
export function validateClassicConfig(config: ClassicConfig): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const names = new Set<string>();
  for (const entity of config.entities) {
    if (ids.has(entity.id)) errors.push(`id en double : ${entity.id}`);
    ids.add(entity.id);
    const n = normalize(entity.name);
    if (names.has(n)) errors.push(`nom en double : ${entity.name}`);
    names.add(n);
    for (const def of config.attributes) {
      const value = entity.attrs[def.key];
      const where = `${entity.name} → ${def.key}`;
      if (value === undefined) {
        errors.push(`${where} : valeur manquante`);
        continue;
      }
      if (def.type === "multi" && (!Array.isArray(value) || value.length === 0))
        errors.push(`${where} : doit être une liste non vide`);
      if (def.type === "number" && typeof value !== "number") errors.push(`${where} : doit être un nombre`);
      if (def.type === "ordinal" && !def.order?.includes(String(value)))
        errors.push(`${where} : « ${String(value)} » absent de l'ordre défini`);
    }
    for (const key of Object.keys(entity.attrs)) {
      if (!config.attributes.some((d) => d.key === key)) errors.push(`${entity.name} : attribut inconnu « ${key} »`);
    }
  }
  return errors;
}
