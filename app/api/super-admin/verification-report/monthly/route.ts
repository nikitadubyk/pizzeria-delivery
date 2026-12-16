import { createPaginationMeta } from "@/app/api/common/list-query";
import { validateSearchParams } from "@/app/api/common/validate-request";
import { superAdminHandler } from "../../auth";
import { readCosts } from "../cost.repository";
import { costQuerySchema } from "../cost.validation";

export const GET = superAdminHandler(
  "Не удалось загрузить расходы на вход",
  async (db, request) => {
    const { page, limit, ...filters } = await validateSearchParams(
      request,
      costQuerySchema
    );
    const { items, totals, total } = await readCosts(db, filters, {
      page,
      limit,
    });
    return {
      items,
      totals,
      pagination: createPaginationMeta({ page, limit, total }),
    };
  }
);
