"use client";

import { useEffect, useRef, useState } from "react";
import { type View, viewCenter, viewSide } from "./reveal";

const ANIMATION_MS = 450;

/** Dessine le gros plan (zoom + pixelisation) et anime le dézoom d'une étape à l'autre. */
export function ZoomCanvas({
  src,
  focus,
  view,
  label,
}: {
  src: string;
  focus: { x: number; y: number };
  view: View;
  label: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState<{ src: string; img: HTMLImageElement } | null>(null);
  const [size, setSize] = useState(0);
  /** Zoom dessiné en ce moment, point de départ de l'animation suivante. */
  const shownZoom = useRef<number | null>(null);

  useEffect(() => {
    shownZoom.current = null; // nouvelle image : pas d'animation depuis l'ancienne
    const img = new Image();
    img.onload = () => setLoaded({ src, img });
    img.src = src;
    return () => {
      img.onload = null;
    };
  }, [src]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(([entry]) => setSize(entry.contentRect.width));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  const { zoom, pixels } = view;
  useEffect(() => {
    const canvas = canvasRef.current;
    // On attend la bonne image : jamais l'ancienne pendant le chargement de la nouvelle.
    if (!canvas || !size || loaded?.src !== src) return;
    const img = loaded.img;
    const from = shownZoom.current ?? zoom;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (from === zoom || reduceMotion) {
      draw(canvas, img, size, focus, zoom, pixels);
      shownZoom.current = zoom;
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ANIMATION_MS);
      const current = from + (zoom - from) * (1 - (1 - t) ** 3);
      draw(canvas, img, size, focus, current, pixels);
      shownZoom.current = current;
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [loaded, src, size, focus, zoom, pixels]);

  return <canvas ref={canvasRef} role="img" aria-label={label} className="h-full w-full" />;
}

function draw(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  cssSize: number,
  focus: { x: number; y: number },
  zoom: number,
  pixels: number | null,
) {
  const px = Math.round(cssSize * (window.devicePixelRatio || 1));
  if (canvas.width !== px) {
    canvas.width = px;
    canvas.height = px;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const { naturalWidth: w, naturalHeight: h } = img;
  const side = viewSide(Math.max(w, h), zoom);
  const center = viewCenter(w, h, focus, zoom);

  // Pixelisé : on dessine d'abord dans un tout petit canvas, puis on l'agrandit sans lissage.
  const small = pixels ? document.createElement("canvas") : null;
  if (small) small.width = small.height = pixels!;
  const target = small?.getContext("2d") ?? ctx;
  const res = pixels ?? px;
  const k = res / side;
  target.clearRect(0, 0, res, res);
  target.imageSmoothingEnabled = true;
  target.imageSmoothingQuality = "high";
  target.drawImage(img, (side / 2 - center.x) * k, (side / 2 - center.y) * k, w * k, h * k);

  if (small) {
    ctx.clearRect(0, 0, px, px);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, px, px);
  }
}
