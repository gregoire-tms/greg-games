import { randomBytes } from "node:crypto";
import { connection, type NextRequest, NextResponse } from "next/server";
import { authConfig, OAUTH_COOKIE, safeNext } from "@/lib/session";

/** Connexion : part chez Discord, qui reviendra sur /api/auth/discord/callback. */
export async function GET(request: NextRequest) {
  // Toujours à la demande : les réglages (variables d'environnement) et les cookies sont lus à chaque requête.
  await connection();
  const config = authConfig();
  if (!config) return new Response("La connexion avec Discord n'est pas encore configurée.", { status: 503 });

  const base = config.siteUrl ?? request.nextUrl.origin;
  const state = randomBytes(18).toString("base64url");
  const next = safeNext(request.nextUrl.searchParams.get("next"));

  const authorize = new URL("https://discord.com/oauth2/authorize");
  authorize.search = new URLSearchParams({
    client_id: config.clientId,
    response_type: "code",
    redirect_uri: `${base}/api/auth/discord/callback`,
    scope: "identify",
    state,
    prompt: "none",
  }).toString();

  const response = NextResponse.redirect(authorize);
  // Le jeton anti-falsification et la page où revenir, le temps de l'aller-retour chez Discord.
  response.cookies.set(OAUTH_COOKIE, JSON.stringify({ state, next }), {
    httpOnly: true,
    secure: base.startsWith("https://"),
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 600,
  });
  return response;
}
