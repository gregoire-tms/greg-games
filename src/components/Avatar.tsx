/* eslint-disable @next/next/no-img-element -- petites vignettes locales, pas besoin de next/image ici */
import type { GuessEntity } from "@/modes/shared/types";

function initials(name: string): string {
  const words = name.replace(/^(The|Le|La|Les)\s+/i, "").split(/\s+/);
  return words
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export function Avatar({ entity, size = 36 }: { entity: GuessEntity; size?: number }) {
  const style = { width: size, height: size };
  if (entity.image) {
    return (
      <img
        src={entity.image}
        alt=""
        loading="lazy"
        style={style}
        className="shrink-0 rounded-md bg-black/25 object-contain ring-1 ring-white/5"
      />
    );
  }
  return (
    <span
      aria-hidden
      style={{ ...style, fontSize: size * 0.38 }}
      className="grid shrink-0 place-items-center rounded-md bg-accent/15 font-display font-semibold text-accent ring-1 ring-accent/30"
    >
      {initials(entity.name)}
    </span>
  );
}
