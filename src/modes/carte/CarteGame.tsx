"use client";
/* eslint-disable @next/next/no-img-element -- captures et cartes locales déjà à la bonne taille */

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { getDayKey } from "@/lib/daily";
import { loadJSON } from "@/lib/storage";
import { GameTabs, type Tab, useIsClient } from "@/modes/shared/GameTabs";
import { saveIsDone } from "@/modes/shared/progress";
import { ReportButton } from "@/modes/shared/ReportButton";
import { useSeries } from "@/modes/shared/series";
import { SeriesEnd } from "@/modes/shared/SeriesEnd";
import { buildShareText } from "@/modes/shared/share";
import { useCopy } from "@/modes/shared/useCopy";
import { Countdown, useDeadline } from "./Countdown";
import { MapBoard } from "./MapBoard";
import {
  type CarteGuess,
  carteShareLines,
  type CarteVariant,
  carteVariants,
  formatPoints,
  guessPoints,
  MAX_POINTS,
  type MapPlace,
  ofName,
  ofNames,
  ROUND_SECONDS,
  ROUNDS,
  verdict,
} from "./score";
import type { CarteConfig } from "./types";

interface Props {
  universeId: string;
  universeName: string;
  config: CarteConfig;
}

export function CarteGame(props: Props) {
  return useIsClient() ? <Chooser {...props} /> : <Skeleton />;
}

function Skeleton() {
  return (
    <div className="space-y-6" aria-busy>
      <div className="mx-auto h-8 w-72 animate-pulse rounded-full bg-card" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="aspect-[4/3] animate-pulse rounded-2xl bg-card" />
        ))}
      </div>
    </div>
  );
}

/** On choisit d'abord sa carte (s'il y en a plusieurs) ; chaque choix a sa propre partie. */
function Chooser({ universeId, universeName, config }: Props) {
  const variants = useMemo(() => carteVariants(config), [config]);
  const [chosen, setChosen] = useState<string | null>(variants.length > 1 ? null : variants[0].id);
  const [tab, setTab] = useState<Tab>("daily");
  const variant = variants.find((v) => v.id === chosen);

  if (!variant) return <MapChoice universeId={universeId} variants={variants} onChoose={setChosen} />;

  return (
    <Game
      key={variant.id}
      universeId={universeId}
      universeName={universeName}
      variant={variant}
      variants={variants}
      initialTab={tab}
      onChangeMap={
        variants.length > 1
          ? (currentTab) => {
              setTab(currentTab);
              setChosen(null);
            }
          : null
      }
    />
  );
}

