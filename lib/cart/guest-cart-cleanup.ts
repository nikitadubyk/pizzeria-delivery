import { systemDb } from "@/lib/prisma";

const batchSize = 500;

export async function cleanupGuestCarts(
  { date: cutoff }: { date: Date },
  restaurantId?: string
): Promise<number> {
  let deleted = 0;
  for (;;) {
    const { count } = await systemDb.cart.deleteMany({
      where: { restaurantId, customerId: null, expiresAt: { lte: cutoff } },
      limit: batchSize,
    });
    deleted += count;
    if (count < batchSize) return deleted;
  }
}
