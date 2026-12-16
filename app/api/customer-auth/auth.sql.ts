import type { Prisma } from "@/app/generated/prisma/client";
import { requireRecord } from "../common/repository-errors";
import type { hourlyLimits } from "./config";

type Transaction = Pick<Prisma.TransactionClient, "$queryRaw" | "$executeRaw">;

export async function lockActiveRestaurant(
  tx: Transaction,
  restaurantId: string
) {
  const [active] = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Restaurant"
    WHERE id = ${restaurantId} AND status = 'ACTIVE'
    FOR SHARE
  `;
  requireRecord("restaurant", active ?? null);
}

// Serialize the platform-wide quota check and insert across app instances.
export function lockSendAttempts(tx: Transaction) {
  return tx.$executeRaw`SELECT pg_advisory_xact_lock(58427, 1)`;
}

export type AttemptScope = Pick<
  Prisma.VerificationAttemptCreateManyInput,
  "restaurantId" | "provider" | "phoneHash" | "ipHash"
>;

export async function hourlyUsage(
  tx: Transaction,
  scope: AttemptScope,
  since: Date
) {
  const { restaurantId, provider, phoneHash, ipHash } = scope;
  const [usage] = await tx.$queryRaw<(typeof hourlyLimits)[]>`
    SELECT
      count(*) FILTER (WHERE "ipHash" = ${ipHash})::int AS ip,
      count(*) FILTER (WHERE "phoneHash" = ${phoneHash})::int AS phone,
      count(*) FILTER (WHERE "restaurantId" = ${restaurantId})::int AS restaurant,
      count(*)::int AS platform
    FROM "VerificationAttempt"
    WHERE provider = ${provider} AND "createdAt" >= ${since}
  `;
  return usage;
}
