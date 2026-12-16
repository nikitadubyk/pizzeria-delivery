import { randomUUID } from "node:crypto";
import type { VerificationMethod } from "@/api-contracts/customer-auth";
import type { AuthConfig } from "./config";
import { digest } from "./policy";

type FailureReason =
  | "TIMEOUT"
  | "NETWORK_ERROR"
  | "HTTP_ERROR"
  | "INVALID_JSON"
  | "INVALID_RESPONSE"
  | "PROVIDER_REJECTED"
  | "CONFLICTING_RESPONSE"
  | "INVALID_OPERATION_ID"
  | "RECIPIENT_MISMATCH"
  | "INVALID_COST"
  | "UNEXPECTED_STATUS"
  | "DUPLICATE_OPERATION"
  | "PROVIDER_EXCEPTION";

export type Delivery = {
  status: "ACCEPTED" | "REJECTED" | "UNKNOWN";
  operationId: string | null;
  costKopecks: number | null;
  failureReason?: FailureReason;
  providerErrorCode?: number | null;
  httpStatus?: number;
  durationMs?: number;
};

export const uncertain = (
  failureReason: FailureReason,
  operationId: string | null = null
): Delivery => ({
  status: "UNKNOWN",
  operationId,
  costKopecks: null,
  failureReason,
});

export type PhoneProvider = {
  send(input: {
    phone: string;
    method: VerificationMethod;
    code: string;
  }): Promise<Delivery>;
};

// A retry after a lost response must display the same Mock code.
export function mockVerificationCode(
  config: AuthConfig,
  attemptId: string,
  length: number
) {
  const hash = digest(config, "mock-code", attemptId);
  const value = parseInt(hash.slice(0, 12), 16) % 10 ** length;
  return String(value).padStart(length, "0");
}

export const mockProvider: PhoneProvider = {
  async send() {
    if (process.env.NODE_ENV === "production") throw new Error("Mock disabled");
    return { status: "ACCEPTED", operationId: randomUUID(), costKopecks: 0 };
  },
};
