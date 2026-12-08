/**
 * Retrouve un extrait de carte (les « mapshots » du wiki : un bout de la carte
 * du jeu avec un cercle rouge) sur la carte complète, pour connaître la
 * position exacte du cercle.
 *
 * Méthode : corrélation croisée normalisée (NCC) en niveaux de gris, d'abord
 * sur des images réduites 16 fois (toute la carte, plusieurs échelles), puis
 * affinée sur des images réduites 4 fois autour des meilleurs candidats.
 */
import sharp from "sharp";

interface Gray {
  d: Float32Array;
  w: number;
  h: number;
}

/** Une image en niveaux de gris avec ses images intégrales (sommes et sommes des carrés). */
interface Level extends Gray {
  sum: Float64Array;
  sum2: Float64Array;
}

export interface MapIndex {
  width: number;
  height: number;
  levels: Map<number, Level>;
}

const COARSE = 16;
const FINE = 4;
const SCALES = [1, 0.9, 0.95, 0.85, 0.8, 0.75, 0.7, 0.66, 0.6, 0.5, 1.1, 1.2];

/** Pixels rouges du cercle (et leur bord anticrénelé). */
export function isRed(r: number, g: number, b: number): boolean {
  return r > 150 && g < 90 && b < 90 && r - Math.max(g, b) > 90;
}

async function toGray(input: Buffer, width: number, factor: number): Promise<Gray> {
  // Les pixels rouges (le cercle) passent en noir : ils n'existent pas sur la carte propre.
  const { data, info } = await sharp(input).flatten({ background: "#000" }).raw().toBuffer({ resolveWithObject: true });
  const rgb = Buffer.from(data);
  for (let i = 0; i < rgb.length; i += info.channels) {
    if (isRed(rgb[i], rgb[i + 1], rgb[i + 2])) rgb[i] = rgb[i + 1] = rgb[i + 2] = 0;
  }
  const out = await sharp(rgb, { raw: { width: info.width, height: info.height, channels: info.channels } })
    .resize(Math.max(1, Math.round(width * factor)))
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { d: Float32Array.from(out.data), w: out.info.width, h: out.info.height };
}

function withIntegrals(g: Gray): Level {
  const W = g.w + 1;
  const sum = new Float64Array(W * (g.h + 1));
  const sum2 = new Float64Array(W * (g.h + 1));
  for (let y = 0; y < g.h; y++) {
    let row = 0;
    let row2 = 0;
    for (let x = 0; x < g.w; x++) {
      const v = g.d[y * g.w + x];
      row += v;
      row2 += v * v;
      sum[(y + 1) * W + x + 1] = sum[y * W + x + 1] + row;
      sum2[(y + 1) * W + x + 1] = sum2[y * W + x + 1] + row2;
    }
  }
  return { ...g, sum, sum2 };
}

export async function indexMap(png: Buffer): Promise<MapIndex> {
  const { width = 0, height = 0 } = await sharp(png).metadata();
  const levels = new Map<number, Level>();
  for (const f of [COARSE, FINE]) levels.set(f, withIntegrals(await toGray(png, width, 1 / f)));
  return { width, height, levels };
}

interface Hit {
  x: number;
  y: number;
  score: number;
}

/** Scores NCC du gabarit `t` sur `m`, coin haut gauche dans [x0, x1] × [y0, y1]. */
function match(m: Level, t: Gray, x0: number, x1: number, y0: number, y1: number): Hit[] {
  const n = t.w * t.h;
  let mean = 0;
  for (const v of t.d) mean += v;
  mean /= n;
  const tc = t.d.map((v) => v - mean);
  let tn = 0;
  for (const v of tc) tn += v * v;
  tn = Math.sqrt(tn);
  if (tn === 0) return [];
  const W = m.w + 1;
  const hits: Hit[] = [];
  for (let y = Math.max(0, y0); y <= Math.min(m.h - t.h, y1); y++) {
    for (let x = Math.max(0, x0); x <= Math.min(m.w - t.w, x1); x++) {
      const a = y * W + x;
      const b = a + t.w;
      const c = (y + t.h) * W + x;
      const d = c + t.w;
      const s = m.sum[d] - m.sum[b] - m.sum[c] + m.sum[a];
      const s2 = m.sum2[d] - m.sum2[b] - m.sum2[c] + m.sum2[a];
      const variance = s2 - (s * s) / n;
      if (variance <= 1e-6) continue;
      let cross = 0;
      for (let j = 0; j < t.h; j++) {
        const row = (y + j) * m.w + x;
        const trow = j * t.w;
        for (let i = 0; i < t.w; i++) cross += m.d[row + i] * tc[trow + i];
      }
      hits.push({ x, y, score: cross / (Math.sqrt(variance) * tn) });
    }
  }
  return hits;
}

/** Les meilleurs pics, assez éloignés les uns des autres. */
function peaks(hits: Hit[], minDist: number, count: number): Hit[] {
  const out: Hit[] = [];
  for (const h of [...hits].sort((a, b) => b.score - a.score)) {
    if (out.every((o) => Math.hypot(o.x - h.x, o.y - h.y) >= minDist)) out.push(h);
    if (out.length >= count) break;
  }
  return out;
}

export interface Placement {
  /** Coin haut gauche de l'extrait sur la carte complète, en pixels. */
  x: number;
  y: number;
  /** Taille d'un pixel de l'extrait, en pixels de la carte. */
  scale: number;
  /** Corrélation (1 = identique). */
  score: number;
}

