import type { VerificationReportRow } from "@/api-contracts/customer-auth";
import type { SuperAdminDb } from "@/lib/prisma";

export async function verificationReport(
  db: SuperAdminDb,
  restaurantId: string,
  from: Date,
  to: Date
): Promise<VerificationReportRow[]> {
  const rows = await db.verificationAttempt.groupBy({
    by: ["provider", "method", "status"],
    where: { restaurantId, createdAt: { gte: from, lt: to } },
    _count: { _all: true },
    _sum: { costKopecks: true, billableKopecks: true },
    orderBy: [{ provider: "asc" }, { method: "asc" }, { status: "asc" }],
  });
  return rows.map(({ provider, method, status, _sum, _count }) => ({
    restaurantId,
    provider,
    method,
    status,
    count: _count._all,
    costKopecks: _sum.costKopecks,
    billableKopecks: _sum.billableKopecks ?? 0,
  }));
}
