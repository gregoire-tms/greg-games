import type { ClassicConfig, Entity } from "@/modes/classic/types";

/*
 * Données du mode Classique — Hollow Knight.
 * ⚠️ Première version à faire vérifier par quelqu'un qui connaît le jeu par cœur.
 * Noms : noms anglais officiels, les noms français sont en `aliases` (recherche).
 */

export const ZONES = [
  "Dirtmouth",
  "Forgotten Crossroads",
  "Greenpath",
  "Fog Canyon",
  "Fungal Wastes",
  "City of Tears",
  "Royal Waterways",
  "Crystal Peak",
  "Resting Grounds",
  "Howling Cliffs",
  "Queen's Gardens",
  "Deepnest",
  "Kingdom's Edge",
  "Colosseum of Fools",
  "Ancient Basin",
  "The Hive",
  "White Palace",
  "Godhome",
] as const;
type Zone = (typeof ZONES)[number];

export const ROLES = ["Boss", "PNJ", "Marchand", "Maître du clou", "Rêveur", "Esprit guerrier"] as const;
type Role = (typeof ROLES)[number];

type Genre = "Masculin" | "Féminin" | "Inconnu";

const CONTENUS = ["Jeu de base", "Hidden Dreams", "The Grimm Troupe", "Lifeblood", "Godmaster"] as const;
type Contenu = (typeof CONTENUS)[number];

function perso(
  id: string,
  name: string,
  roles: Role[],
  zones: Zone[],
  genre: Genre,
  contenu: Contenu = "Jeu de base",
  aliases: string[] = [],
): Entity {
  return { id, name, aliases, attrs: { roles, zones, genre, contenu } };
}

