import type { VerificationMethod } from "@/api-contracts/customer-auth";
import { ApiError, HttpStatus } from "../common/api-response";

export const ttlSeconds = 180;
export const steps: readonly {
  method: VerificationMethod;
  delaySeconds: number;
}[] = [
  { method: "FLASHCALL", delaySeconds: 60 },
  { method: "FLASHCALL", delaySeconds: 60 },
  { method: "SMS", delaySeconds: ttlSeconds },
];
export const maxGuesses = 3;
const secondsPerDay = 24 * 60 * 60;
export const sessionRenewalMs = secondsPerDay * 1000;

export const hourlyLimits = {
  ip: 20,
  phone: 6,
  restaurant: 200,
  platform: 1000,
};

const configuredProvider = () => process.env.CUSTOMER_AUTH_PROVIDER ?? "mock";

export const requiresHttps = () =>
  process.env.NODE_ENV === "production" || configuredProvider() !== "mock";

export function authKeys() {
  const provider = configuredProvider();
  const secret = process.env.CUSTOMER_AUTH_SECRET;
  if (
    !secret ||
    secret.length < 32 ||
    (provider !== "smspilot" &&
      (provider !== "mock" || process.env.NODE_ENV === "production"))
  ) {
    throw new ApiError("Вход временно недоступен", HttpStatus.BAD_GATEWAY);
  }
  return { provider, secret };
}

export function authConfig() {
  const keys = authKeys();
  const sessionDays = Number(process.env.CUSTOMER_SESSION_DAYS ?? 90);
  if (!Number.isInteger(sessionDays) || sessionDays < 1 || sessionDays > 3650)
    throw new Error("Invalid CUSTOMER_SESSION_DAYS");
  return { ...keys, sessionSeconds: sessionDays * secondsPerDay };
}
export type AuthConfig = ReturnType<typeof authConfig>;
