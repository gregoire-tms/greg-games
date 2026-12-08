/**
 * Corrections manuelles par-dessus les données importées du wiki (wiki.json).
 * Le script d'import ne touche jamais ce fichier : c'est ici qu'on corrige.
 *
 * Les zones s'écrivent avec leur nom anglais (celui du wiki), elles sont
 * traduites automatiquement à l'affichage.
 */

export type Game = "Hollow Knight" | "Silksong";
export type Genre = "Masculin" | "Féminin" | "Inconnu";

export interface Override {
  /** Retirer complètement ce personnage du jeu. */
  exclude?: boolean;
  name?: string;
  aliases?: string[];
  games?: Game[];
  /** Remplace les rôles importés. */
  roles?: string[];
  /** S'ajoute aux rôles importés. */
  addRoles?: string[];
  zones?: string[];
  gender?: Genre;
  apparition?: string;
  /**
   * true : réservé au mode hardcore ; false : aussi en mode normal.
   * Sans valeur, c'est le classement du script d'import qui s'applique (champ `hardcore` de wiki.json).
   */
  hardcore?: boolean;
}

const WARRIOR_DREAM: Override = { addRoles: ["Esprit guerrier"] };
/** PNJ « secondaires » pour le wiki, mais que tout joueur connaît. */
const KNOWN: Override = { hardcore: false };

export const OVERRIDES: Record<string, Override> = {
  // — Jeux —
  hornet: { games: ["Hollow Knight", "Silksong"] }, // héroïne de Silksong

  // — Zones absentes ou trop vagues sur le wiki —
  cornifer: { zones: ["Various"] },
  "zote-the-mighty": { zones: ["Various"] },
  "last-stag": { zones: ["Various"] },
  "bell-eater": { zones: ["Various"] }, // dans les Bellways
  "the-hunter": { zones: ["Greenpath"] },
  "blue-child-joni": { zones: ["Howling Cliffs"], hardcore: false },
  "fluke-hermit": { zones: ["Royal Waterways"] },
  nymm: { zones: ["Dirtmouth"] },
  "the-traitors-child": { zones: ["Queen's Gardens"] },
  beastlings: { zones: ["Various"] }, // dans les Bellways
  "conductor-ballador": { zones: ["High Halls"] },
  "flea-caravan": { zones: ["The Marrow", "Greymoor", "Blasted Steps", "Putrified Ducts"] },
  thistlewind: { zones: ["Resting Grounds"] }, // Clairière des Esprits

  // — Rôles —
  "herrah-the-beast": { roles: ["Rêveur"], hardcore: false },
  "lurien-the-watcher": { roles: ["Rêveur"], zones: ["City of Tears"], hardcore: false },
  "monomon-the-teacher": { roles: ["Rêveur"], zones: ["Fog Canyon"], hardcore: false },
  xero: WARRIOR_DREAM,
  gorb: WARRIOR_DREAM,
  "elder-hu": WARRIOR_DREAM,
  marmu: WARRIOR_DREAM,
  "no-eyes": WARRIOR_DREAM,
  galien: WARRIOR_DREAM,
  markoth: WARRIOR_DREAM,

  // — Genres devinés de travers à partir des pronoms —
  "the-hollow-knight": { gender: "Inconnu" },

  // — Mode normal : PNJ bien connus que le wiki range dans « Divers » —
  elderbug: KNOWN,
  myla: KNOWN,
  "white-lady": KNOWN,
  "hive-queen-vespa": KNOWN,
  midwife: KNOWN,
  "mask-maker": KNOWN,
  "moss-prophet": KNOWN,
  marissa: KNOWN,
  revek: KNOWN,
  pilby: KNOWN,
  eva: KNOWN,
};
