import { randomInt } from "node:crypto";
import { isIP } from "node:net";
import dayjs from "dayjs";
import {
  VERIFICATION_CODE_LENGTH,
  type Challenge,
  type SendCodeRequest,
  type VerifyCodeRequest,
} from "@/api-contracts/customer-auth";
import { ApiError, HttpStatus } from "../common/api-response";
import { consumeCode, finishAttempt, reserveAttempt } from "./auth.repository";
import { verifyCaptcha } from "./captcha";
import { authConfig, steps } from "./config";
import { digest, secondsLeft } from "./policy";
import { mockProvider, mockVerificationCode, uncertain } from "./provider";
import { prepareSession } from "./session";
import { smsPilot } from "./smspilot";

const warnings = {
  ACCEPTED: undefined,
  REJECTED: "Отправка отклонена. Дождитесь следующей попытки.",
  UNKNOWN: "Не удалось подтвердить отправку. Дождитесь следующей попытки.",
};

function requireClientIp(ip: string | null) {
  if (!ip || ip.includes("%") || !isIP(ip))
    throw new ApiError(
      "Не удалось проверить адрес запроса",
      HttpStatus.FORBIDDEN
    );
  return ip.includes(":")
    ? new URL("http://[" + ip + "]").hostname.slice(1, -1)
    : ip;
}

export async function sendCode(
  restaurantId: string,
  input: SendCodeRequest,
  ip: string | null
): Promise<Challenge> {
  const config = authConfig();
  const mock = config.provider === "mock";
  const provider = mock ? mockProvider : smsPilot();
  const address = mock ? (ip ?? "local") : requireClientIp(ip);
  await verifyCaptcha(restaurantId, input, config.provider);
  const { attemptId, method, step, retryAt, expiresAt, replay } =
    await reserveAttempt(restaurantId, input, address, config);
  const length = VERIFICATION_CODE_LENGTH[method];
  const mockCode = mock
    ? mockVerificationCode(config, attemptId, length)
    : undefined;
  let status = replay;
  if (!status) {
    const code =
      mockCode ?? String(randomInt(10 ** length)).padStart(length, "0");
    // A timeout may mean the operator has already charged us. Never retry automatically.
    const started = performance.now();
    const delivery = await provider
      .send({ method, phone: input.phone, code })
      .catch(() => uncertain("PROVIDER_EXCEPTION"));
    const durationMs = Math.round(performance.now() - started);
    status = await finishAttempt(
      restaurantId,
      attemptId,
      { ...delivery, durationMs },
      digest(config, attemptId, code)
    );
  }
  const now = dayjs();
  return {
    attemptId,
    method,
    digits: length,
    nextMethod: steps[step + 1]?.method ?? null,
    retryAfterSeconds: secondsLeft(retryAt, now),
    expiresInSeconds: secondsLeft(expiresAt, now),
    mockCode: status === "ACCEPTED" ? mockCode : undefined,
    canVerify: status === "ACCEPTED",
    warning: warnings[status],
  };
}

export async function verifyCode(
  restaurantId: string,
  { attemptId, code }: VerifyCodeRequest,
  guestTokenHash?: string | null
) {
  const config = authConfig();
  const session = prepareSession(config);
  const customer = await consumeCode({
    restaurantId,
    attemptId,
    codeHash: digest(config, attemptId, code),
    session: session.record,
    guestTokenHash,
  });
  return { customer, session: session.cookie };
}
