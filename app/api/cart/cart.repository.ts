import type { CartEntry } from "@/api-contracts/cart";
import type { RestaurantDb } from "@/lib/prisma";
import type { CartOwner, Transaction } from "./types";

const activeGuestCart = (guestTokenHash: string) => ({
  guestTokenHash,
  expiresAt: { gt: new Date() },
});

export async function findCart(
  db: Pick<RestaurantDb, "cart">,
  owner: CartOwner
) {
  const row = await db.cart.findFirst({
    where:
      "customerId" in owner ? owner : activeGuestCart(owner.guestTokenHash),
    select: { id: true, items: true },
  });
  // Only validated, server-generated entries are written to this JSON column.
  return row && { id: row.id, items: row.items as CartEntry[] };
}

export async function lockCart(
  tx: Transaction,
  restaurantId: string,
  owner: CartOwner
) {
  // Also serialize the first write, when there is no row to lock yet.
  const key =
    restaurantId +
    ":cart:" +
    ("customerId" in owner ? owner.customerId : owner.guestTokenHash);
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
}

export async function updateStoredCart(
  tx: Transaction,
  id: string,
  items: CartEntry[]
) {
  if (!items.length) {
    await tx.cart.delete({ where: { id }, select: { id: true } });
  } else {
    await tx.cart.update({
      where: { id },
      data: { items },
      select: { id: true },
    });
  }
}

export async function createCart(
  tx: Transaction,
  restaurantId: string,
  owner: { customerId: string } | { guestTokenHash: string; expiresAt: Date },
  items: CartEntry[]
) {
  await tx.cart.create({
    data: { restaurantId, ...owner, items },
    select: { id: true },
  });
}

export async function claimGuestCart(
  tx: Transaction,
  restaurantId: string,
  guestTokenHash: string,
  customerId: string
): Promise<void> {
  await lockCart(tx, restaurantId, { guestTokenHash });
  const guest = await tx.cart.findFirst({
    where: activeGuestCart(guestTokenHash),
    select: { id: true },
  });
  if (!guest) return;

  await lockCart(tx, restaurantId, { customerId });
  await tx.cart.deleteMany({ where: { customerId } });
  await tx.cart.update({
    where: { id: guest.id },
    data: { customerId, guestTokenHash: null, expiresAt: null },
    select: { id: true },
  });
}
