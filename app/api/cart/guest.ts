import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { joinStrings } from "@/lib/join-strings";
import { requiresHttps } from "../customer-auth/config";

const lifetimeSeconds = 30 * 24 * 60 * 60;
const cookieName = (restaurantId: string) =>
  joinStrings([requiresHttps() && "__Host", "cart", restaurantId], "-");
const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export async function guestCartHash(
  restaurantId: string
): Promise<string | null> {
  const token = (await cookies()).get(cookieName(restaurantId))?.value;
  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? hashToken(token) : null;
}

export function newGuestCart() {
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    guestTokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + lifetimeSeconds * 1000),
  };
}

export async function setGuestCookie(restaurantId: string, token: string) {
  (await cookies()).set(cookieName(restaurantId), token, {
    httpOnly: true,
    secure: requiresHttps(),
    sameSite: "lax",
    path: "/",
    maxAge: token ? lifetimeSeconds : 0,
  });
}
