import { Avatar } from "@/components/Avatar";
import type { RoundView } from "./DailyGame";
import type { GuessEntity } from "./types";

/** Les essais en pastilles (vert : le bon, rouge : raté), le plus récent d'abord. */
export function GuessChips<E extends GuessEntity>({ round }: { round: RoundView<E> }) {
  if (round.guesses.length === 0) return null;
  return (
    <ul aria-label="Essais" className="flex flex-wrap justify-center gap-2">
      {[...round.guesses].reverse().map((g) => {
        const right = g.id === round.target.id;
        return (
          <li
            key={g.id}
            className={`cell-reveal flex items-center gap-2 rounded-full border py-1 pr-3.5 pl-1 text-sm font-semibold text-fg ${
              right ? "border-correct bg-correct/20" : "border-wrong/60 bg-wrong/15"
            }`}
          >
            <Avatar entity={g} size={28} />
            {g.name}
            <span className="sr-only">{right ? " : juste" : " : faux"}</span>
          </li>
        );
      })}
    </ul>
  );
}