const entities: Entity[] = [
  // — PNJ —
  perso("hornet", "Hornet", ["Boss", "PNJ"], ["Greenpath", "Kingdom's Edge", "Deepnest"], "Féminin"),
  perso("quirrel", "Quirrel", ["PNJ"], ["Forgotten Crossroads", "Greenpath", "Fog Canyon", "City of Tears", "Resting Grounds"], "Masculin"),
  perso("zote", "Zote the Mighty", ["PNJ"], ["Greenpath", "Deepnest", "Colosseum of Fools", "Dirtmouth"], "Masculin", "Jeu de base", ["Zote", "Zote le Puissant"]),
  perso(
    "cornifer",
    "Cornifer",
    ["PNJ", "Marchand"],
    ["Dirtmouth", "Forgotten Crossroads", "Greenpath", "Fog Canyon", "Fungal Wastes", "City of Tears", "Royal Waterways", "Crystal Peak", "Resting Grounds", "Howling Cliffs", "Queen's Gardens", "Deepnest", "Kingdom's Edge", "Ancient Basin"],
    "Masculin",
  ),
  perso("iselda", "Iselda", ["Marchand"], ["Dirtmouth"], "Féminin"),
  perso("elderbug", "Elderbug", ["PNJ"], ["Dirtmouth"], "Masculin"),
  perso("sly", "Sly", ["Marchand", "Maître du clou", "Boss"], ["Dirtmouth", "Forgotten Crossroads"], "Masculin", "Jeu de base", ["Nailsage Sly"]),
  perso("salubra", "Salubra", ["Marchand"], ["Forgotten Crossroads"], "Féminin"),
  perso("nailsmith", "Nailsmith", ["PNJ", "Marchand"], ["City of Tears"], "Masculin", "Jeu de base", ["Forgeron"]),
  perso("myla", "Myla", ["PNJ"], ["Crystal Peak"], "Féminin"),
  perso("seer", "Seer", ["PNJ"], ["Resting Grounds"], "Féminin", "Jeu de base", ["Voyante"]),
  perso("cloth", "Cloth", ["PNJ"], ["Fungal Wastes", "Ancient Basin", "Queen's Gardens"], "Féminin"),
  perso("tiso", "Tiso", ["PNJ"], ["Dirtmouth", "Resting Grounds", "Colosseum of Fools"], "Masculin"),
  perso("bardoon", "Bardoon", ["PNJ"], ["Kingdom's Edge"], "Masculin"),
  perso("lemm", "Relic Seeker Lemm", ["Marchand"], ["City of Tears"], "Masculin", "Jeu de base", ["Lemm"]),
  perso("midwife", "Midwife", ["PNJ"], ["Deepnest"], "Féminin", "Jeu de base", ["Sage-femme"]),
  perso("grey-mourner", "Grey Mourner", ["PNJ"], ["Resting Grounds"], "Féminin"),
  perso("jiji", "Confessor Jiji", ["PNJ"], ["Dirtmouth"], "Féminin", "Jeu de base", ["Jiji"]),
  perso("herrah", "Herrah the Beast", ["Rêveur"], ["Deepnest"], "Féminin", "Jeu de base", ["Herrah"]),
  perso("monomon", "Monomon the Teacher", ["Rêveur"], ["Fog Canyon"], "Féminin", "Jeu de base", ["Monomon"]),
  perso("lurien", "Lurien the Watcher", ["Rêveur"], ["City of Tears"], "Masculin", "Jeu de base", ["Lurien"]),
  perso("pale-king", "The Pale King", ["PNJ"], ["White Palace"], "Masculin", "Jeu de base", ["Pale King", "Roi Pâle"]),
  perso("white-lady", "The White Lady", ["PNJ"], ["Queen's Gardens"], "Féminin", "Jeu de base", ["White Lady", "Dame Blanche"]),
  perso("grimm", "Grimm", ["Boss", "PNJ"], ["Dirtmouth"], "Masculin", "The Grimm Troupe", ["Troupe Master Grimm"]),
  perso("brumm", "Brumm", ["PNJ"], ["Dirtmouth", "Deepnest"], "Masculin", "The Grimm Troupe"),
  perso("divine", "Divine", ["Marchand"], ["Dirtmouth"], "Féminin", "The Grimm Troupe"),
  perso("godseeker", "Godseeker", ["PNJ"], ["Godhome"], "Féminin", "Godmaster"),
  perso("mato", "Nailmaster Mato", ["Maître du clou", "Boss"], ["Howling Cliffs"], "Masculin", "Jeu de base", ["Mato"]),
  perso("oro", "Nailmaster Oro", ["Maître du clou", "Boss"], ["Kingdom's Edge"], "Masculin", "Jeu de base", ["Oro"]),
  perso("sheo", "Paintmaster Sheo", ["Maître du clou", "Boss"], ["Greenpath"], "Masculin", "Jeu de base", ["Sheo"]),

  // — Boss —
  perso("false-knight", "False Knight", ["Boss"], ["Forgotten Crossroads"], "Inconnu", "Jeu de base", ["Faux Chevalier"]),
  perso("gruz-mother", "Gruz Mother", ["Boss"], ["Forgotten Crossroads"], "Féminin"),
  perso("brooding-mawlek", "Brooding Mawlek", ["Boss"], ["Forgotten Crossroads"], "Inconnu"),
  perso("vengefly-king", "Vengefly King", ["Boss"], ["Greenpath"], "Masculin"),
  perso("massive-moss-charger", "Massive Moss Charger", ["Boss"], ["Greenpath"], "Inconnu"),
  perso("mantis-lords", "Mantis Lords", ["Boss"], ["Fungal Wastes"], "Féminin", "Jeu de base", ["Seigneurs Mantes"]),
  perso("soul-master", "Soul Master", ["Boss"], ["City of Tears"], "Masculin", "Jeu de base", ["Maître de l'Âme"]),
  perso("dung-defender", "Dung Defender", ["Boss"], ["Royal Waterways"], "Masculin", "Jeu de base", ["Ogrim"]),
  perso("broken-vessel", "Broken Vessel", ["Boss"], ["Ancient Basin"], "Inconnu", "Jeu de base", ["Vaisseau Brisé"]),
  perso("crystal-guardian", "Crystal Guardian", ["Boss"], ["Crystal Peak"], "Inconnu"),
  perso("watcher-knights", "Watcher Knights", ["Boss"], ["City of Tears"], "Inconnu"),
  perso("uumuu", "Uumuu", ["Boss"], ["Fog Canyon"], "Inconnu"),
  perso("nosk", "Nosk", ["Boss"], ["Deepnest"], "Inconnu"),
  perso("traitor-lord", "Traitor Lord", ["Boss"], ["Queen's Gardens"], "Masculin"),
  perso("collector", "The Collector", ["Boss"], ["City of Tears"], "Inconnu", "Jeu de base", ["Collector", "Collectionneur"]),
  perso("hollow-knight", "The Hollow Knight", ["Boss"], ["Forgotten Crossroads"], "Inconnu", "Jeu de base", ["Hollow Knight", "Chevalier Creux"]),
  perso("radiance", "The Radiance", ["Boss"], ["Forgotten Crossroads"], "Inconnu", "Jeu de base", ["Radiance"]),
  perso("grey-prince-zote", "Grey Prince Zote", ["Boss"], ["Dirtmouth"], "Masculin", "Hidden Dreams"),
  perso("white-defender", "White Defender", ["Boss"], ["Royal Waterways"], "Masculin", "Hidden Dreams"),
  perso("hive-knight", "Hive Knight", ["Boss"], ["The Hive"], "Inconnu", "Lifeblood"),
  perso("pure-vessel", "Pure Vessel", ["Boss"], ["Godhome"], "Inconnu", "Godmaster", ["Vaisseau Pur"]),
  perso("sisters-of-battle", "Sisters of Battle", ["Boss"], ["Godhome"], "Féminin", "Godmaster"),

  // — Esprits guerriers (Warrior Dreams) —
  perso("xero", "Xero", ["Boss", "Esprit guerrier"], ["Resting Grounds"], "Masculin"),
  perso("gorb", "Gorb", ["Boss", "Esprit guerrier"], ["Howling Cliffs"], "Masculin"),
  perso("elder-hu", "Elder Hu", ["Boss", "Esprit guerrier"], ["Fungal Wastes"], "Masculin"),
  perso("marmu", "Marmu", ["Boss", "Esprit guerrier"], ["Queen's Gardens"], "Féminin"),
  perso("no-eyes", "No Eyes", ["Boss", "Esprit guerrier"], ["Greenpath"], "Féminin"),
  perso("galien", "Galien", ["Boss", "Esprit guerrier"], ["Deepnest"], "Masculin"),
  perso("markoth", "Markoth", ["Boss", "Esprit guerrier"], ["Kingdom's Edge"], "Masculin"),
];

export const hollowKnightClassic: ClassicConfig = {
  entityLabel: "personnage",
  attributes: [
    { key: "roles", label: "Rôle", type: "multi" },
    { key: "zones", label: "Zones", type: "multi" },
    { key: "genre", label: "Genre", type: "exact" },
    { key: "contenu", label: "Contenu", type: "ordinal", order: CONTENUS },
  ],
  entities,
};
