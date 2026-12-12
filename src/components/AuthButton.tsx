"use client";
/* eslint-disable @next/next/no-img-element -- avatar Discord, petit et externe */

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

interface User {
  id: string;
  name: string;
  avatar: string;
}

type State = { status: "loading" } | { status: "off" } | { status: "ready"; user: User | null };

/**
 * Connexion avec Discord, dans l'en-tête. N'apparaît que si la connexion est
 * configurée sur le serveur (voir src/lib/session.ts).
 */
export function AuthButton() {
  const pathname = usePathname();
  const [state, setState] = useState<State>({ status: "loading" });
  const [menu, setMenu] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { enabled: false, user: null }))
      .then((data: { enabled: boolean; user: User | null }) => {
        if (alive) setState(data.enabled ? { status: "ready", user: data.user } : { status: "off" });
      })
      .catch(() => alive && setState({ status: "off" }));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!menu) return;
    const close = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setMenu(false);
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [menu]);

  if (state.status !== "ready") return null;

  if (!state.user) {
    return (
      // Un vrai lien (pas le routeur) : la connexion passe par le serveur puis par Discord.
      <a
        href={`/api/auth/discord?next=${encodeURIComponent(pathname)}`}
        title="Se connecter avec Discord"
        className="flex h-9 items-center rounded-full bg-[#5865F2] px-4 text-sm font-semibold whitespace-nowrap text-white transition hover:brightness-110"
      >
        <span className="sm:hidden">Connexion</span>
        <span className="hidden sm:inline">Se connecter avec Discord</span>
      </a>
    );
  }

  const { user } = state;
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setMenu(false);
    setState({ status: "ready", user: null });
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setMenu((m) => !m)}
        aria-expanded={menu}
        className="flex h-9 items-center gap-2 rounded-full border border-line py-1 pr-3 pl-1 text-sm text-fg transition hover:border-accent/60"
      >
        <img src={user.avatar} alt="" width={28} height={28} className="h-7 w-7 rounded-full" />
        <span className="max-w-32 truncate">{user.name}</span>
      </button>
      {menu && (
        <div className="absolute right-0 z-50 mt-2 w-48 rounded-xl border border-line bg-card p-1 shadow-xl">
          <p className="px-3 py-2 text-xs text-muted">Connecté avec Discord</p>
          <button type="button" onClick={logout} className="w-full rounded-lg px-3 py-2 text-left text-sm text-fg hover:bg-card-2">
            Se déconnecter
          </button>
        </div>
      )}
    </div>
  );
}
