import { HollowKnightBackdrop } from "./hollow-knight/Backdrop";
import { hollowKnightFonts } from "./hollow-knight/fonts";
import { HollowKnightOrnament } from "./hollow-knight/Ornament";
import { themeOf } from ".";

/**
 * L'habillage des pages d'un univers : sa couleur d'accent et, s'il a un thème,
 * ses polices, son fond et ses couleurs (voir globals.css).
 */
export function UniverseFrame({ universeId, accent, children }: { universeId: string; accent: string; children: React.ReactNode }) {
  const style = { "--accent": accent } as React.CSSProperties;
  if (themeOf(universeId) === "hollow-knight") {
    return (
      <div style={style} className={`theme-hollow-knight ${hollowKnightFonts} flex-1`}>
        <HollowKnightBackdrop />
        {children}
      </div>
    );
  }
  return (
    <div style={style} className="accent-glow flex-1">
      {children}
    </div>
  );
}

/** L'ornement sous les titres, pour les univers qui en ont un. */
export function TitleOrnament({ universeId, className }: { universeId: string; className?: string }) {
  return themeOf(universeId) === "hollow-knight" ? <HollowKnightOrnament className={className} /> : null;
}
