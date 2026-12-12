import Link from "next/link";
import { DoneMark } from "@/components/PlayBadge";
import { getMode } from "@/modes";
import { isPlayable, UNIVERSES, type Universe } from "@/universes";

function UniverseCard({ universe }: { universe: Universe }) {
  const playable = isPlayable(universe);
  const body = (
    <>
      <div className="accent-glow absolute inset-0 opacity-60 transition group-hover:opacity-100" />
      <div className="relative flex h-full flex-col">
        <div className="flex items-start justify-between gap-3">
          <span className="text-xs font-medium tracking-wide text-muted uppercase">{universe.kind}</span>
          {!playable && <span className="rounded-full bg-card-2 px-2.5 py-0.5 text-xs text-muted">Bientôt</span>}
        </div>
        <h3 className="mt-3 font-display text-2xl leading-tight font-semibold text-fg">{universe.name}</h3>
        <p className="mt-1.5 text-sm text-muted">{universe.tagline}</p>
        <ul className="mt-auto flex flex-wrap gap-1.5 pt-5">
          {universe.planned.map((id) => {
            const live = playable && universe.modes[id];
            return (
              <li
                key={id}
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  live ? "bg-accent/15 text-accent ring-1 ring-accent/40" : "text-muted ring-1 ring-line"
                }`}
              >
                {live && <DoneMark universeId={universe.id} modeId={id} />}
                {getMode(id)?.name}
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );

  const className = "group relative block h-full overflow-hidden rounded-2xl border border-line bg-card p-5";
  const style = { "--accent": universe.accent } as React.CSSProperties;

  return playable ? (
    <Link href={`/${universe.id}`} style={style} className={`${className} transition hover:-translate-y-0.5 hover:border-accent/60`}>
      {body}
    </Link>
  ) : (
    <div style={style} className={`${className} opacity-70`}>
      {body}
    </div>
  );
}

export default function Home() {
  const playable = UNIVERSES.filter(isPlayable);
  const soon = UNIVERSES.filter((u) => !isPlayable(u));

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-12 sm:py-16">
      <section className="max-w-2xl">
        <h1 className="font-display text-4xl leading-[1.05] font-bold tracking-tight text-fg sm:text-6xl">
          Des mini-jeux sur tes univers préférés.
        </h1>
        <p className="mt-4 text-lg text-muted">
          Un défi par jour et par univers : devine le personnage, la carte ou le lieu, et compare ton score avec tes potes.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="mb-4 text-sm font-semibold tracking-wide text-muted uppercase">Jouer maintenant</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {playable.map((u) => (
            <li key={u.id}>
              <UniverseCard universe={u} />
            </li>
          ))}
        </ul>
      </section>

      {soon.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-sm font-semibold tracking-wide text-muted uppercase">En préparation</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {soon.map((u) => (
              <li key={u.id}>
                <UniverseCard universe={u} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
