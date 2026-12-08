import { Avatar } from "@/components/Avatar";
import { compareEntities } from "./compare";
import type { CellResult, ClassicConfig, Entity } from "./types";

const VERDICT_CLASS: Record<CellResult["verdict"], string> = {
  correct: "bg-correct text-white",
  partial: "bg-partial text-black",
  wrong: "bg-wrong text-white",
};

const MAX_VALUES = 3;

function Arrow({ direction }: { direction: "up" | "down" }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={`pointer-events-none absolute inset-0 m-auto h-14 w-14 opacity-25 ${direction === "down" ? "rotate-180" : ""}`}
      fill="currentColor"
    >
      <path d="M12 3 4 12h5v9h6v-9h5z" />
    </svg>
  );
}

function Cell({ cell, delay }: { cell: CellResult; delay: number }) {
  const shown = cell.values.length > MAX_VALUES ? cell.values.slice(0, MAX_VALUES - 1) : cell.values;
  const hidden = cell.values.length - shown.length;
  const label =
    cell.verdict === "correct" ? "juste" : cell.verdict === "partial" ? "partiellement juste" : "faux";
  const hint = cell.direction === "up" ? ", la réponse est plus haute" : cell.direction === "down" ? ", la réponse est plus basse" : "";
  return (
    <div
      title={cell.display}
      aria-label={`${cell.display} : ${label}${hint}`}
      style={{ animationDelay: `${delay}ms` }}
      className={`cell-reveal relative flex h-[4.75rem] w-[5.75rem] flex-col items-center justify-center gap-0.5 overflow-hidden rounded-lg p-1.5 text-center text-[0.72rem] font-semibold leading-tight sm:h-20 sm:w-28 sm:text-xs ${VERDICT_CLASS[cell.verdict]}`}
    >
      {cell.direction && <Arrow direction={cell.direction} />}
      {shown.map((v) => (
        <span key={v} className="relative line-clamp-2">
          {v}
        </span>
      ))}
      {hidden > 0 && <span className="relative opacity-80">+{hidden}</span>}
    </div>
  );
}

export function GuessTable({
  config,
  guesses,
  target,
}: {
  config: ClassicConfig;
  /** Dans l'ordre où ils ont été joués ; le plus récent s'affiche en haut. */
  guesses: readonly Entity[];
  target: Entity;
}) {
  if (guesses.length === 0) return null;
  const rows = [...guesses].reverse();
  const entityHeader = config.entityLabel[0].toUpperCase() + config.entityLabel.slice(1);

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
      <table className="mx-auto border-separate border-spacing-1.5">
        <thead>
          <tr className="text-xs font-medium tracking-wide text-muted uppercase">
            <th className="px-1 pb-1 text-left font-medium">{entityHeader}</th>
            {config.attributes.map((a) => (
              <th key={a.key} className="px-1 pb-1 font-medium">
                {a.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((entity) => {
            const cells = compareEntities(config, entity, target);
            const found = entity.id === target.id;
            return (
              <tr key={entity.id}>
                <td>
                  <div
                    className={`cell-reveal flex h-[4.75rem] w-32 items-center gap-2 rounded-lg border px-1.5 sm:h-20 sm:w-44 ${
                      found ? "border-correct bg-correct/15" : "border-line bg-card"
                    }`}
                  >
                    <Avatar entity={entity} size={44} />
                    <span className="line-clamp-3 text-xs font-semibold leading-tight text-fg sm:text-sm">{entity.name}</span>
                  </div>
                </td>
                {cells.map((cell, i) => (
                  <td key={cell.key}>
                    <Cell cell={cell} delay={(i + 1) * 160} />
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Ce que veulent dire les colonnes (celles qui ont une explication). */
export function AttributeHelp({ attributes }: { attributes: ClassicConfig["attributes"] }) {
  const explained = attributes.filter((a) => a.help);
  if (explained.length === 0) return null;
  return (
    <details className="mx-auto max-w-xl text-sm text-muted">
      <summary className="cursor-pointer text-center hover:text-fg">Ce que veulent dire les colonnes</summary>
      <dl className="mt-3 space-y-1.5 rounded-xl border border-line bg-card/60 p-4">
        {explained.map((a) => (
          <div key={a.key}>
            <dt className="inline font-semibold text-fg">{a.label} : </dt>
            <dd className="inline">{a.help}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

export function Legend() {
  const items = [
    { className: "bg-correct", label: "Juste" },
    { className: "bg-partial", label: "En partie juste" },
    { className: "bg-wrong", label: "Faux" },
  ];
  return (
    <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-muted">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-2">
          <span className={`h-3.5 w-3.5 rounded ${item.className}`} />
          {item.label}
        </li>
      ))}
      <li className="flex items-center gap-2">
        <span aria-hidden className="font-bold text-fg">
          ↑↓
        </span>
        La réponse est plus haute / plus basse
      </li>
    </ul>
  );
}
