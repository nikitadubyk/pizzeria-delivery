export const VERIFICATION_CODE_LENGTH = { FLASHCALL: 4, SMS: 6 } as const;
export type VerificationMethod = keyof typeof VERIFICATION_CODE_LENGTH;
export const terminalVerificationErrors = [
  "CODE_EXPIRED",
  "ATTEMPTS_EXHAUSTED",
  "CUSTOMER_DISABLED",
] as const;
export type VerificationErrorCode =
  "CODE_INVALID" | (typeof terminalVerificationErrors)[number];
export type CustomerIdentity = { id: string; phone: string };
export type StorefrontSession = { renewAfterMs: number };
export type CaptchaRequest = {
  phone: string;
  requestId: string;
  previousAttemptId?: string;
};
export type SendCodeRequest = CaptchaRequest & { captchaToken: string };
export type VerifyCodeRequest = { attemptId: string; code: string };
export type Challenge = {
  attemptId: string;
  method: VerificationMethod;
  digits: number;
  nextMethod: VerificationMethod | null;
  retryAfterSeconds: number;
  expiresInSeconds: number;
  canVerify: boolean;
  mockCode?: string;
  warning?: string;
};
export type VerificationReportRow = {
  restaurantId: string;
  provider: string;
  method: VerificationMethod;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "UNKNOWN";
  count: number;
  costKopecks: number | null;
  billableKopecks: number;
};
