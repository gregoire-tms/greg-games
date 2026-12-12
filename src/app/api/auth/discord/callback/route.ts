import { connection, type NextRequest, NextResponse } from "next/server";
import { authConfig, avatarUrl, encodeSession, OAUTH_COOKIE, safeNext, SESSION_COOKIE, SESSION_DAYS } from "@/lib/session";

interface DiscordUser {
  id: string;
  username: string;
  global_name: string | null;
  avatar: string | null;
}

/** Retour de Discord : vérifie la demande, lit le profil et ouvre la session. */
export async function GET(request: NextRequest) {
  // Toujours à la demande : les réglages (variables d'environnement) et les cookies sont lus à chaque requête.
  await connection();
  const config = authConfig();
  if (!config) return new Response("La connexion avec Discord n'est pas encore configurée.", { status: 503 });

  const base = config.siteUrl ?? request.nextUrl.origin;
  const params = request.nextUrl.searchParams;
  let pending: { state?: unknown; next?: unknown } = {};
  try {
    pending = JSON.parse(request.cookies.get(OAUTH_COOKIE)?.value ?? "{}");
  } catch {
    // Cookie abîmé : traité comme absent.
  }
  const next = safeNext(typeof pending.next === "string" ? pending.next : null);
  const done = (path: string) => {
    const response = NextResponse.redirect(new URL(path, base));
    response.cookies.delete({ name: OAUTH_COOKIE, path: "/api/auth" });
    return response;
  };

  const code = params.get("code");
  if (!code || typeof pending.state !== "string" || params.get("state") !== pending.state) return done(next);

  try {
    const token = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        grant_type: "authorization_code",
        code,
        redirect_uri: `${base}/api/auth/discord/callback`,
      }),
    });
    if (!token.ok) throw new Error(`jeton refusé (${token.status})`);
    const { access_token: accessToken } = (await token.json()) as { access_token: string };

    const me = await fetch("https://discord.com/api/users/@me", { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!me.ok) throw new Error(`profil illisible (${me.status})`);
    const user = (await me.json()) as DiscordUser;

    const response = done(next);
    const session = encodeSession({ id: user.id, name: user.global_name ?? user.username, avatar: avatarUrl(user.id, user.avatar) }, config.secret, Date.now());
    response.cookies.set(SESSION_COOKIE, session, {
      httpOnly: true,
      secure: base.startsWith("https://"),
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_DAYS * 86_400,
    });
    return response;
  } catch (error) {
    console.error("Connexion Discord :", (error as Error).message);
    return done(next);
  }
}
