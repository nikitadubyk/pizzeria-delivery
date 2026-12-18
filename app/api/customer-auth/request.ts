import type { Schema } from "yup";
import { RESTAURANT_SLUG_HEADER } from "@/api-contracts/restaurants";
import { findPublicRestaurantBySlug } from "@/lib/prisma";
import { restaurantSlugSchema } from "@/lib/validation/restaurant-slug";
import { apiHandler } from "../common/api-handler";
import { ApiError, HttpStatus } from "../common/api-response";
import { requireRecord } from "../common/repository-errors";
import {
  validateRequestBody,
  validateRequestData,
} from "../common/validate-request";
import { requiresHttps } from "./config";

const slugHeader = restaurantSlugSchema.strict();

export function customerClientIp(headers: Headers): string | null {
  const tunnel = process.env.CUSTOMER_AUTH_NGROK_HOST;
  if (tunnel && headers.get("host")?.toLowerCase() === tunnel) {
    // ngrok appends the client IP after any values supplied by the caller.
    return headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || null;
  }
  return headers.get("x-real-ip");
}

export function authHostAllowed(
  restaurantId: string,
  host: string | null
): boolean {
  if (!host || !/^[a-z0-9.\[\]:-]+$/i.test(host)) return false;
  if (!requiresHttps()) return true;
  // Until the platform domain registry exists, use a server-owned mapping.
  // Never infer paid tenant ownership from the slug or a forwarded header.
  try {
    const origins = JSON.parse(process.env.CUSTOMER_AUTH_ORIGINS ?? "{}");
    return origins?.[restaurantId] === "https://" + host.toLowerCase();
  } catch {
    return false;
  }
}

export function assertCustomerRequest(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin")
    throw new ApiError("Недопустимый запрос", HttpStatus.FORBIDDEN);
  const host = request.headers.get("host");
  const origin = request.headers.get("origin");
  const scheme = requiresHttps() ? "https:" : new URL(request.url).protocol;
  if (!host || !origin || origin !== scheme + "//" + host.toLowerCase()) {
    throw new ApiError("Недопустимый запрос", HttpStatus.FORBIDDEN);
  }
}

export async function resolveStorefront(request: Request, logout = false) {
  const slug = await validateRequestData(
    request.headers.get(RESTAURANT_SLUG_HEADER),
    slugHeader
  );
  const restaurant = await findPublicRestaurantBySlug(slug);
  const allowed =
    restaurant &&
    (restaurant.status === "ACTIVE" ||
      (logout && restaurant.status === "SUSPENDED"));
  return requireRecord("restaurant", allowed ? restaurant : null);
}

async function resolveRestaurant(request: Request, logout = false) {
  const restaurant = await resolveStorefront(request, logout);
  return requireRecord(
    "restaurant",
    authHostAllowed(restaurant.id, request.headers.get("host"))
      ? restaurant
      : null
  ).id;
}

export function sessionRestaurantId(request: Request) {
  assertCustomerRequest(request);
  return resolveRestaurant(request, request.method === "DELETE");
}

export function customerPost<T>(
  fallback: string,
  schema: Schema<T>,
  handle: (restaurantId: string, input: T, request: Request) => Promise<unknown>
) {
  return apiHandler(fallback, async (request) => {
    assertCustomerRequest(request);
    const contentType = request.headers.get("content-type")?.split(";")[0];
    if (contentType?.trim().toLowerCase() !== "application/json") {
      throw new ApiError("Недопустимый запрос", HttpStatus.FORBIDDEN);
    }
    const input = await validateRequestBody(request, schema);
    const restaurantId = await resolveRestaurant(request);
    return handle(restaurantId, input, request);
  });
}
