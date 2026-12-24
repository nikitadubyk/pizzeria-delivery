import * as yup from "yup";

import {
  DELIVERY_PRICE_MAX,
  type RestaurantSettingsDto,
  type UpdateRestaurantSettingsRequest,
} from "@/api-contracts";
import { getChangedFields } from "@/lib/changed-fields";
import { formatKopecks, fromKopecks, toKopecks } from "@/lib/money";
import {
  restaurantPrimaryColorSchema,
  scheduleFields,
} from "@/lib/validation/restaurant-settings";

import type { RestaurantSettingsFormValues } from "./types";

const DELIVERY_PRICE_MAX_RUBLES = fromKopecks(DELIVERY_PRICE_MAX);

export const getRestaurantSettingsFormInitialValues = (
  settings: RestaurantSettingsDto
): RestaurantSettingsFormValues => ({
  ...settings,
  deliveryPrice: fromKopecks(settings.deliveryPrice),
  primaryColor: settings.primaryColor ?? "",
});

export const getRestaurantSettingsRequest = (
  values: RestaurantSettingsFormValues
): RestaurantSettingsDto => ({
  ...values,
  deliveryPrice: toKopecks(values.deliveryPrice),
  primaryColor: values.primaryColor.trim() || null,
});

export const getRestaurantSettingsPatch = (
  values: RestaurantSettingsFormValues,
  initialValues: RestaurantSettingsFormValues
): UpdateRestaurantSettingsRequest | null =>
  getChangedFields(
    getRestaurantSettingsRequest(values),
    getRestaurantSettingsRequest(initialValues)
  );

export const restaurantSettingsFormValidationSchema: yup.ObjectSchema<RestaurantSettingsFormValues> =
  yup.object({
    ...scheduleFields,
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
