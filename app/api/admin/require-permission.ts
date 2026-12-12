import { apiHandler } from "@/app/api/common/api-handler";
import type { HttpStatus } from "@/app/api/common/api-response";
import type { RestaurantIdentity } from "@/api-contracts";
import type { RestaurantPermission } from "@/lib/auth/restaurant-permissions";
import { getBearerToken } from "@/lib/auth/bearer-token";
import { restaurantAuth } from "./auth.service";

/** Call before reading business data or performing a mutation in restaurant APIs. */
export async function requireRestaurantPermission(
  request: Request,
  permission: RestaurantPermission
): Promise<RestaurantIdentity> {
  return restaurantAuth.authorize(await getBearerToken(request), permission);
}

export function restaurantHandler<C extends unknown[]>(
  permission: RestaurantPermission,
  fallback: string,
  handle: (
    identity: RestaurantIdentity,
    request: Request,
    ...context: C
  ) => Promise<unknown>,
  status?: HttpStatus
) {
  return apiHandler(
    fallback,
    async (request, ...context: C) => {
      const identity = await requireRestaurantPermission(request, permission);
      return handle(identity, request, ...context);
    },
    status
  );
}
