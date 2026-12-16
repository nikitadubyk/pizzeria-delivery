import dayjs from "dayjs";
import { createHmac } from "node:crypto";
import { createChallenge, verifySolution, type Payload } from "altcha-lib";
import { deriveKey } from "altcha-lib/algorithms/pbkdf2";
import type {
  CaptchaRequest,
  SendCodeRequest,
} from "@/api-contracts/customer-auth";
import { ApiError, HttpStatus } from "../common/api-response";
import { authConfig } from "./config";

function signingKey(
  restaurantId: string,
  input: CaptchaRequest,
  provider: string
) {
  const secret = process.env.ALTCHA_SECRET;
  if (!secret || secret.length < 32)
    throw new ApiError("Вход временно недоступен", HttpStatus.BAD_GATEWAY);

  // The unique (restaurantId, requestId) reservation consumes this proof.
  return createHmac("sha256", secret)
    .update(
      JSON.stringify([
        provider,
        restaurantId,
        input.phone,
        input.requestId,
        input.previousAttemptId,
      ])
    )
    .digest("hex");
}

export function issueCaptcha(restaurantId: string, input: CaptchaRequest) {
  return createChallenge({
    algorithm: "PBKDF2/SHA-256",
    cost: 5000,
    keyPrefix: "00",
    expiresAt: dayjs().add(90, "second").toDate(),
    hmacSignatureSecret: signingKey(restaurantId, input, authConfig().provider),
    deriveKey,
  });
}

export async function verifyCaptcha(
  restaurantId: string,
  input: SendCodeRequest,
  provider: string
) {
  const hmacSignatureSecret = signingKey(restaurantId, input, provider);
  try {
    const { challenge, solution }: Payload = JSON.parse(input.captchaToken);
    const result = await verifySolution({
      challenge,
      solution,
      hmacSignatureSecret,
      deriveKey,
    });
    if (result.verified) return;
  } catch {
    // Invalid JSON and malformed proof fields are equivalent to an invalid signature.
  }
  throw new ApiError(
    "Проверка не пройдена. Попробуйте ещё раз.",
    HttpStatus.FORBIDDEN
  );
}
