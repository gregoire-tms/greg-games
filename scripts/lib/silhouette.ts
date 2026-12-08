/**
 * Fabrique, à partir d'une image détourée (fond transparent) :
 * - la silhouette : noire, fond transparent, recadrée au plus près ;
 * - la version en couleurs, recadrée pareil, montrée quand la partie est finie.
 *
 * Les images avec un fond opaque (captures d'écran…) sont refusées.
 */
import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import sharp from "sharp";

/** Au-dessus de ce seuil d'opacité (0-255), un pixel fait partie du personnage. */
const OPAQUE = 128;

/** Renvoie null si tout s'est bien passé, sinon la raison du refus. */
export async function makeSilhouette(
  input: Buffer,
  dest: { mask: string; full: string },
  size = 320,
): Promise<string | null> {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h, channels } = info;
  const alpha = (x: number, y: number) => data[(y * w + x) * channels + channels - 1];

  // Fond transparent ? On regarde le tour de l'image.
  let edge = 0;
  let edgeOpaque = 0;
  for (let x = 0; x < w; x++) {
    for (const y of [0, h - 1]) {
      edge++;
      if (alpha(x, y) > OPAQUE) edgeOpaque++;
    }
  }
  for (let y = 0; y < h; y++) {
    for (const x of [0, w - 1]) {
      edge++;
      if (alpha(x, y) > OPAQUE) edgeOpaque++;
    }
  }
  if (edgeOpaque / edge > 0.25) return "fond opaque";

  // Boîte englobante du personnage, et silhouette pixel par pixel.
  const mask = Buffer.alloc(w * h * 4);
  let [minX, minY, maxX, maxY, opaque] = [w, h, -1, -1, 0];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (alpha(x, y) <= OPAQUE) continue;
      opaque++;
      mask[(y * w + x) * 4 + 3] = 255;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }
  if (opaque < w * h * 0.03) return "image presque vide";
  if (opaque > w * h * 0.95) return "pas de transparence";

  const box = { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
  const fit = { width: size, height: size, fit: "inside", withoutEnlargement: true } as const;
  await mkdir(dirname(dest.mask), { recursive: true });
  await mkdir(dirname(dest.full), { recursive: true });
  await sharp(mask, { raw: { width: w, height: h, channels: 4 } })
    .extract(box)
    .resize(fit)
    .png({ compressionLevel: 9 })
    .toFile(dest.mask);
  await sharp(input).ensureAlpha().extract(box).resize(fit).webp({ quality: 82, alphaQuality: 90 }).toFile(dest.full);
  return null;
}
