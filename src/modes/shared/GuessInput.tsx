"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { capitalize, type Noun } from "./noun";
import { normalize, searchEntities } from "./search";
import type { GuessEntity } from "./types";

interface Props<E extends GuessEntity> {
  entities: readonly E[];
  excludeIds: ReadonlySet<string>;
  /** Ce qu'on devine, accordé : « un personnage », « une carte ». */
  noun: Noun;
  onSelect: (entity: E) => void;
}

/** Le nom affiché + l'alias qui a matché, si c'est grâce à lui qu'on trouve l'entité. */
function matchedAlias(entity: GuessEntity, query: string): string | null {
  const q = normalize(query);
  if (!q || normalize(entity.name).includes(q)) return null;
  return entity.aliases?.find((a) => normalize(a).includes(q)) ?? null;
}

export function GuessInput<E extends GuessEntity>({ entities, excludeIds, noun, onSelect }: Props<E>) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const results = useMemo(() => searchEntities(entities, query, excludeIds), [entities, query, excludeIds]);
  const showList = open && results.length > 0;

  function choose(entity: E) {
    onSelect(entity);
    setQuery("");
    setActive(0);
    inputRef.current?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const entity = results[active];
      if (entity) choose(entity);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <div className="flex gap-2">
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label={`Nom ${noun.ofThe}`}
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={showList ? `${listId}-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={`Tape le nom ${noun.ofA}…`}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-card px-4 text-base text-fg placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
        />
        <button
          type="button"
          disabled={!results[active]}
          onClick={() => results[active] && choose(results[active])}
          className="h-12 shrink-0 rounded-xl bg-accent px-5 font-semibold text-page transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Valider
        </button>
      </div>

      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-20 mt-2 max-h-80 overflow-y-auto rounded-xl border border-line bg-card-2 p-1.5 shadow-2xl shadow-black/50"
        >
          {results.map((entity, i) => {
            const alias = matchedAlias(entity, query);
            return (
              <li
                key={entity.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(entity)}
                className={`flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 ${
                  i === active ? "bg-accent/15 text-fg" : "text-fg/90"
                }`}
              >
                <Avatar entity={entity} size={32} />
                <span className="font-medium">{entity.name}</span>
                {alias && <span className="truncate text-sm text-muted">({alias})</span>}
              </li>
            );
          })}
        </ul>
      )}

      {open && query.trim() !== "" && results.length === 0 && (
        <p className="mt-2 text-sm text-muted">{capitalize(noun.none)} ne correspond (ou tu l&apos;as déjà proposé).</p>
      )}
    </div>
  );
}
