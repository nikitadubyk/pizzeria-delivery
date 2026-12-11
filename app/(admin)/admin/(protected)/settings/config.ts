import * as yup from "yup";

import {
  DELIVERY_PRICE_MAX,
  type RestaurantSettingsDto,
  type UpdateRestaurantSettingsRequest,
} from "@/api-contracts";
import { formatKopecks, fromKopecks, toKopecks } from "@/lib/money";
import { restaurantPrimaryColorSchema } from "@/lib/validation/restaurant-settings";

import type { RestaurantSettingsFormValues } from "./types";

const DELIVERY_PRICE_MAX_RUBLES = fromKopecks(DELIVERY_PRICE_MAX);

export const getRestaurantSettingsFormInitialValues = (
  settings?: RestaurantSettingsDto
): RestaurantSettingsFormValues => ({
  deliveryPrice: fromKopecks(settings?.deliveryPrice ?? 0),
  primaryColor: settings?.primaryColor ?? "",
});

export const getRestaurantSettingsRequest = (
  values: RestaurantSettingsFormValues
): UpdateRestaurantSettingsRequest => ({
  deliveryPrice: toKopecks(values.deliveryPrice),
  primaryColor: values.primaryColor.trim() || null,
});

export const restaurantSettingsFormValidationSchema: yup.ObjectSchema<RestaurantSettingsFormValues> =
  yup.object({
    deliveryPrice: yup
      .number()
      .typeError("Введите цену доставки")
      .min(0, "Цена доставки не должна быть отрицательной")
      .max(
        DELIVERY_PRICE_MAX_RUBLES,
        `Цена доставки не должна превышать ${formatKopecks(DELIVERY_PRICE_MAX)}`
      )
      .required("Введите цену доставки"),
    primaryColor: restaurantPrimaryColorSchema.default(""),
  });