/** L'écran de départ : une carte par jeu, et les deux mélangées. */
function MapChoice({ universeId, variants, onChoose }: { universeId: string; variants: readonly CarteVariant[]; onChoose: (id: string) => void }) {
  // Les défis du jour déjà faits (lu une fois, à l'affichage de l'écran).
  const [done] = useState(() => {
    const dayKey = getDayKey();
    return new Set(variants.filter((v) => saveIsDone(loadJSON<unknown>(`gg:${universeId}:carte:${v.id}:daily`, null), dayKey)).map((v) => v.id));
  });

  return (
    <section className="space-y-6">
      <div className="text-center">
        <h2 className="font-display text-2xl font-semibold text-fg">Sur quelle carte veux-tu jouer ?</h2>
        <p className="mt-2 text-muted">
          {ROUNDS} captures d&apos;écran, {ROUND_SECONDS} secondes pour retrouver chacune sur la carte.
        </p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-3">
        {variants.map((v) => (
          <li key={v.id}>
            <button
              type="button"
              onClick={() => onChoose(v.id)}
              className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-line bg-card text-left transition hover:-translate-y-0.5 hover:border-accent/70 focus-visible:border-accent"
            >
              <span className="relative flex aspect-[4/3] w-full overflow-hidden bg-black">
                {v.maps.map((m) => (
                  <img
                    key={m.id}
                    src={m.src}
                    alt=""
                    className="h-full min-w-0 flex-1 object-cover opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
                  />
                ))}
                <span className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent" />
              </span>
              <span className="flex flex-1 flex-col gap-1 p-4">
                <span className="font-display text-xl font-semibold text-fg">{v.label}</span>
                <span className="text-sm text-muted">
                  {v.maps.length > 1 ? `${v.maps.map((m) => m.name).join(" et ")} : trouve aussi la bonne carte` : v.maps[0].name}
                </span>
                <span className={`mt-auto pt-2 text-xs font-medium ${done.has(v.id) ? "text-correct" : "text-accent"}`}>
                  {done.has(v.id) ? "✓ Défi du jour terminé" : "Défi du jour à faire"}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

interface GameProps {
  universeId: string;
  universeName: string;
  variant: CarteVariant;
  variants: readonly CarteVariant[];
  initialTab: Tab;
  /** Retour au choix de la carte (null s'il n'y a qu'une carte). */
  onChangeMap: ((tab: Tab) => void) | null;
}

function Game({ universeId, universeName, variant, variants, initialTab, onChangeMap }: GameProps) {
  const salt = `${universeId}:carte:${variant.id}`;
  const series = useSeries<MapPlace, CarteGuess | null>({
    salt,
    items: variant.places,
    count: ROUNDS,
    score: (place, guess) => guessPoints(place, guess, variant.maps),
    initialTab,
  });
  const { tab, setTab, dayKey, list: places, answers: guesses, points, total, revealing, finished, index, item: place } = series;
  const mixed = variant.maps.length > 1;
  const mapOf = (id: string) => variant.maps.find((m) => m.id === id) ?? variant.maps[0];

  // Le repère pas encore validé, pour chaque onglet.
  const [picks, setPicks] = useState<Record<Tab, CarteGuess | null>>({ daily: null, free: null });
  const pick = picks[tab];
  // La carte affichée pendant qu'on cherche (on passe de l'une à l'autre quand elles sont mélangées).
  const [viewedId, setViewedId] = useState(variant.maps[0].id);
  // La carte est en petit dans le coin ; elle s'agrandit quand on va dessus, et pour montrer le résultat.
  const [mapOpen, setMapOpen] = useState(false);
  const open = revealing || mapOpen;
  const closing = useRef<number | null>(null);
  const [copied, copy] = useCopy();

  // Le temps limité du lieu en cours (celui du défi du jour survit au rechargement de la page).
  const round = finished || revealing ? null : `${salt}:${tab === "daily" ? dayKey : places.map((p) => p.id).join(",")}:${index}`;
  const deadline = useDeadline(round, tab === "daily" ? `gg:${salt}:timer` : null, ROUND_SECONDS);

  function submit(guess: CarteGuess | null) {
    setPicks((p) => ({ ...p, [tab]: null }));
    series.answer(guess);
  }

  // Temps écoulé : on valide le repère posé, s'il y en a un.
  const expire = useEffectEvent(() => submit(pick));
  useEffect(() => {
    if (deadline === null) return;
    const id = window.setTimeout(() => expire(), Math.max(0, deadline - Date.now()));
    return () => window.clearTimeout(id);
  }, [deadline]);

  useEffect(() => () => void (closing.current !== null && window.clearTimeout(closing.current)), []);

  // À chaque lieu, si la capture dépasse de l'écran (téléphone, petite fenêtre), on la ramène en vue avec le minuteur.
  const playTop = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (round === null || !playTop.current || !stage.current) return;
    const top = playTop.current.getBoundingClientRect().top;
    if (top < 0 || stage.current.getBoundingClientRect().bottom > window.innerHeight) window.scrollBy({ top: top - 8, behavior: "smooth" });
  }, [round]);

  // À la souris, la carte s'ouvre en passant dessus et se referme peu après l'avoir quittée.
  function hover(e: React.PointerEvent, inside: boolean) {
    if (e.pointerType !== "mouse" || revealing) return;
    if (closing.current !== null) window.clearTimeout(closing.current);
    closing.current = null;
    if (inside) setMapOpen(true);
    else closing.current = window.setTimeout(() => setMapOpen(false), 450);
  }

  function next() {
    setMapOpen(false);
    series.next();
  }

  function share() {
    return copy(
      buildShareText({
        universeName,
        modeName: variants.length > 1 ? `Carte (${variant.label})` : "Carte",
        dayKey,
        guessCount: places.length,
        result: `${formatPoints(total)} points sur ${formatPoints(places.length * MAX_POINTS)}`,
        lines: carteShareLines(points),
        url: window.location.href,
      }),
    );
  }

  const names = variant.maps.map((m) => m.name);
  const guess = revealing ? guesses[index] : pick;
  // Pendant le résultat, la carte de la bonne réponse.
  const board = revealing ? mapOf(place.map) : mapOf(viewedId);
  const wrongMap = revealing && guess !== null && guess.map !== place.map;

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-3">
        <GameTabs tab={tab} onChange={setTab} />
        {onChangeMap && (
          <p className="text-sm text-muted">
            Carte : <span className="font-semibold text-fg">{variant.label}</span> ·{" "}
            <button type="button" onClick={() => onChangeMap(tab)} className="underline underline-offset-4 hover:text-fg">
              changer
            </button>
          </p>
        )}
      </div>

      <p className="text-center text-muted">
        {tab === "daily"
          ? `${ROUNDS} captures d'écran ${ofNames(names)}, les mêmes pour tout le monde aujourd'hui. Retrouve où elles ont été prises, en ${ROUND_SECONDS} secondes chacune !`
          : `${ROUNDS} captures au hasard, ${ROUND_SECONDS} secondes chacune, autant de parties que tu veux.`}
        {mixed && " Il faut aussi trouver la bonne carte."}
      </p>

      {finished ? (
        <section className="cell-reveal rounded-2xl border border-correct/50 bg-correct/10 p-5 text-center sm:p-6">
          <p className="text-sm text-muted">Score final</p>
          <p className="font-display text-4xl font-bold text-fg tabular-nums">
            {formatPoints(total)} <span className="text-xl font-semibold text-muted">/ {formatPoints(places.length * MAX_POINTS)}</span>
          </p>
          <ol className="mx-auto mt-5 grid max-w-2xl grid-cols-5 gap-2">
            {places.map((p, i) => (
              <li key={p.id} className="overflow-hidden rounded-xl border border-line bg-page/60">
                <img src={p.picture} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                <p className="px-1 py-1.5 text-xs font-semibold text-fg tabular-nums sm:text-sm">{formatPoints(points[i])}</p>
                {mixed && <p className="-mt-1 truncate px-1 pb-1.5 text-[0.65rem] text-muted sm:text-xs">{mapOf(p.map).name}</p>}
              </li>
            ))}
          </ol>
          <SeriesEnd
            daily={tab === "daily"}
            stats={series.stats}
            dayKey={dayKey}
            formatBest={formatPoints}
            copied={copied}
            onShare={share}
            onFree={() => setTab("free")}
            onNewGame={series.newFreeGame}
          />
        </section>
      ) : (
        <>
          <div ref={playTop} className="space-y-2">
            <div className="flex items-baseline justify-between px-1 text-sm text-muted">
              <span>
                Lieu <span className="font-semibold text-fg">{index + 1}</span> / {places.length}
              </span>
              <span>
                <span className="font-semibold text-fg tabular-nums">{formatPoints(total)}</span> points
              </span>
            </div>
            {deadline !== null && <Countdown key={round} deadline={deadline} seconds={ROUND_SECONDS} />}
          </div>

          {/* La capture en grand ; la carte en petit dans le coin, qui prend toute la place quand on va dessus. */}
          <div ref={stage} className="relative h-[68vh] max-h-[44rem] w-full overflow-hidden rounded-2xl border border-line bg-black sm:aspect-video sm:h-auto">
            <Screenshot key={place.id} src={place.picture} hidden={open} />

            <div
              onPointerEnter={(e) => hover(e, true)}
              onPointerLeave={(e) => hover(e, false)}
              className={`absolute transition-all duration-300 ease-out ${
                open ? "right-0 bottom-0 h-full w-full" : "right-3 bottom-3 h-[38%] w-[48%] shadow-2xl shadow-black/70 sm:h-[42%] sm:w-[34%]"
              }`}
            >
              <MapBoard
                key={board.id}
                map={board}
                guess={guess && guess.map === board.id ? guess : null}
                answer={revealing ? place : null}
                onPick={revealing || !open ? null : (p) => setPicks((all) => ({ ...all, [tab]: { ...p, map: board.id } }))}
                label={revealing ? `Carte ${ofName(board.name)} : ton repère et la bonne réponse` : `Carte ${ofName(board.name)} : clique pour placer ton repère`}
                controls={open}
              >
                {!open ? null : revealing ? (
                  <div className="cell-reveal flex flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-2xl border border-line bg-card/95 px-4 py-3 text-center shadow-lg backdrop-blur">
                    <p>
                      <span className="font-display text-lg font-semibold text-fg">
                        {guess === null ? "Temps écoulé !" : wrongMap ? `Mauvaise carte : c'était à ${board.name} !` : verdict(points[index])}
                      </span>{" "}
                      <span className="text-accent tabular-nums">+{formatPoints(points[index])} points</span>
                    </p>
                    <button onClick={next} className="rounded-xl bg-accent px-5 py-2 font-semibold text-page transition hover:brightness-110">
                      {index + 1 < places.length ? "Lieu suivant" : "Voir mon score"}
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => submit(pick)}
                    disabled={!pick}
                    className="rounded-xl bg-accent px-6 py-2.5 font-semibold text-page shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-card disabled:text-muted disabled:brightness-100"
                  >
                    {pick ? "Valider" : "Clique sur la carte"}
                  </button>
                )}
              </MapBoard>

              {!open && (
                <button
                  type="button"
                  onClick={() => setMapOpen(true)}
                  aria-label="Ouvrir la carte"
                  className="absolute inset-0 flex items-start justify-start rounded-2xl p-2 ring-accent/60 transition hover:ring-2"
                >
                  <span className="rounded-lg bg-black/70 px-2 py-1 text-xs font-semibold text-white/90">
                    🗺 Carte{pick ? ` · repère sur ${mapOf(pick.map).name}` : ""}
                  </span>
                </button>
              )}

              {open && !revealing && (
                <div className="absolute top-2 left-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMapOpen(false)}
                    className="rounded-lg border border-line bg-card/90 px-3 py-1.5 text-sm font-semibold text-fg backdrop-blur transition hover:border-accent"
                  >
                    ← Capture
                  </button>
                  {mixed && (
                    <div role="tablist" aria-label="Carte affichée" className="flex rounded-full border border-line bg-card/90 p-1 text-sm backdrop-blur">
                      {variant.maps.map((m) => (
                        <button
                          key={m.id}
                          role="tab"
                          aria-selected={viewedId === m.id}
                          onClick={() => setViewedId(m.id)}
                          className={`rounded-full px-3 py-1 font-semibold transition ${viewedId === m.id ? "bg-accent text-page" : "text-muted hover:text-fg"}`}
                        >
                          {m.name}
                          {pick?.map === m.id && <span aria-label="(ton repère)"> 📍</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {revealing && <ReportButton context={`${universeName} · Carte · lieu ${place.id}`} />}
          {revealing && place.credit && (
            <p className="text-center text-xs text-muted">
              Capture :{" "}
              <a href={place.credit.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-fg">
                {place.credit.label}
              </a>
            </p>
          )}
        </>
      )}
    </div>
  );
}

/** La capture du lieu, qui remplit la scène ; un bouton l'affiche en plein écran. */
function Screenshot({ src, hidden }: { src: string; hidden: boolean }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <img src={src} alt="Capture d'écran du lieu à retrouver" className="absolute inset-0 h-full w-full object-contain sm:object-cover" />
      {!hidden && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="absolute top-2 right-2 rounded-lg bg-black/60 px-2 py-1 text-xs text-white/80 transition hover:bg-black/80 hover:text-white"
        >
          ⤢ Plein écran
        </button>
      )}
      {open && (
        <div
          role="dialog"
          aria-modal
          aria-label="Capture d'écran en grand"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 grid cursor-zoom-out place-items-center bg-black/90 p-2"
        >
          <img src={src} alt="Capture d'écran du lieu à retrouver" className="max-h-full max-w-full rounded-lg" />
        </div>
      )}
    </>
  );
}
