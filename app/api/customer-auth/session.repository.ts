import dayjs from "dayjs";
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

export async function findSession(
  restaurantId: string,
  tokenHash: string
): Promise<CustomerIdentity | null> {
  return getRestaurantDb(restaurantId).customer.findFirst({
    where: {
      isActive: true,
      restaurant: { status: "ACTIVE" },
      sessions: {
        some: {
          restaurantId,
          tokenHash,
          revokedAt: null,
          expiresAt: { gt: dayjs().toDate() },
        },
      },
    },
    select: customerIdentity,
  });
}

export async function revokeSession(restaurantId: string, tokenHash: string) {
  await getRestaurantDb(restaurantId).customerSession.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: dayjs().toDate() },
  });
}
