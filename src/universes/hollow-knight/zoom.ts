import type { AttributeValue } from "@/modes/classic/types";
import type { ZoomConfig } from "@/modes/zoom/types";
import { hollowKnightClassic } from "./classique";
import wiki from "./wiki.json";

/*
 * Mode Zoom — Hollow Knight & Silksong.
 *
 * Mêmes personnages (noms, alias, mode hardcore) que le mode Classique. Les
 * images et les points de zoom sont préparés par le script d'import à partir
 * de l'image principale de chaque page du wiki.
 */

const closeups = new Map(wiki.map((e) => [e.id, e.closeup]));
const text = (v: AttributeValue) => (Array.isArray(v) ? v.join(", ") : String(v));

export const hollowKnightZoom: ZoomConfig = {
  entityLabel: "personnage",
  entities: hollowKnightClassic.entities.flatMap(({ attrs, ...entity }) => {
    const closeup = closeups.get(entity.id);
    if (!closeup) return [];
    return [
      {
        ...entity,
        picture: closeup.src,
        focus: closeup.focus,
        hints: [
          { label: "Jeu", value: text(attrs.jeux) },
          { label: "Rôle", value: text(attrs.roles) },
          { label: "Zones", value: text(attrs.zones) },
        ],
      },
    ];
  }),
};
