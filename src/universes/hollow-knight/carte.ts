import type { CarteConfig } from "@/modes/carte/types";
import data from "./carte.json";

/*
 * Mode Carte — Hollow Knight (Hallownest ; pas encore de carte complète de Pharloom).
 *
 * carte.json est généré par `npm run carte:hollow-knight` à partir des captures
 * d'écran du wiki et des extraits de carte qui les accompagnent. Pour retirer
 * une capture mal placée ou trop difficile, ajoute son id ici.
 */
const EXCLUDED = new Set<string>([
  // Extraits mal reconnus (corrélation faible) et lieu douteux sur la planche de contrôle.
  "folly-01",
  "mask-shard-08",
  "quirrel-06",
]);

export const hollowKnightCarte: CarteConfig = {
  name: "Hallownest",
  map: data.map,
  places: data.places
    .filter((p) => !EXCLUDED.has(p.id))
    .map(({ file, ...place }) => ({
      ...place,
      credit: { label: "Hollow Knight Wiki", url: `https://hollowknight.wiki/w/File:${encodeURIComponent(file.replace(/ /g, "_"))}` },
    })),
};
