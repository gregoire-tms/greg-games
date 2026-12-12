import type { CarteConfig, CarteMap } from "@/modes/carte/types";
import hallownest from "./carte.json";
import pharloom from "./carte-silksong.json";

/*
 * Mode Carte — Hollow Knight (Hallownest) et Silksong (Pharloom).
 *
 * carte.json et carte-silksong.json sont générés par `npm run carte:hollow-knight`
 * à partir des captures d'écran du wiki et des extraits de carte qui les
 * accompagnent. Pour retirer une capture mal placée ou trop difficile, ajoute
 * son id ici.
 */
const EXCLUDED = new Set<string>([
  // Extraits mal reconnus (corrélation faible) et lieu douteux sur la planche de contrôle.
  "folly-01",
  "mask-shard-08",
  "quirrel-06",
]);

interface Imported {
  map: { src: string; width: number; height: number };
  places: { id: string; picture: string; x: number; y: number; file: string }[];
}

function toMap(data: Imported, map: Pick<CarteMap, "id" | "name" | "label">): CarteMap {
  return {
    ...map,
    ...data.map,
    places: data.places
      .filter((p) => !EXCLUDED.has(p.id))
      .map(({ file, ...place }) => ({
        ...place,
        credit: { label: "Hollow Knight Wiki", url: `https://hollowknight.wiki/w/File:${encodeURIComponent(file.replace(/ /g, "_"))}` },
      })),
  };
}

export const hollowKnightCarte: CarteConfig = {
  maps: [
    toMap(hallownest, { id: "hallownest", name: "Hallownest", label: "Hollow Knight" }),
    toMap(pharloom, { id: "pharloom", name: "Pharloom", label: "Silksong" }),
  ],
};
