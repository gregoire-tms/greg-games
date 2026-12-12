import { connection, type NextRequest } from "next/server";
import { authConfig, decodeSession, SESSION_COOKIE } from "@/lib/session";

/** Le joueur connecté (lu par l'en-tête du site), et si la connexion est disponible. */
export async function GET(request: NextRequest) {
  // Toujours à la demande : les réglages (variables d'environnement) et les cookies sont lus à chaque requête.
  await connection();
  const config = authConfig();
  const user = config ? decodeSession(request.cookies.get(SESSION_COOKIE)?.value, config.secret, Date.now()) : null;
  return Response.json({ enabled: config !== null, user }, { headers: { "Cache-Control": "no-store" } });
}
