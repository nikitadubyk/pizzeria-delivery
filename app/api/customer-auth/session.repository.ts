import type { CustomerIdentity } from "@/api-contracts/customer-auth";
import type { Prisma } from "@/app/generated/prisma/client";
import { getRestaurantDb, type RestaurantDb } from "@/lib/prisma";

const customerIdentity = { id: true, phone: true } as const;

export type SessionRecord = Pick<
  Prisma.CustomerSessionUncheckedCreateInput,
  "tokenHash" | "expiresAt"
>;

export async function createCustomerSession(
  tx: Pick<RestaurantDb, "customer" | "customerSession">,
  restaurantId: string,
  phone: string,
  now: Date,
  session: SessionRecord
): Promise<CustomerIdentity | null> {
  let [customer] = await tx.customer.updateManyAndReturn({
    where: { phone, isActive: true },
    data: { lastLoginAt: now },
    select: customerIdentity,
  });

  if (!customer) {
    const [createdCustomer] = await tx.customer.createManyAndReturn({
      data: { restaurantId, phone, lastLoginAt: now },
      skipDuplicates: true,
      select: customerIdentity,
    });
    // A disabled customer still owns the phone. Keep the OTP consumed.
    if (!createdCustomer) return null;
    customer = createdCustomer;
  }

  await tx.customerSession.create({
    data: { ...session, restaurantId, customerId: customer.id },
    select: { id: true },
  });
  return customer;
}

const activeSession = (
  tokenHash: string,
  renewThrough?: Date
): Prisma.CustomerSessionWhereInput => ({
  tokenHash,
  revokedAt: null,
  expiresAt: { gt: new Date(), lte: renewThrough },
  customer: { isActive: true, restaurant: { status: "ACTIVE" } },
});

export function findSessionExpiry(restaurantId: string, tokenHash: string) {
  return getRestaurantDb(restaurantId).customerSession.findFirst({
    where: activeSession(tokenHash),
    select: { expiresAt: true, customerId: true },
  });
}

export async function extendSession(
  restaurantId: string,
  tokenHash: string,
  { renewThrough, expiresAt }: { renewThrough: Date; expiresAt: Date }
): Promise<boolean> {
  // Recheck the deadline in the write so only one concurrent tab can renew.
  const db = getRestaurantDb(restaurantId);
  const { count } = await db.customerSession.updateMany({
    where: activeSession(tokenHash, renewThrough),
    data: { expiresAt },
  });
  return count > 0;
}

export async function revokeSession(restaurantId: string, tokenHash: string) {
  await getRestaurantDb(restaurantId).customerSession.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
