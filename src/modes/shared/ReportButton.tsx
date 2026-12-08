"use client";

import { useState } from "react";

/**
 * « Signaler une erreur » : copie un petit message qui dit précisément de quoi
 * on parle (univers, mode, personnage ou lieu), à envoyer à Greg avec ce qui
 * cloche. Pas de serveur ni de compte à créer.
 */
export function ReportButton({ context }: { context: string }) {
  const [state, setState] = useState<"idle" | "ok" | "error">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(`[Greg Games] ${context}\nCe qui ne va pas : `);
      setState("ok");
    } catch {
      setState("error");
    }
    setTimeout(() => setState("idle"), 4000);
  }

  return (
    <p className="text-center text-xs text-muted" aria-live="polite">
      {state === "ok" ? (
        "Copié ! Colle-le à Greg en expliquant ce qui ne va pas."
      ) : state === "error" ? (
        `Copie impossible : envoie à Greg « ${context} » et ce qui ne va pas.`
      ) : (
        <button type="button" onClick={copy} className="underline-offset-4 hover:text-fg hover:underline">
          Une info fausse ? Signaler une erreur
        </button>
      )}
    </p>
  );
}
