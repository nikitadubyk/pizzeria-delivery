import { randomBytes } from "node:crypto";
import dayjs from "dayjs";
import { cookies } from "next/headers";
import { authKeys, requiresHttps, type AuthConfig } from "./config";
import { digest } from "./policy";
import { findSession, revokeSession } from "./session.repository";

type SessionCookie = { token: string; maxAge: number };

const hashToken = (token: string, keys = authKeys()) =>
  digest(keys, "session", token);

export function prepareSession(config: AuthConfig) {
  const token = randomBytes(32).toString("base64url");
  const maxAge = config.sessionSeconds;
  return {
    cookie: { token, maxAge },
    record: {
      tokenHash: hashToken(token, config),
      expiresAt: dayjs().add(maxAge, "second").toDate(),
    },
  };
}

const cookieName = (restaurantId: string) =>
  (requiresHttps() ? "__Host-" : "") + "customer-" + restaurantId;

export async function setSessionCookie(
  restaurantId: string,
  { token, maxAge }: SessionCookie
) {
  (await cookies()).set(cookieName(restaurantId), token, {
    httpOnly: true,
    secure: requiresHttps(),
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

async function sessionHash(restaurantId: string) {
  const token = (await cookies()).get(cookieName(restaurantId))?.value;
  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? hashToken(token) : null;
}

export async function currentCustomer(restaurantId: string) {
  const hash = await sessionHash(restaurantId);
  return hash ? findSession(restaurantId, hash) : null;
}

export async function logout(restaurantId: string) {
  const hash = await sessionHash(restaurantId);
  if (hash) await revokeSession(restaurantId, hash);
  await setSessionCookie(restaurantId, { token: "", maxAge: 0 });
}
