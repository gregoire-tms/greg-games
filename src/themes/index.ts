/**
 * Les ambiances propres à certains univers : polices, fond animé, ornements,
 * musique. Un univers sans thème garde le style du site.
 *
 * Ce fichier reste minuscule : il est aussi lu côté client (bouton de musique),
 * il ne doit pas importer les données des univers.
 */
export type ThemeId = "hollow-knight";

const THEMES: ReadonlyMap<string, ThemeId> = new Map([["hollow-knight", "hollow-knight"]]);

export function themeOf(universeId: string): ThemeId | null {
  return THEMES.get(universeId) ?? null;
}

/** Le thème de la page à cette adresse : /hollow-knight/carte → hollow-knight. */
export function themeOfPath(pathname: string): ThemeId | null {
  return themeOf(pathname.split("/")[1] ?? "");
}
