export type ApiErrorDetails = { message: string; code?: string };

export function getApiErrorDetails(
  error: unknown,
  fallback = "Не удалось выполнить запрос"
): ApiErrorDetails {
  const data =
    error && typeof error === "object" && "data" in error ? error.data : null;
  if (!data || typeof data !== "object") return { message: fallback };
  return {
    message:
      "error" in data && typeof data.error === "string" ? data.error : fallback,
    code:
      "code" in data && typeof data.code === "string" ? data.code : undefined,
  };
}

export function getApiErrorMessage(error: unknown, fallback?: string): string {
  return getApiErrorDetails(error, fallback).message;
}
