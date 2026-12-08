import type { AttributeValue } from "@/modes/classic/types";
import type { SilhouetteConfig } from "@/modes/silhouette/types";
import { hollowKnightClassic } from "./classique";
import { OVERRIDES } from "./overrides";
import wiki from "./wiki.json";

/*
 * Mode Silhouette — Hollow Knight & Silksong.
 *
 * Mêmes personnages (noms, alias, mode hardcore) que le mode Classique. Les
 * silhouettes sont fabriquées par le script d'import à partir de l'image
 * principale de chaque page du wiki ; celles qui ne marchent pas sont
 * retirées dans overrides.ts (`silhouette: false`).
 */

const images = new Map(wiki.map((e) => [e.id, e.silhouette]));
const text = (v: AttributeValue) => (Array.isArray(v) ? v.join(", ") : String(v));

export const hollowKnightSilhouette: SilhouetteConfig = {
  entityLabel: "personnage",
  entities: hollowKnightClassic.entities.flatMap(({ attrs, ...entity }) => {
    const image = images.get(entity.id);
    if (!image || OVERRIDES[entity.id]?.silhouette === false) return [];
    return [
      {
        ...entity,
        silhouette: image.mask,
        full: image.full,
        hints: [
          { label: "Jeu", value: text(attrs.jeux) },
          { label: "Rôle", value: text(attrs.roles) },
          { label: "Zones", value: text(attrs.zones) },
        ],
      },
    ];
  }),
};
