"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { loadJSON, saveJSON } from "@/lib/storage";
import { useIsClient } from "@/modes/shared/GameTabs";
import { themeOfPath } from "@/themes";
import { type Ambient, startAmbient } from "@/themes/hollow-knight/music";

const PREF_KEY = "gg:music";

// Un seul contexte audio pour tout le site : le navigateur ne le débloque que pendant un geste du joueur.
let context: AudioContext | null = null;
function audioContext(): AudioContext {
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
  return context;
}

/**
 * Le bouton de musique d'ambiance, dans l'en-tête, sur les pages des univers
 * qui en ont une. Coupée par défaut ; le choix est gardé d'une visite à l'autre.
 * Il reste monté d'une page à l'autre de l'univers : la musique continue.
 */
export function MusicToggle() {
  const pathname = usePathname();
  const client = useIsClient();
  if (!client || themeOfPath(pathname) !== "hollow-knight") return null;
  return <Toggle />;
}

function Toggle() {
  const [on, setOn] = useState(() => loadJSON<boolean>(PREF_KEY, false));

  useEffect(() => {
    if (!on) return;
    let player: Ambient | null = null;
    const start = () => {
      player ??= startAmbient(audioContext());
    };
    // Après un rechargement, le son attend le premier clic (règle des navigateurs).
    if (navigator.userActivation?.hasBeenActive) start();
    else window.addEventListener("pointerdown", start, { once: true });
    return () => {
      window.removeEventListener("pointerdown", start);
      player?.stop();
    };
  }, [on]);

  function toggle() {
    const next = !on;
    if (next) audioContext(); // débloque le son pendant le clic
    saveJSON(PREF_KEY, next);
    setOn(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label="Musique d'ambiance"
      title={on ? "Couper la musique" : "Mettre la musique d'ambiance"}
      className={`flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition ${
        on ? "border-accent/60 bg-accent/10 text-fg" : "border-line text-muted hover:text-fg"
      }`}
    >
      <svg viewBox="0 0 20 20" aria-hidden className="h-4 w-4" fill="currentColor">
        <path d="M14 2.5v10.2a2.8 2.8 0 1 1-1.5-2.5V5.6L8 6.7v7.9a2.8 2.8 0 1 1-1.5-2.5V4.2z" />
      </svg>
      <span className="hidden sm:inline">{on ? "Musique" : "Musique coupée"}</span>
    </button>
  );
}
