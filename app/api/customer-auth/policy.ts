import dayjs, { type Dayjs } from "dayjs";
import { createHmac } from "node:crypto";
import { ApiError, HttpStatus } from "../common/api-response";
import { hourlyLimits, steps, type AuthConfig } from "./config";

export function digest(
  config: Pick<AuthConfig, "provider" | "secret">,
  kind: string,
  value: string
): string {
  return createHmac("sha256", config.secret)
    .update([config.provider, kind, value].join(":"))
    .digest("hex");
}

export function secondsLeft(date: Date, now: Dayjs) {
  return Math.max(0, Math.ceil(dayjs(date).diff(now, "second", true)));
}

export function nextStep(
  current: {
    currentAttemptId: string;
    step: number;
    retryAt: Date;
    expiresAt: Date;
    verifiedAt: Date | null;
  } | null,
  previous: string | undefined,
  now: Dayjs
) {
  const next = current ? current.step + 1 : 0;
  const canContinue = current && !current.verifiedAt && steps[next];
  if (previous && (!canContinue || previous !== current.currentAttemptId)) {
    throw new ApiError("Начните вход заново", HttpStatus.CONFLICT);
  }
  if (current && now.isBefore(current.retryAt)) {
    throw new ApiError(
      "Повторите через " + secondsLeft(current.retryAt, now) + " сек.",
      HttpStatus.TOO_MANY_REQUESTS
    );
  }
  if (!canContinue) return 0;
  return previous || now.isBefore(current.expiresAt) ? next : 0;
}

export function enforceLimits(usage: typeof hourlyLimits) {
  if (
    usage.ip >= hourlyLimits.ip ||
    usage.phone >= hourlyLimits.phone ||
    usage.restaurant >= hourlyLimits.restaurant ||
    usage.platform >= hourlyLimits.platform
  ) {
    throw new ApiError(
      "Достигнут лимит отправок. Попробуйте позже",
      HttpStatus.TOO_MANY_REQUESTS
    );
  }
}
