"use client";

import { useState } from "react";

/** Copier dans le presse-papiers, avec un état « Copié ! » / « Copie impossible » qui s'efface. */
export function useCopy(): ["ok" | "error" | null, (text: string) => Promise<void>] {
  const [copied, setCopied] = useState<"ok" | "error" | null>(null);
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied("ok");
    } catch {
      setCopied("error");
    }
    setTimeout(() => setCopied(null), 2500);
  }
  return [copied, copy];
}
