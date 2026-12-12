"use client";
/* eslint-disable @next/next/no-img-element -- grande image déplacée et zoomée à la main, next/image n'apporte rien ici */

import { useCallback, useEffect, useRef, useState } from "react";
import type { Point } from "./score";

/** Position de la carte à l'écran : écran = carte × scale + (x, y). */
interface View {
  scale: number;
  x: number;
  y: number;
}

interface Size {
  w: number;
  h: number;
}

interface Props {
  map: { src: string; width: number; height: number };
  /** Le repère du joueur. */
  guess: Point | null;
  /** La bonne réponse, une fois révélée. */
  answer: Point | null;
  /** Clic sur la carte ; null quand on ne peut plus déplacer le repère. */
  onPick: ((point: Point) => void) | null;
  label: string;
  /** Affiché par-dessus la carte, en bas (ex. le bouton « Valider »). */
  children?: React.ReactNode;
  /** Boutons de zoom (cachés quand la carte est en petit dans un coin). */
  controls?: boolean;
}

/** Au plus près, un pixel de la carte fait 1,5 pixel à l'écran. */
const MAX_SCALE = 1.5;
/** Au-delà de ce déplacement (en pixels), un appui est un glissé, pas un clic. */
const TAP_SLOP = 8;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function stop(frame: { current: number | null }) {
  if (frame.current !== null) cancelAnimationFrame(frame.current);
  frame.current = null;
}

/**
 * La carte, qu'on déplace (glisser), zoome (molette, pincement, boutons) et sur
 * laquelle on place un repère d'un clic. Une fois la réponse donnée, elle se
 * cadre sur le repère et la réponse. Elle remplit son parent, qui décide de sa
 * taille.
 */
