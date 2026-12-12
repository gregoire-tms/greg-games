import type { ModeId } from "@/modes";
import type { CarteConfig } from "@/modes/carte/types";
import type { CitationConfig } from "@/modes/citation/types";
import type { QuizConfig } from "@/modes/quiz/types";
import type { ClassicConfig } from "@/modes/classic/types";
import type { ZoomConfig } from "@/modes/zoom/types";
import { clairObscurClassic } from "./clair-obscur/classique";
import { clairObscurDescription } from "./clair-obscur/description";
import { clairObscurQuiz } from "./clair-obscur/quiz";
import { clashRoyaleClassic } from "./clash-royale/classique";
import { clashRoyaleDescription } from "./clash-royale/description";
import { clashRoyaleQuiz } from "./clash-royale/quiz";
import { clashRoyaleZoom } from "./clash-royale/zoom";
import { gameOfThronesCitation } from "./game-of-thrones/citation";
import { gameOfThronesClassic } from "./game-of-thrones/classique";
import { gameOfThronesDescription } from "./game-of-thrones/description";
import { gameOfThronesQuiz } from "./game-of-thrones/quiz";
import { harryPotterClassic } from "./harry-potter/classique";
import { harryPotterDescription } from "./harry-potter/description";
import { harryPotterQuiz } from "./harry-potter/quiz";
import { hollowKnightCarte } from "./hollow-knight/carte";
import { hollowKnightCitation } from "./hollow-knight/citation";
import { hollowKnightClassic } from "./hollow-knight/classique";
import { hollowKnightQuiz } from "./hollow-knight/quiz";
import { hollowKnightZoom } from "./hollow-knight/zoom";
import { mcuClassic } from "./mcu/classique";
import { mcuDescription } from "./mcu/description";
import { mcuQuiz } from "./mcu/quiz";
import { outerWildsDescription } from "./outer-wilds/description";
import { outerWildsQuiz } from "./outer-wilds/quiz";

/** Le mode Zoom de Clash Royale n'apparaît que si les images des cartes ont été importées. */
const crZoom = clashRoyaleZoom.entities.length >= 20 ? clashRoyaleZoom : undefined;

export interface Universe {
  /** Utilisé dans l'URL : /hollow-knight */
  id: string;
  name: string;
  kind: string;
  tagline: string;
  /** Couleur d'accent de l'univers (boutons, liens, bordures). */
  accent: string;
  /** Ayants droit, pour la mention « site de fan ». */
  owner: string;
  /** D'où viennent les données et les images (affiché sous les jeux). */
  sources?: readonly { label: string; url: string; license?: string }[];
  /** Modes jouables. Les autres modes de `planned` s'affichent en « bientôt ». */
  modes: Partial<Record<ModeId, true>>;
  planned: readonly ModeId[];
  classique?: ClassicConfig;
  zoom?: ZoomConfig;
  carte?: CarteConfig;
  citation?: CitationConfig;
  description?: CitationConfig;
  quiz?: QuizConfig;
}

