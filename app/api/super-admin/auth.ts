import { apiHandler } from "@/app/api/common/api-handler";
import type { HttpStatus } from "@/app/api/common/api-response";
import { userService } from "@/app/api/users/user.service";
import { getBearerToken } from "@/lib/auth/bearer-token";
import { getSuperAdminDb, type SuperAdminDb } from "@/lib/prisma";

export function superAdminHandler<C extends unknown[]>(
  fallback: string,
  handle: (
    db: SuperAdminDb,
    request: Request,
    ...context: C
  ) => Promise<unknown>,
  status?: HttpStatus
) {
  return apiHandler(
    fallback,
    async (request, ...context: C) => {
      const userId = await userService.verifySuperAdminToken(
        await getBearerToken(request)
      );
      const db = await getSuperAdminDb(userId);
      return handle(db, request, ...context);
    },
    status
  );
}
