import { systemDb } from "@/lib/prisma";

const batchSize = 500;

export async function cleanupCustomerSessions(
  { date: cutoff }: { date: Date },
  restaurantId?: string
): Promise<number> {
  let deleted = 0;
  for (;;) {
    const { count } = await systemDb.customerSession.deleteMany({
      where: {
        restaurantId,
        OR: [{ expiresAt: { lte: cutoff } }, { revokedAt: { lte: cutoff } }],
      },
      limit: batchSize,
    });
    deleted += count;
    if (count < batchSize) return deleted;
  }
}
