import { solveChallenge, type Challenge } from "altcha-lib";
import { deriveKey } from "altcha-lib/algorithms/web/pbkdf2";

export async function solveCaptcha(challenge: Challenge): Promise<string> {
  const solution = await solveChallenge({
    challenge,
    deriveKey,
    timeout: 15_000,
  });
  if (!solution)
    throw new Error(
      "Проверка заняла слишком много времени. Попробуйте ещё раз."
    );
  return JSON.stringify({ challenge, solution });
}
