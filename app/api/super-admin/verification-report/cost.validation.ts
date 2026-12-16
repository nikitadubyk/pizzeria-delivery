import * as yup from "yup";
import { VERIFICATION_MONTH_PATTERN } from "@/api-contracts/verification-costs";
import { createSearchPaginationSchema } from "@/app/api/common/list-query";
import { restaurantPathParamsSchema } from "@/app/api/restaurants/restaurant.validation";

const month = yup
  .string()
  .matches(VERIFICATION_MONTH_PATTERN, "Выберите месяц в формате ГГГГ-ММ")
  .required();
export const periodSchema = restaurantPathParamsSchema.shape({
  month,
});
export const filtersSchema = periodSchema.partial();
export const costQuerySchema = createSearchPaginationSchema({
  defaultLimit: 10,
  maxLimit: 100,
})
  .omit(["search"])
  .concat(filtersSchema);

const amount = yup
  .number()
  .integer()
  .min(0)
  .max(Number.MAX_SAFE_INTEGER)
  .required();
export const invoiceSchema = periodSchema.shape({
  expectedKopecks: amount.positive(),
  expectedBilledKopecks: amount,
});
