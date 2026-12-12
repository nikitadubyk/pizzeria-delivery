import { ApiResponse, HttpStatus } from "./api-response";

export function apiHandler<Context extends unknown[]>(
  fallback: string,
  handle: (request: Request, ...context: Context) => Promise<unknown>,
  status = HttpStatus.OK
): (request: Request, ...context: Context) => Promise<Response> {
  return async (request, ...context) => {
    try {
      return ApiResponse.success(await handle(request, ...context), status);
    } catch (error) {
      return ApiResponse.fromError(error, fallback);
    }
  };
}
