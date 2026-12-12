import { Cinzel, EB_Garamond } from "next/font/google";

/*
 * Polices du thème Hollow Knight (libres, Google Fonts) : des capitales
 * gravées pour les titres, un garamond pour le texte.
 */
const display = Cinzel({ variable: "--font-hk-display", subsets: ["latin"] });
const body = EB_Garamond({ variable: "--font-hk-body", subsets: ["latin"] });

/** Classes qui définissent les variables de police du thème. */
export const hollowKnightFonts = `${display.variable} ${body.variable}`;
