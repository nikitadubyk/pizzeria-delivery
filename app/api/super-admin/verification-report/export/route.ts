import { validateSearchParams } from "@/app/api/common/validate-request";
import { superAdminHandler } from "../../auth";
import { readCosts } from "../cost.repository";
import { filtersSchema } from "../cost.validation";
import { costsCsv, CSV_CONTENT_TYPE } from "@/lib/verification-csv";

export const GET = superAdminHandler(
  "Не удалось экспортировать отчёт",
  async (db, request) => {
    const filters = await validateSearchParams(request, filtersSchema);
    const { items, totals } = await readCosts(db, filters);
    return new Response(costsCsv(items, totals), {
      headers: {
        "Content-Type": CSV_CONTENT_TYPE,
        "Content-Disposition": 'attachment; filename="verification-costs.csv"',
        "Cache-Control": "no-store",
      },
    });
  }
);
