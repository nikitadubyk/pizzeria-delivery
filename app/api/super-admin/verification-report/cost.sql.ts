import type {
  CostFilters,
  VerificationPeriod,
} from "@/api-contracts/verification-costs";
import { Prisma } from "@/app/generated/prisma/client";

function periodFilter({ restaurantId, month }: CostFilters) {
  const conditions = [];
  if (restaurantId)
    conditions.push(Prisma.sql`"restaurantId" = ${restaurantId}`);
  if (month) {
    const start = new Date(month + "-01T00:00:00.000Z");
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);
    conditions.push(
      Prisma.sql`"createdAt" >= ${start} AND "createdAt" < ${end}`
    );
  }
  return conditions.length
    ? Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}`
    : Prisma.empty;
}

export function monthlyCostsSql(
  filters: CostFilters,
  page?: { skip: number; take: number }
): Prisma.Sql {
  // One snapshot for both totals and rows, including pages beyond the last result.
  return Prisma.sql`
    WITH monthly AS (
      SELECT "restaurantId", to_char("createdAt", 'YYYY-MM') AS month,
        count(*) FILTER (WHERE method = 'SMS') AS sms,
        count(*) FILTER (WHERE method = 'FLASHCALL') AS "flashCalls",
        count(*) FILTER (WHERE "costKopecks" IS NULL) AS unresolved,
        coalesce(sum("costKopecks"),0) AS "costKopecks",
        sum("billableKopecks") AS "billableKopecks",
        coalesce(sum("billableKopecks") FILTER (WHERE "invoiceId" IS NULL),0) AS "unbilledKopecks"
      FROM "VerificationAttempt" ${periodFilter(filters)}
      GROUP BY "restaurantId", month
    ), page AS (
      SELECT * FROM monthly ORDER BY month DESC, "restaurantId"
      ${page ? Prisma.sql`LIMIT ${page.take} OFFSET ${page.skip}` : Prisma.empty}
    ), rows AS (
      SELECT p.*, r.name AS "restaurantName", r.slug FROM page p
      JOIN "Restaurant" r ON r.id = p."restaurantId"
    )
    SELECT count(*)::int AS total,
      json_build_object(
        'sms', coalesce(sum(sms),0),
        'flashCalls', coalesce(sum("flashCalls"),0),
        'unresolved', coalesce(sum(unresolved),0),
        'costKopecks', coalesce(sum("costKopecks"),0),
        'billableKopecks', coalesce(sum("billableKopecks"),0),
        'unbilledKopecks', coalesce(sum("unbilledKopecks"),0)
      ) AS totals,
      (SELECT coalesce(json_agg(rows ORDER BY month DESC, "restaurantId"), '[]') FROM rows) AS items
    FROM monthly
  `;
}

export const lockRestaurantSql = (
  restaurantId: string
): Prisma.Sql => Prisma.sql`
  SELECT name FROM "Restaurant" WHERE id = ${restaurantId} FOR NO KEY UPDATE
`;

export function claimAttemptsSql(
  period: VerificationPeriod,
  invoiceId: number
): Prisma.Sql {
  return Prisma.sql`
    WITH claimed AS (
      UPDATE "VerificationAttempt" SET "invoiceId" = ${invoiceId}
      ${periodFilter(period)} AND "invoiceId" IS NULL AND status = 'ACCEPTED' AND "billableKopecks" > 0
      RETURNING "billableKopecks"
    )
    SELECT sum("billableKopecks") AS amount FROM claimed
  `;
}