/** Où se trouve l'extrait `png` (de largeur `width`) sur la carte. */
export async function locate(map: MapIndex, png: Buffer, width: number): Promise<Placement | null> {
  const coarse = map.levels.get(COARSE)!;
  const fine = map.levels.get(FINE)!;
  if (width >= map.width * 0.98) return { x: 0, y: 0, scale: map.width / width, score: 1 };

  // 1. Toute la carte, très réduite, à plusieurs échelles (la plupart des extraits sont à l'échelle 1).
  const candidates: (Hit & { scale: number })[] = [];
  for (const scale of SCALES) {
    const t = await toGray(png, width, scale / COARSE);
    if (t.w < 6 || t.h < 6 || t.w >= coarse.w || t.h >= coarse.h) continue;
    const best = peaks(match(coarse, t, 0, coarse.w, 0, coarse.h), Math.max(4, Math.min(t.w, t.h) / 2), 3);
    candidates.push(...best.map((h) => ({ ...h, scale })));
    if (scale === 1 && best[0]?.score > 0.75) break;
  }
  candidates.sort((a, b) => b.score - a.score);

  // 2. Affinage autour des meilleurs candidats, sur la carte réduite 4 fois.
  let result: Placement | null = null;
  for (const c of candidates.slice(0, 4)) {
    for (let ds = -0.03; ds <= 0.031; ds += 0.01) {
      const scale = c.scale + ds;
      const t = await toGray(png, width, scale / FINE);
      const k = COARSE / FINE;
      const r = 2 * k + 2;
      const hits = match(fine, t, c.x * k - r, c.x * k + r, c.y * k - r, c.y * k + r);
      for (const h of hits) {
        if (!result || h.score > result.score) result = { x: h.x * FINE, y: h.y * FINE, scale, score: h.score };
      }
    }
  }
  return result;
}

export interface Mark {
  /** Centre du cercle, en pixels de l'extrait. */
  x: number;
  y: number;
  /** Rayon approximatif. */
  r: number;
}

/** Les cercles rouges d'un extrait (des morceaux de cercle proches comptent pour un seul). */
export async function redMarks(png: Buffer): Promise<Mark[]> {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const red = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    if (data[p + 3] > 128 && isRed(data[p], data[p + 1], data[p + 2])) red[i] = 1;
  }
  // Composantes connexes (8-voisinage).
  const boxes: { x0: number; y0: number; x1: number; y1: number; n: number }[] = [];
  const seen = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (!red[i] || seen[i]) continue;
    const box = { x0: w, y0: h, x1: 0, y1: 0, n: 0 };
    const stack = [i];
    seen[i] = 1;
    while (stack.length) {
      const j = stack.pop()!;
      const x = j % w;
      const y = (j - x) / w;
      box.n++;
      box.x0 = Math.min(box.x0, x);
      box.x1 = Math.max(box.x1, x);
      box.y0 = Math.min(box.y0, y);
      box.y1 = Math.max(box.y1, y);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const k = ny * w + nx;
          if (red[k] && !seen[k]) {
            seen[k] = 1;
            stack.push(k);
          }
        }
      }
    }
    if (box.n >= 6) boxes.push(box);
  }
  // Regroupe les morceaux d'un même cercle (coupé par les traits de la carte).
  const gap = 12;
  let merged = true;
  while (merged) {
    merged = false;
    outer: for (let a = 0; a < boxes.length; a++) {
      for (let b = a + 1; b < boxes.length; b++) {
        const A = boxes[a];
        const B = boxes[b];
        if (A.x0 - gap <= B.x1 && B.x0 - gap <= A.x1 && A.y0 - gap <= B.y1 && B.y0 - gap <= A.y1) {
          boxes[a] = { x0: Math.min(A.x0, B.x0), y0: Math.min(A.y0, B.y0), x1: Math.max(A.x1, B.x1), y1: Math.max(A.y1, B.y1), n: A.n + B.n };
          boxes.splice(b, 1);
          merged = true;
          break outer;
        }
      }
    }
  }
  return boxes
    .filter((b) => {
      const bw = b.x1 - b.x0 + 1;
      const bh = b.y1 - b.y0 + 1;
      return bw >= 10 && bh >= 10 && bw <= 200 && bh <= 200 && bw / bh > 0.6 && bw / bh < 1.6;
    })
    .map((b) => ({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, r: (b.x1 - b.x0 + b.y1 - b.y0) / 4 }));
}

/**
 * La carte complète sans cercles rouges : pour chaque pixel, la médiane de
 * plusieurs cartes entières (dont les cercles ne sont pas au même endroit).
 */
export async function cleanMap(pngs: readonly Buffer[]): Promise<{ data: Buffer; width: number; height: number }> {
  const raws = await Promise.all(pngs.map((p) => sharp(p).removeAlpha().raw().toBuffer({ resolveWithObject: true })));
  const { width, height } = raws[0].info;
  const same = raws.filter((r) => r.info.width === width && r.info.height === height).map((r) => r.data);
  const out = Buffer.alloc(width * height * 3);
  const values: number[][] = [[], [], []];
  for (let i = 0; i < width * height; i++) {
    const p = i * 3;
    for (const v of values) v.length = 0;
    for (const d of same) {
      if (isRed(d[p], d[p + 1], d[p + 2])) continue;
      values[0].push(d[p]);
      values[1].push(d[p + 1]);
      values[2].push(d[p + 2]);
    }
    for (let c = 0; c < 3; c++) {
      const v = values[c].sort((a, b) => a - b);
      out[p + c] = v.length ? v[v.length >> 1] : 0;
    }
  }
  return { data: out, width, height };
}
