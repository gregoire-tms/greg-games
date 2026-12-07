"use client";

import { useEffect, useState } from "react";
import { msUntilNextDay } from "@/lib/daily";

function format(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

/** Temps restant avant le prochain défi (minuit, heure de Paris). À afficher côté client seulement. */
export function Countdown() {
  const [ms, setMs] = useState(() => msUntilNextDay());

  useEffect(() => {
    const timer = setInterval(() => setMs(msUntilNextDay()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (ms <= 1000) return <span>Nouveau défi disponible, recharge la page !</span>;
  return (
    <span>
      Prochain défi dans <span className="font-mono tabular-nums text-fg">{format(ms)}</span>
    </span>
  );
}