export const UNIVERSES: readonly Universe[] = [
  {
    id: "hollow-knight",
    name: "Hollow Knight",
    kind: "Jeux vidéo",
    tagline: "Hollow Knight et Silksong : personnages et boss d'Hallownest et de Pharloom.",
    accent: "#a9c4e8",
    owner: "Team Cherry",
    sources: [{ label: "Hollow Knight Wiki", url: "https://hollowknight.wiki", license: "CC BY-SA 3.0" }],
    modes: { classique: true, zoom: true, citation: true, carte: true, quiz: true },
    planned: ["classique", "zoom", "citation", "carte", "quiz"],
    classique: hollowKnightClassic,
    zoom: hollowKnightZoom,
    carte: hollowKnightCarte,
    citation: hollowKnightCitation,
    quiz: hollowKnightQuiz,
  },
  {
    id: "clash-royale",
    name: "Clash Royale",
    kind: "Jeu mobile",
    tagline: "Toutes les cartes de l'arène : troupes, sorts et bâtiments.",
    accent: "#f6c443",
    owner: "Supercell",
    sources: [
      { label: "Clash Royale Wiki", url: "https://clashroyale.fandom.com", license: "CC BY-SA 3.0" },
      { label: "RoyaleAPI (noms, descriptions et images des cartes)", url: "https://github.com/RoyaleAPI" },
    ],
    modes: { classique: true, description: true, quiz: true, ...(crZoom && { zoom: true as const }) },
    planned: ["classique", "zoom", "description", "quiz"],
    classique: clashRoyaleClassic,
    zoom: crZoom,
    description: clashRoyaleDescription,
    quiz: clashRoyaleQuiz,
  },
  {
    id: "outer-wilds",
    name: "Outer Wilds",
    kind: "Jeu vidéo",
    tagline: "Le système solaire en boucle de 22 minutes.",
    accent: "#f0884a",
    owner: "Mobius Digital",
    sources: [{ label: "Wiki Outer Wilds", url: "https://outer-wilds.fandom.com/fr", license: "CC BY-SA 3.0" }],
    modes: { description: true, quiz: true },
    planned: ["description", "quiz", "classique", "carte"],
    description: outerWildsDescription,
    quiz: outerWildsQuiz,
  },
  {
    id: "clair-obscur",
    name: "Clair Obscur : Expedition 33",
    kind: "Jeu vidéo",
    tagline: "Expéditionnaires, Nevrons et Pictos.",
    accent: "#d9b77e",
    owner: "Sandfall Interactive",
    sources: [
      { label: "Clair Obscur Wiki", url: "https://clair-obscur.fandom.com", license: "CC BY-SA 3.0" },
      { label: "Wiki Clair Obscur", url: "https://clair-obscur.fandom.com/fr", license: "CC BY-SA 3.0" },
    ],
    modes: { classique: true, description: true, quiz: true },
    planned: ["classique", "description", "quiz", "zoom", "citation"],
    classique: clairObscurClassic,
    description: clairObscurDescription,
    quiz: clairObscurQuiz,
  },
  {
    id: "mcu",
    name: "Marvel Cinematic Universe",
    kind: "Films & séries",
    tagline: "Héros, vilains et films du MCU.",
    accent: "#ec4b4b",
    owner: "Marvel Studios",
    sources: [{ label: "Wiki Univers Cinématographique Marvel", url: "https://marvel-cinematic-universe.fandom.com/fr", license: "CC BY-SA 3.0" }],
    modes: { classique: true, description: true, quiz: true },
    planned: ["classique", "description", "quiz", "zoom", "citation"],
    classique: mcuClassic,
    description: mcuDescription,
    quiz: mcuQuiz,
  },
  {
    id: "game-of-thrones",
    name: "Game of Thrones",
    kind: "Série",
    tagline: "Les maisons et les personnages de Westeros.",
    accent: "#9fb3bd",
    owner: "HBO / George R. R. Martin",
    sources: [{ label: "Wiki Game of Thrones", url: "https://gameofthrones.fandom.com/fr", license: "CC BY-SA 3.0" }],
    modes: { classique: true, description: true, quiz: true, citation: true },
    planned: ["classique", "description", "quiz", "citation", "carte"],
    classique: gameOfThronesClassic,
    description: gameOfThronesDescription,
    quiz: gameOfThronesQuiz,
    citation: gameOfThronesCitation,
  },
  {
    id: "harry-potter",
    name: "Harry Potter",
    kind: "Livres & films",
    tagline: "Les sorciers, les créatures et les maisons de Poudlard.",
    accent: "#b18cf0",
    owner: "J.K. Rowling / Warner Bros.",
    sources: [{ label: "Wiki Harry Potter", url: "https://harrypotter.fandom.com/fr", license: "CC BY-SA 3.0" }],
    modes: { classique: true, description: true, quiz: true },
    planned: ["classique", "description", "quiz", "citation", "zoom"],
    classique: harryPotterClassic,
    description: harryPotterDescription,
    quiz: harryPotterQuiz,
  },
];

export function getUniverse(id: string): Universe | undefined {
  return UNIVERSES.find((u) => u.id === id);
}

/**
 * Les univers ouverts aux joueurs. Les autres restent dans le code (données,
 * modes, tests) mais leurs pages sont inaccessibles : on travaille d'abord sur
 * Hollow Knight. Pour en rouvrir un, ajoute son id ici.
 */
export const OPEN_UNIVERSES: ReadonlySet<string> = new Set(["hollow-knight"]);

export function isPlayable(universe: Universe): boolean {
  return OPEN_UNIVERSES.has(universe.id) && Object.keys(universe.modes).length > 0;
}
