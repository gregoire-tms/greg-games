import { describe, expect, it } from "vitest";
import { avatarUrl, decodeSession, encodeSession, safeNext, SESSION_DAYS } from "./session";

const SECRET = "un-secret-de-test-assez-long-pour-signer-1234";
const user = { id: "80351110224678912", name: "Greg", avatar: "https://cdn.discordapp.com/embed/avatars/0.png" };
const now = 1_800_000_000_000;

describe("session de connexion", () => {
  it("relit le profil signé", () => {
    expect(decodeSession(encodeSession(user, SECRET, now), SECRET, now + 1000)).toEqual(user);
  });

  it("refuse un cookie falsifié, signé avec un autre secret, abîmé ou absent", () => {
    const cookie = encodeSession(user, SECRET, now);
    const [data, signature] = cookie.split(".");
    const forged = Buffer.from(JSON.stringify({ ...user, name: "Autre", exp: now * 2 })).toString("base64url");
    expect(decodeSession(`${forged}.${signature}`, SECRET, now)).toBeNull();
    expect(decodeSession(cookie, `${SECRET}-autre`, now)).toBeNull();
    expect(decodeSession(`${data}.`, SECRET, now)).toBeNull();
    expect(decodeSession("n'importe quoi", SECRET, now)).toBeNull();
    expect(decodeSession(undefined, SECRET, now)).toBeNull();
  });

  it("expire au bout de la durée prévue", () => {
    const cookie = encodeSession(user, SECRET, now);
    expect(decodeSession(cookie, SECRET, now + (SESSION_DAYS - 1) * 86_400_000)).toEqual(user);
    expect(decodeSession(cookie, SECRET, now + (SESSION_DAYS + 1) * 86_400_000)).toBeNull();
  });

  it("ne revient que sur une page du site après la connexion", () => {
    expect(safeNext("/hollow-knight/carte")).toBe("/hollow-knight/carte");
    expect(safeNext("//evil.example")).toBe("/");
    expect(safeNext("/\\evil.example")).toBe("/");
    expect(safeNext("https://evil.example")).toBe("/");
    expect(safeNext(null)).toBe("/");
  });

  it("donne l'avatar Discord, ou un avatar par défaut", () => {
    expect(avatarUrl("1", "abc")).toBe("https://cdn.discordapp.com/avatars/1/abc.png?size=64");
    expect(avatarUrl(user.id, null)).toMatch(/^https:\/\/cdn\.discordapp\.com\/embed\/avatars\/[0-5]\.png$/);
  });
});
