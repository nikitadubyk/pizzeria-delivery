import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { StorefrontSession } from "@/api-contracts/customer-auth";
import {
  authConfig,
  authKeys,
  requiresHttps,
  sessionRenewalMs,
  type AuthConfig,
} from "./config";
import { digest } from "./policy";
import {
  extendSession,
  findSessionExpiry,
  revokeSession,
} from "./session.repository";

type SessionCookie = { token: string; maxAge: number };

const hashToken = (token: string, keys = authKeys()) =>
  digest(keys, "session", token);

const sessionExpiry = (maxAge: number) => new Date(Date.now() + maxAge * 1000);

export function prepareSession(config: AuthConfig) {
  const token = randomBytes(32).toString("base64url");
  const maxAge = config.sessionSeconds;
  return {
    cookie: { token, maxAge },
    record: {
      tokenHash: hashToken(token, config),
      expiresAt: sessionExpiry(maxAge),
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

async function sessionToken(restaurantId: string) {
  const token = (await cookies()).get(cookieName(restaurantId))?.value;
  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
}

export async function currentCustomerSession(restaurantId: string) {
  const token = await sessionToken(restaurantId);
  return token ? findSessionExpiry(restaurantId, hashToken(token)) : null;
}

// Eligible 24 hours after issue or the last extension.
function renewalThreshold(expiresAt: Date) {
  return new Date(expiresAt.getTime() - sessionRenewalMs);
}

export function sessionTiming(
  expiresAt: Date,
  renewThrough = renewalThreshold(sessionExpiry(authConfig().sessionSeconds))
): StorefrontSession {
  return {
    renewAfterMs: Math.max(0, expiresAt.getTime() - renewThrough.getTime()),
  };
}

export async function storefrontSession(
  restaurantId: string,
  { renew = false } = {}
): Promise<StorefrontSession | null> {
  const token = await sessionToken(restaurantId);
  if (!token) return null;

  const config = authConfig();
  const hash = hashToken(token, config);
  const maxAge = config.sessionSeconds;
  const expiresAt = sessionExpiry(maxAge);
  const renewThrough = renewalThreshold(expiresAt);
  if (renew) {
    const extended = await extendSession(restaurantId, hash, {
      renewThrough,
      expiresAt,
    });
    if (extended) {
      await setSessionCookie(restaurantId, { token, maxAge });
      return { renewAfterMs: sessionRenewalMs };
    }
  }

  // A concurrent renewal is still a valid session.
  const session = await findSessionExpiry(restaurantId, hash);
  if (!session) return null;
  return sessionTiming(session.expiresAt, renewThrough);
}

export async function logout(restaurantId: string) {
  const token = await sessionToken(restaurantId);
  if (token) await revokeSession(restaurantId, hashToken(token));
  await setSessionCookie(restaurantId, { token: "", maxAge: 0 });
}
