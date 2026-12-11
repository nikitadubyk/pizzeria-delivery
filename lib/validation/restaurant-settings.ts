import * as yup from "yup";

import { RESTAURANT_PRIMARY_COLOR_PATTERN } from "@/api-contracts/restaurant-settings";

const invalidColorMessage = "Введите цвет в формате #RRGGBB";

export const restaurantPrimaryColorSchema = yup
  .string()
  .typeError(invalidColorMessage)
  .transform((value: unknown) =>
    typeof value === "string" ? value.trim() : value
  )
  .matches(RESTAURANT_PRIMARY_COLOR_PATTERN, {
    excludeEmptyString: true,
    message: invalidColorMessage,
  });
