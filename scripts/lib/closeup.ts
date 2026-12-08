/**
 * Prépare une image détourée (fond transparent) pour le mode Zoom :
 * recadrée au plus près du personnage, réduite, en WebP, et avec un point de
 * zoom choisi sur le personnage, dans une zone pleine de détails.
 *
 * Les images avec un fond opaque (captures d'écran…) sont refusées : on ne
 * saurait pas où est le personnage.
 */
import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import sharp from "sharp";
import { MAX_ZOOM, viewSide } from "../../src/modes/zoom/reveal";

/** Au-dessus de ce seuil d'opacité (0-255), un pixel fait partie du personnage. */
const OPAQUE = 128;

export type Closeup = { focus: { x: number; y: number } } | { reason: string };

/** `seed` rend le choix du point de zoom stable d'un import à l'autre. */
export async function makeCloseup(input: Buffer, dest: string, seed: number, size = 512): Promise<Closeup> {
  const src = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const box = opaqueBox(src.data, src.info.width, src.info.height);
  if (typeof box === "string") return { reason: box };

  const { data, info } = await sharp(src.data, { raw: src.info })
    .extract(box)
    .resize({ width: size, height: size, fit: "inside", withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true });

  await mkdir(dirname(dest), { recursive: true });
  await sharp(data, { raw: info }).webp({ quality: 82, alphaQuality: 90 }).toFile(dest);
  return { focus: pickFocus(data, info.width, info.height, seed) };
}

/** Une partie de l'image, en fractions (0-1) de sa largeur et de sa hauteur. */
export interface Inner {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Variante pour une image dans un cadre (carte à jouer…) : l'image est gardée
 * entière, mais le point de zoom est choisi dans `inner` (l'illustration), pour
 * que le gros plan du début ne montre jamais le cadre.
 */
export async function makeFramedCloseup(input: Buffer, dest: string, seed: number, inner: Inner, size = 512): Promise<Closeup> {
  const { data, info } = await sharp(input)
    .ensureAlpha()
    .resize({ width: size, height: size, fit: "inside", withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true });
  await mkdir(dirname(dest), { recursive: true });
  await sharp(data, { raw: info }).webp({ quality: 82, alphaQuality: 90 }).toFile(dest);

  const box = {
    left: Math.round(inner.left * info.width),
    top: Math.round(inner.top * info.height),
    width: Math.round((inner.right - inner.left) * info.width),
    height: Math.round((inner.bottom - inner.top) * info.height),
  };
  const crop = await sharp(data, { raw: info }).extract(box).raw().toBuffer({ resolveWithObject: true });
  // Le cadre du zoom maximum dépend de la taille de l'image entière, pas de celle de l'illustration.
  const side = viewSide(Math.max(info.width, info.height), MAX_ZOOM);
  const f = pickFocus(crop.data, crop.info.width, crop.info.height, seed, side);
  const round = (v: number) => Math.round(v * 1000) / 1000;
  return {
    focus: {
      x: round((box.left + f.x * box.width) / info.width),
      y: round((box.top + f.y * box.height) / info.height),
    },
  };
}

/** Boîte englobante du personnage, ou la raison du refus. */
function opaqueBox(data: Buffer, w: number, h: number) {
  const alpha = (x: number, y: number) => data[(y * w + x) * 4 + 3];
  // Fond transparent ? On regarde le tour de l'image.
  const border: [number, number][] = [];
  for (let x = 0; x < w; x++) border.push([x, 0], [x, h - 1]);
  for (let y = 0; y < h; y++) border.push([0, y], [w - 1, y]);
  if (border.filter(([x, y]) => alpha(x, y) > OPAQUE).length / border.length > 0.25) return "fond opaque";

  let [minX, minY, maxX, maxY, opaque] = [w, h, -1, -1, 0];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (alpha(x, y) <= OPAQUE) continue;
      opaque++;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }
  if (opaque < w * h * 0.03) return "image presque vide";
  if (opaque > w * h * 0.95) return "pas de transparence";
  return { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

/**
 * Point de zoom (0-1) : le cadre du zoom maximum doit être presque entièrement
 * sur le personnage, et plutôt sur une zone détaillée (pas un aplat noir).
 * Parmi les meilleures zones, on en tire une au hasard (graine fixe).
 */
function pickFocus(data: Buffer, w: number, h: number, seed: number, side = viewSide(Math.max(w, h), MAX_ZOOM)) {
  // Tables cumulées : pixels opaques et contours (fort contraste entre deux pixels opaques).
  const opaque = new Float64Array((w + 1) * (h + 1));
  const edges = new Float64Array((w + 1) * (h + 1));
  const lum = (i: number) => 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  for (let y = 0; y < h; y++) {
    let rowO = 0;
    let rowE = 0;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const isOpaque = data[i + 3] > OPAQUE;
      rowO += isOpaque ? 1 : 0;
      if (isOpaque && x + 1 < w && y + 1 < h && data[i + 7] > OPAQUE && data[i + w * 4 + 3] > OPAQUE) {
        const contrast = Math.abs(lum(i) - lum(i + 4)) + Math.abs(lum(i) - lum(i + w * 4));
        if (contrast > 48) rowE++;
      }
      opaque[(y + 1) * (w + 1) + x + 1] = opaque[y * (w + 1) + x + 1] + rowO;
      edges[(y + 1) * (w + 1) + x + 1] = edges[y * (w + 1) + x + 1] + rowE;
    }
  }
  const sum = (t: Float64Array, x0: number, y0: number, x1: number, y1: number) =>
    t[y1 * (w + 1) + x1] - t[y0 * (w + 1) + x1] - t[y1 * (w + 1) + x0] + t[y0 * (w + 1) + x0];

  const step = Math.max(2, side / 6);
  const candidates: { x: number; y: number; coverage: number; detail: number }[] = [];
  for (let cy = side / 2; cy <= h - side / 2 + 0.5; cy += step) {
    for (let cx = side / 2; cx <= w - side / 2 + 0.5; cx += step) {
      const [x0, y0] = [Math.max(0, Math.round(cx - side / 2)), Math.max(0, Math.round(cy - side / 2))];
      const [x1, y1] = [Math.min(w, Math.round(cx + side / 2)), Math.min(h, Math.round(cy + side / 2))];
      const area = side * side;
      candidates.push({ x: cx, y: cy, coverage: sum(opaque, x0, y0, x1, y1) / area, detail: sum(edges, x0, y0, x1, y1) / area });
    }
  }
  const full = candidates.filter((c) => c.coverage >= 0.7).sort((a, b) => b.detail - a.detail);
  const pool = full.length > 0 ? full.slice(0, Math.max(1, Math.ceil(full.length * 0.3))) : [...candidates].sort((a, b) => b.coverage - a.coverage).slice(0, 1);
  const chosen = pool[seed % pool.length] ?? { x: w / 2, y: h / 2 };
  return { x: Math.round((chosen.x / w) * 1000) / 1000, y: Math.round((chosen.y / h) * 1000) / 1000 };
}
