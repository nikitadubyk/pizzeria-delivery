import type {
  CostFilters,
  CostRow,
  CostTotals,
  IssueInvoice,
  VerificationPeriod,
} from "@/api-contracts/verification-costs";
import { getOffsetPagination } from "@/app/api/common/list-query";
import type { ResolvedSearchPaginationQuery } from "@/api-contracts";
import type { SuperAdminDb } from "@/lib/prisma";
import { requireRecord } from "@/app/api/common/repository-errors";
import { ApiError, HttpStatus } from "@/app/api/common/api-response";

import {
  monthlyCostsSql,
  lockRestaurantSql,
  claimAttemptsSql,
} from "./cost.sql";

type Summary = { items: CostRow[]; totals: CostTotals; total: number };

export async function readCosts(
  db: SuperAdminDb,
  filters: CostFilters,
  pagination?: ResolvedSearchPaginationQuery
): Promise<Summary> {
  const page = pagination && getOffsetPagination(pagination);
  const [result] = await db.$queryRaw<Summary[]>(
    monthlyCostsSql(filters, page)
  );
  return result;
}

export function readInvoices(
  db: SuperAdminDb,
  { restaurantId, month }: VerificationPeriod
) {
  return db.verificationInvoice.findMany({
    where: { restaurantId, month },
    orderBy: { id: "desc" },
  });
}

export function createInvoice(db: SuperAdminDb, input: IssueInvoice) {
  const { restaurantId, month, expectedKopecks, expectedBilledKopecks } = input;
  return db.$transaction(async (tx) => {
    // Serialize invoice confirmations without blocking new sends referencing the restaurant.
    const [restaurant] = await tx.$queryRaw<{ name: string }[]>(
      lockRestaurantSql(restaurantId)
    );
    requireRecord("restaurant", restaurant ?? null);
    const previous = await tx.verificationInvoice.aggregate({
      where: { restaurantId, month },
      _sum: { amountKopecks: true },
    });
    const conflict = new ApiError(
      "Начисления изменились. Обновите отчёт и проверьте сумму.",
      HttpStatus.CONFLICT
    );
    if (
      (previous._sum.amountKopecks ?? BigInt(0)) !==
      BigInt(expectedBilledKopecks)
    )
      throw conflict;
    const invoice = await tx.verificationInvoice.create({
      data: {
        restaurantId,
        restaurantName: restaurant.name,
        month,
        amountKopecks: BigInt(expectedKopecks),
      },
    });
    // Claim only still-unbilled operations. Roll back the invoice and claims together on a stale quote.
    const [claimed] = await tx.$queryRaw<{ amount: bigint | null }[]>(
      claimAttemptsSql(input, invoice.id)
    );
    if (claimed.amount !== invoice.amountKopecks) throw conflict;
    return invoice;
  });
}
