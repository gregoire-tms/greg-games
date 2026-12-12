/**
 * Connexion avec Discord : réglages et session (côté serveur uniquement).
 *
 * Pas de base de données : après la connexion, le profil Discord (id, nom,
 * avatar) est gardé dans un cookie signé avec AUTH_SECRET. Variables
 * d'environnement (voir le README) : DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET,
 * AUTH_SECRET, et AUTH_URL (facultatif, l'adresse du site).
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export interface SessionUser {
  /** Identifiant Discord (stable). */
  id: string;
  name: string;
  /** Adresse de l'avatar Discord. */
  avatar: string;
}

export const SESSION_COOKIE = "gg_session";
export const OAUTH_COOKIE = "gg_oauth";
export const SESSION_DAYS = 30;

export function authConfig() {
  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;
  const secret = process.env.AUTH_SECRET;
  if (!clientId || !clientSecret || !secret || secret.length < 32) return null;
  return { clientId, clientSecret, secret, siteUrl: process.env.AUTH_URL?.replace(/\/$/, "") ?? null };
}

const sign = (data: string, secret: string) => createHmac("sha256", secret).update(data).digest("base64url");

/** Le contenu du cookie de session : profil + échéance, signés. */
export function encodeSession(user: SessionUser, secret: string, now: number): string {
  const data = Buffer.from(JSON.stringify({ ...user, exp: now + SESSION_DAYS * 86_400_000 })).toString("base64url");
  return `${data}.${sign(data, secret)}`;
}

/** Le profil du cookie, ou null s'il est absent, abîmé, falsifié ou expiré. */
export function decodeSession(cookie: string | undefined, secret: string, now: number): SessionUser | null {
  if (!cookie) return null;
  const [data, signature] = cookie.split(".");
  if (!data || !signature) return null;
  const expected = Buffer.from(sign(data, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (typeof payload.exp !== "number" || payload.exp < now) return null;
    if (typeof payload.id !== "string" || typeof payload.name !== "string" || typeof payload.avatar !== "string") return null;
    return { id: payload.id, name: payload.name, avatar: payload.avatar };
  } catch {
    return null;
  }
}

/** Seulement une page de ce site (« /hollow-knight/carte »), pour revenir après la connexion. */
export function safeNext(next: string | null | undefined): string {
  return next && /^\/(?![/\\])/.test(next) ? next : "/";
}

/** L'avatar Discord du joueur, ou l'un des avatars par défaut. */
export function avatarUrl(id: string, avatar: string | null): string {
  if (avatar) return `https://cdn.discordapp.com/avatars/${id}/${avatar}.png?size=64`;
  const index = /^\d+$/.test(id) ? Number((BigInt(id) >> BigInt(22)) % BigInt(6)) : 0;
  return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}
