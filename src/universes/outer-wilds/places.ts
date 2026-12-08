import data from "./places.json";

/** Un lieu d'Outer Wilds, importé du Wiki Outer Wilds français (`npm run wiki:outer-wilds`). */
export interface Place {
  /** Stable : sert au défi du jour et aux sauvegardes. */
  id: string;
  /** Titre de la page sur le wiki. */
  wiki: string;
  name: string;
  type: "Étoile" | "Planète" | "Lune" | "Comète" | "Mystère" | "Construction" | "Lieu de l'Étranger" | "Monde des rêves";
  /** Ajouté par l'extension Echoes of the Eye. */
  echoes: boolean;
  /** Premières phrases de la page. */
  lead: string[];
}

export const PLACES = data as Place[];