export function MapBoard({ map, guess, answer, onPick, label, children, controls = true }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size | null>(null);
  // null : cadrage automatique (toute la carte, ou repère + réponse).
  const [view, setView] = useState<View | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ w: width, h: height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const minScale = size ? Math.min(size.w / map.width, size.h / map.height) : 1;
  const maxScale = Math.max(MAX_SCALE, minScale * 4);

  const fixView = useCallback(
    (v: View, s: Size): View => {
      const scale = clamp(v.scale, minScale, maxScale);
      const w = map.width * scale;
      const h = map.height * scale;
      return {
        scale,
        x: w <= s.w ? (s.w - w) / 2 : clamp(v.x, s.w - w, 0),
        y: h <= s.h ? (s.h - h) / 2 : clamp(v.y, s.h - h, 0),
      };
    },
    [map.width, map.height, minScale, maxScale],
  );

  const autoView = useCallback(
    (s: Size): View => {
      const points = answer ? [answer, ...(guess ? [guess] : [])] : [];
      if (points.length === 0) return fixView({ scale: minScale, x: 0, y: 0 }, s);
      const pad = Math.min(80, s.w / 5);
      const x0 = Math.min(...points.map((p) => p.x));
      const x1 = Math.max(...points.map((p) => p.x));
      const y0 = Math.min(...points.map((p) => p.y));
      const y1 = Math.max(...points.map((p) => p.y));
      const scale = Math.min((s.w - 2 * pad) / Math.max(1, x1 - x0), (s.h - 2 * pad) / Math.max(1, y1 - y0), minScale * 6);
      return fixView({ scale, x: s.w / 2 - ((x0 + x1) / 2) * scale, y: s.h / 2 - ((y0 + y1) / 2) * scale }, s);
    },
    [answer, guess, fixView, minScale],
  );

  const shown = size ? (view ? fixView(view, size) : autoView(size)) : null;
  const shownRef = useRef(shown);
  useEffect(() => {
    shownRef.current = shown;
  });

  // Animation vers le cadrage automatique quand la réponse apparaît (ou au lieu suivant).
  const frame = useRef<number | null>(null);
  const answerKey = answer ? `${answer.x},${answer.y}` : "";
  useEffect(() => {
    const from = shownRef.current;
    if (!size || !from) return;
    const to = autoView(size);
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 550);
      const e = 1 - (1 - t) ** 3;
      if (t >= 1) {
        frame.current = null;
        setView(null);
        return;
      }
      setView({
        scale: from.scale * (to.scale / from.scale) ** e,
        x: from.x + (to.x - from.x) * e,
        y: from.y + (to.y - from.y) * e,
      });
      frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => stop(frame);
    // Seulement quand la réponse change : pas à chaque redimensionnement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answerKey]);

  function zoomAt(v: View, factor: number, px: number, py: number): View {
    const scale = clamp(v.scale * factor, minScale, maxScale);
    const k = scale / v.scale;
    return { scale, x: px - (px - v.x) * k, y: py - (py - v.y) * k };
  }

  // Molette : écouteur non passif pour empêcher la page de défiler.
  useEffect(() => {
    const el = box.current;
    if (!el || !size) return;
    const onWheel = (e: WheelEvent) => {
      const current = shownRef.current;
      if (!current) return;
      e.preventDefault();
      stop(frame);
      const rect = el.getBoundingClientRect();
      const factor = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0015));
      const scale = clamp(current.scale * factor, minScale, maxScale);
      const k = scale / current.scale;
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      setView(fixView({ scale, x: px - (px - current.x) * k, y: py - (py - current.y) * k }, size));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [size, minScale, maxScale, fixView]);

  // Glisser, pincer, cliquer.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ moved: 0, multi: false });

  const local = (e: React.PointerEvent) => {
    const rect = box.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Pas de capture possible (pointeur déjà relâché) : le glissé marche quand même dans la carte.
    }
    stop(frame);
    pointers.current.set(e.pointerId, local(e));
    if (pointers.current.size === 1) gesture.current = { moved: 0, multi: false };
    else gesture.current.multi = true;
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const prev = pointers.current.get(e.pointerId);
    const current = shownRef.current;
    if (!prev || !current || !size) return;
    const next = local(e);
    pointers.current.set(e.pointerId, next);
    if (pointers.current.size === 1) {
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      gesture.current.moved += Math.abs(dx) + Math.abs(dy);
      if (gesture.current.moved < TAP_SLOP) return;
      setView(fixView({ ...current, x: current.x + dx, y: current.y + dy }, size));
    } else if (pointers.current.size === 2) {
      const other = [...pointers.current.entries()].find(([id]) => id !== e.pointerId)![1];
      const before = Math.hypot(prev.x - other.x, prev.y - other.y);
      const after = Math.hypot(next.x - other.x, next.y - other.y);
      if (before < 1) return;
      const mid = { x: (prev.x + other.x) / 2, y: (prev.y + other.y) / 2 };
      const zoomed = zoomAt(current, after / before, mid.x, mid.y);
      const shift = { x: (next.x - prev.x) / 2, y: (next.y - prev.y) / 2 };
      setView(fixView({ ...zoomed, x: zoomed.x + shift.x, y: zoomed.y + shift.y }, size));
    }
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const at = pointers.current.get(e.pointerId);
    pointers.current.delete(e.pointerId);
    const current = shownRef.current;
    if (!at || !current || pointers.current.size > 0) return;
    const { moved, multi } = gesture.current;
    if (multi || moved >= TAP_SLOP || !onPick) return;
    const x = (at.x - current.x) / current.scale;
    const y = (at.y - current.y) / current.scale;
    if (x < 0 || y < 0 || x > map.width || y > map.height) return;
    onPick({ x: Math.round(x), y: Math.round(y) });
  }

  function zoomButton(factor: number) {
    const current = shownRef.current;
    if (!current || !size) return;
    stop(frame);
    setView(fixView(zoomAt(current, factor, size.w / 2, size.h / 2), size));
  }

  const screen = (p: Point) => (shown ? { x: p.x * shown.scale + shown.x, y: p.y * shown.scale + shown.y } : null);
  const g = guess && screen(guess);
  const a = answer && screen(answer);

  return (
    <div
      ref={box}
      role="application"
      aria-label={label}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
      className={`relative h-full w-full touch-none overflow-hidden rounded-2xl border border-line bg-black select-none ${
        onPick ? "cursor-crosshair" : "cursor-grab"
      }`}
    >
      {shown && (
        <img
          src={map.src}
          alt=""
          draggable={false}
          width={map.width}
          height={map.height}
          className="pointer-events-none absolute top-0 left-0 max-w-none origin-top-left"
          style={{ width: map.width, height: map.height, transform: `translate(${shown.x}px, ${shown.y}px) scale(${shown.scale})` }}
        />
      )}

      {g && a && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          <line x1={g.x} y1={g.y} x2={a.x} y2={a.y} stroke="white" strokeWidth={2} strokeDasharray="6 6" opacity={0.8} />
        </svg>
      )}
      {a && <Pin at={a} className="bg-correct" label="La bonne réponse" />}
      {g && <Pin at={g} className="bg-accent" label="Ton repère" />}

      {controls && (
      <div className="absolute top-2 right-2 flex flex-col gap-1" onPointerDown={(e) => e.stopPropagation()}>
        <MapButton title="Zoomer" onClick={() => zoomButton(1.6)}>
          +
        </MapButton>
        <MapButton title="Dézoomer" onClick={() => zoomButton(1 / 1.6)}>
          −
        </MapButton>
        <MapButton title="Voir toute la carte" onClick={() => setView({ scale: minScale, x: 0, y: 0 })}>
          ⤢
        </MapButton>
      </div>
      )}

      {children && (
        <div className="absolute inset-x-0 bottom-3 flex justify-center px-3" onPointerDown={(e) => e.stopPropagation()}>
          {children}
        </div>
      )}
    </div>
  );
}

function MapButton({ title, onClick, children }: { title: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-card/90 text-lg font-semibold text-fg backdrop-blur transition hover:border-accent"
    >
      {children}
    </button>
  );
}

function Pin({ at, className, label }: { at: { x: number; y: number }; className: string; label: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      className={`pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_3px_rgba(0,0,0,0.45)] ${className}`}
      style={{ left: at.x, top: at.y }}
    />
  );
}
