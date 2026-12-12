"use client";

import { useState } from "react";

/** À qui envoyer les erreurs signalées. */
const DISCORD_CONTACT = "greg_5";

/**
 * « Signaler une erreur » : copie un petit message qui dit précisément de quoi
 * on parle (univers, mode, personnage ou lieu), à envoyer en message privé sur
 * Discord avec ce qui cloche.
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
    setTimeout(() => setState("idle"), 6000);
  }

  const contact = <span className="font-semibold text-fg">{DISCORD_CONTACT}</span>;

  return (
    <p className="text-center text-xs text-muted" aria-live="polite">
      {state === "ok" ? (
        <>Copié ! Colle-le en message privé à {contact} sur Discord, en expliquant ce qui ne va pas.</>
      ) : state === "error" ? (
        <>
          Envoie en message privé à {contact} sur Discord : « {context} » et ce qui ne va pas.
        </>
      ) : (
        <>
          Une info fausse ?{" "}
          <button type="button" onClick={copy} className="underline underline-offset-4 hover:text-fg">
            Signaler une erreur
          </button>{" "}
          en message privé à {contact} sur Discord.
        </>
      )}
    </p>
  );
}
