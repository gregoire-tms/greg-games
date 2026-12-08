import type { AttributeValue } from "@/modes/classic/types";
import type { ZoomConfig } from "@/modes/zoom/types";
import { CARDS } from "./cards";
import { clashRoyaleClassic } from "./classique";

/*
 * Mode Zoom — Clash Royale.
 *
 * Mêmes cartes (noms, alias) que le mode Classique. Le script d'import prépare
 * l'image de chaque carte et un point de zoom dans son illustration (jamais
 * sur le cadre, dont la couleur dévoilerait trop vite la rareté).
 */

const closeups = new Map(CARDS.map((c) => [c.id, c.closeup]));
const text = (v: AttributeValue) => (Array.isArray(v) ? v.join(", ") : String(v));

export const clashRoyaleZoom: ZoomConfig = {
  entityLabel: "carte",
  entityFeminine: true,
  entities: clashRoyaleClassic.entities.flatMap(({ attrs, ...entity }) => {
    const closeup = closeups.get(entity.id);
    if (!closeup) return [];
    return [
      {
        ...entity,
        picture: closeup.src,
        focus: closeup.focus,
        hints: [
          { label: "Type", value: text(attrs.type) },
          { label: "Élixir", value: text(attrs.elixir) },
          { label: "Rareté", value: text(attrs.rarete) },
        ],
      },
    ];
  }),
};
