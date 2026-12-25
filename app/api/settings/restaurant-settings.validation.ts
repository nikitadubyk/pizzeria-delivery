import * as yup from "yup";

import { DELIVERY_PRICE_MAX } from "@/api-contracts";
import { patchSchema } from "@/app/api/common/validation";
import {
  contactFields,
  orderSettingsFields,
  restaurantPrimaryColorSchema,
  scheduleFields,
} from "@/lib/validation/restaurant-settings";

const invalidSettingsMessage = "Некорректные данные настроек";

export const updateRestaurantSettingsRequestSchema = patchSchema(
  yup
    .object({
      ...scheduleFields,
      ...orderSettingsFields,
      ...contactFields,
      deliveryPrice: yup
        .number()
        .strict()
        .typeError("Введите цену доставки")
        .integer("Цена доставки должна быть указана в целых копейках")
        .min(0, "Цена доставки не должна быть отрицательной")
        .max(
          DELIVERY_PRICE_MAX,
          `Цена доставки не должна превышать ${DELIVERY_PRICE_MAX} копеек`
        )
        .required("Введите цену доставки"),
      primaryColor: restaurantPrimaryColorSchema
        .transform((value: unknown) =>
          typeof value === "string" ? value.toLowerCase() || null : value
        )
        .nullable()
        .optional(),
    })
    .typeError(invalidSettingsMessage)
    .required(invalidSettingsMessage)
);
