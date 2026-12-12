import { ApiError, HttpStatus } from "@/app/api/common/api-response";
import type { Schema } from "yup";
import { ValidationError } from "yup";

export const validateRequestData = async <T>(
  value: unknown,
  schema: Schema<T>,
  errorStatus = HttpStatus.BAD_REQUEST
): Promise<T> => {
  try {
    return await schema.validate(value, {
      abortEarly: false,
      stripUnknown: true,
    });
  } catch (error) {
    if (error instanceof ValidationError) {
      throw new ApiError(error.errors[0] ?? "Некорректные данные", errorStatus);
    }

    throw error;
  }
};

export async function validateRequestBody<T>(
  request: Request,
  schema: Schema<T>
): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new ApiError("Некорректное тело запроса", HttpStatus.BAD_REQUEST);
    }
    throw error;
  }
  return validateRequestData(body, schema);
}

export function validateSearchParams<T>(
  request: Request,
  schema: Schema<T>
): Promise<T> {
  return validateRequestData(
    Object.fromEntries(new URL(request.url).searchParams),
    schema
  );
}
