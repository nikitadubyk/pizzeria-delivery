import dayjs from "dayjs";
import { validateSearchParams } from "@/app/api/common/validate-request";
import { verificationReport } from "./report.repository";
import { reportQuery } from "@/app/api/customer-auth/validation";
import { superAdminHandler } from "../auth";

export const GET = superAdminHandler(
  "Не удалось получить расходы на авторизацию",
  async (db, request) => {
    const { restaurantId, from, to } = await validateSearchParams(
      request,
      reportQuery
    );
    return verificationReport(
      db,
      restaurantId,
      dayjs(from).toDate(),
      dayjs(to).toDate()
    );
  }
);
