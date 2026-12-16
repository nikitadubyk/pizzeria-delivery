import { ApiError, HttpStatus } from "../common/api-response";
import { uncertain, type Delivery, type PhoneProvider } from "./provider";

function providerValue(value: unknown): string {
  if (typeof value === "string") return value;
  return typeof value === "number" && Number.isSafeInteger(value)
    ? String(value)
    : "";
}

function kopecks(value: unknown): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const price = String(value);
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(price)) return null;
  const [rubles, fraction = ""] = price.split(".");
  return Number(rubles) * 100 + Number(fraction.padEnd(2, "0"));
}

type PilotResponse = {
  error?: { code?: unknown };
  send?: {
    server_id?: string | number;
    status?: string | number;
    price?: string;
    phone?: string | number;
    error?: unknown;
  }[];
  cost?: string | number;
};

// Provider descriptions may echo the request. Only keep short numeric error codes.
function errorCode(data: PilotResponse | null) {
  const value = providerValue(data?.error?.code ?? data?.send?.[0]?.error);
  return /^[1-9]\d{0,2}$/.test(value) ? Number(value) : null;
}

function rejected(operationId: string | null): Delivery {
  return {
    status: "REJECTED",
    operationId,
    costKopecks: 0,
    failureReason: "PROVIDER_REJECTED",
  };
}

function parseResult(data: PilotResponse, recipient?: string): Delivery {
  if (!data || typeof data !== "object") return uncertain("INVALID_RESPONSE");
  const items = data.send;
  const total = data.cost === undefined ? undefined : kopecks(data.cost);
  const noCharge = total === undefined || total === 0;
  if (data.error) {
    return !items &&
      noCharge &&
      /^[1-9]\d*$/.test(providerValue(data.error.code))
      ? rejected(null)
      : uncertain("CONFLICTING_RESPONSE");
  }
  if (!Array.isArray(items) || items.length !== 1 || !items[0])
    return uncertain("INVALID_RESPONSE");
  const item = items[0];
  const operationId = providerValue(item.server_id);
  if (!/^[1-9]\d{0,31}$/.test(operationId))
    return uncertain("INVALID_OPERATION_ID");
  const status = providerValue(item.status);
  if (recipient && providerValue(item.phone) !== recipient)
    return uncertain("RECIPIENT_MISMATCH", operationId);
  const price = item.price === undefined ? undefined : kopecks(item.price);
  if (status === "-2" && noCharge && (price === undefined || price === 0)) {
    return rejected(operationId);
  }
  if (!["0", "1", "2"].includes(status))
    return uncertain("UNEXPECTED_STATUS", operationId);
  if (item.error != null && providerValue(item.error) !== "0")
    return uncertain("CONFLICTING_RESPONSE", operationId);
  const costKopecks = total ?? price;
  if (total === null || price === null || costKopecks === undefined)
    return uncertain("INVALID_COST", operationId);
  if (total !== undefined && price !== undefined && total !== price)
    return uncertain("CONFLICTING_RESPONSE", operationId);
  return { status: "ACCEPTED", operationId, costKopecks };
}

export function parseDelivery(
  data: PilotResponse,
  recipient?: string
): Delivery {
  const result = parseResult(data, recipient);
  return result.status === "ACCEPTED"
    ? result
    : { ...result, providerErrorCode: errorCode(data) };
}

async function dispatch(
  body: URLSearchParams,
  recipient: string
): Promise<Delivery> {
  const signal = AbortSignal.timeout(10_000);
  let response: Response | undefined;
  let data: PilotResponse;
  try {
    response = await fetch("https://smspilot.ru/api.php", {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      signal,
      body,
    });
    data = await response.json();
  } catch (error) {
    const httpStatus = response?.status;
    if (
      signal.aborted ||
      (error instanceof Error && error.name === "TimeoutError")
    )
      return { ...uncertain("TIMEOUT"), httpStatus };
    if (response && !response.ok)
      return { ...uncertain("HTTP_ERROR"), httpStatus };
    const invalidJson = response && error instanceof SyntaxError;
    return {
      ...uncertain(invalidJson ? "INVALID_JSON" : "NETWORK_ERROR"),
      httpStatus,
    };
  }
  const result = response.ok
    ? parseDelivery(data, recipient)
    : { ...uncertain("HTTP_ERROR"), providerErrorCode: errorCode(data) };
  return { ...result, httpStatus: response.status };
}

export function smsPilot(): PhoneProvider {
  const apikey = process.env.SMSPILOT_API_KEY;
  const sender = process.env.SMSPILOT_SENDER;
  if (!apikey || !sender || sender.toUpperCase() === "FLASHCALL")
    throw new ApiError("Отправка недоступна", HttpStatus.BAD_GATEWAY);
  return {
    async send({ method, phone, code }) {
      const call = method === "FLASHCALL";
      const to = phone.slice(1);
      const params = {
        apikey,
        format: "json",
        to,
        from: call ? "FLASHCALL" : sender,
        send: call ? code : "Код подтверждения: " + code,
      };
      return dispatch(new URLSearchParams(params), to);
    },
  };
}
