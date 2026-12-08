"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Dessine une silhouette (image noire sur fond transparent), pixelisée ou nette,
 * dans la couleur du texte du canvas (`currentColor`).
 */
export function SilhouetteCanvas({ src, pixels, label }: { src: string; pixels: number | null; label: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState<{ src: string; img: HTMLImageElement } | null>(null);
  const [size, setSize] = useState(0);

  useEffect(() => {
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

  useEffect(() => {
    const canvas = canvasRef.current;
    // On attend la bonne image : jamais l'ancienne silhouette pendant le chargement de la nouvelle.
    if (!canvas || !size || loaded?.src !== src) return;
    draw(canvas, loaded.img, size, pixels);
  }, [loaded, src, size, pixels]);

  return <canvas ref={canvasRef} role="img" aria-label={label} className="h-full w-full" />;
}

function draw(canvas: HTMLCanvasElement, img: HTMLImageElement, cssSize: number, pixels: number | null) {
  const px = Math.round(cssSize * (window.devicePixelRatio || 1));
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const pad = px * 0.08;
  const scale = Math.min((px - 2 * pad) / img.naturalWidth, (px - 2 * pad) / img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  const x = (px - w) / 2;
  const y = (px - h) / 2;

  if (pixels === null) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, x, y, w, h);
  } else {
    // Réduit l'image à quelques pixels, puis l'agrandit sans lissage : gros pixels nets.
    const k = pixels / Math.max(img.naturalWidth, img.naturalHeight);
    const small = document.createElement("canvas");
    small.width = Math.max(1, Math.round(img.naturalWidth * k));
    small.height = Math.max(1, Math.round(img.naturalHeight * k));
    const sctx = small.getContext("2d", { willReadFrequently: true });
    if (!sctx) return;
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(img, 0, 0, small.width, small.height);
    const data = sctx.getImageData(0, 0, small.width, small.height);
    for (let i = 3; i < data.data.length; i += 4) data.data[i] = data.data[i] > 96 ? 255 : 0;
    sctx.putImageData(data, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, x, y, w, h);
  }

  // Colorie la silhouette avec la couleur du texte du canvas.
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = getComputedStyle(canvas).color;
  ctx.fillRect(0, 0, px, px);
  ctx.globalCompositeOperation = "source-over";
}
