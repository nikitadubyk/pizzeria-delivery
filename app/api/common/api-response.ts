export enum HttpStatus {
  OK = 200,
  CREATED = 201,
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  FORBIDDEN = 403,
  NOT_FOUND = 404,
  CONFLICT = 409,
  PAYLOAD_TOO_LARGE = 413,
  TOO_MANY_REQUESTS = 429,
  INTERNAL_SERVER_ERROR = 500,
  BAD_GATEWAY = 502,
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: HttpStatus,
    public readonly code?: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export class ApiResponse {
  static success<T>(data: T, status = HttpStatus.OK): Response {
    return Response.json(data, {
      status,
      headers: { "Cache-Control": "no-store" },
    });
  }

  static error(message: string, status: HttpStatus, code?: string): Response {
    return Response.json({ error: message, code }, { status });
  }

  static fromError(error: unknown, fallbackMessage: string): Response {
    if (error instanceof ApiError) {
      return ApiResponse.error(error.message, error.status, error.code);
    }

    console.error(error);
    return ApiResponse.error(fallbackMessage, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
