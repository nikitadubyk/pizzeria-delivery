import {
  terminalVerificationErrors,
  type Challenge,
} from "@/api-contracts/customer-auth";
import { getApiErrorDetails, type ApiErrorDetails } from "@/store/api/error";

export function dialogTitle(challenge: Challenge | null) {
  if (!challenge) return "Укажите телефон";
  return challenge.method === "FLASHCALL" ? "Входящий звонок" : "Код из СМС";
}

export function resendLabel(method: Challenge["nextMethod"], seconds: number) {
  const action =
    method === "SMS"
      ? "Получить СМС"
      : method === "FLASHCALL"
        ? "Повторить звонок"
        : "Начать заново";
  return seconds ? `${action} через ${seconds} с` : action;
}

export function hasStatus(reason: unknown, status: number | string) {
  return (
    typeof reason === "object" &&
    reason !== null &&
    "status" in reason &&
    reason.status === status
  );
}

export function isTerminalVerificationError({
  code,
}: ApiErrorDetails): boolean {
  return terminalVerificationErrors.some((terminal) => terminal === code);
}

export function authError(reason: unknown): ApiErrorDetails {
  if (reason instanceof Error || hasStatus(reason, "CUSTOM_ERROR"))
    return { message: "Не удалось выполнить проверку. Попробуйте ещё раз." };
  return getApiErrorDetails(
    reason,
    "Не удалось связаться с сервером. Попробуйте ещё раз."
  );
}

export function codeStepMessage(
  error: ApiErrorDetails | null,
  expired: boolean,
  warning?: string
) {
  if (expired && (!error || error.code === "CODE_INVALID"))
    return "Код истёк. Запросите новый.";
  return error?.message ?? warning;
}
