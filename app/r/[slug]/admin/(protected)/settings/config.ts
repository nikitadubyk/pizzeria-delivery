import type { FormikErrors } from "formik";
import * as yup from "yup";

import {
  DELIVERY_PRICE_MAX,
  PAYMENT_METHODS,
  type RestaurantSettingsDto,
  type UpdateRestaurantSettingsRequest,
} from "@/api-contracts";
import type { RestaurantSettingsFormValues } from "@/components/admin/settings/types";
import { getChangedFields } from "@/lib/changed-fields";
import { formatKopecks, fromKopecks, toKopecks } from "@/lib/money";
import {
  contactFields,
  orderSettingsFields,
  restaurantPrimaryColorSchema,
  scheduleFields,
} from "@/lib/validation/restaurant-settings";

const DELIVERY_PRICE_MAX_RUBLES = fromKopecks(DELIVERY_PRICE_MAX);

export const settingsTabLabels = {
  general: "Основная информация",
  appearance: "Стилистика сайта",
};

export const getInvalidSettingsTab = (
  errors: FormikErrors<RestaurantSettingsFormValues>
): keyof typeof settingsTabLabels | null => {
  const fields = Object.keys(errors);
  if (fields.some((field) => field !== "primaryColor")) return "general";
  return errors.primaryColor ? "appearance" : null;
};

export const getRestaurantSettingsFormInitialValues = (
  settings: RestaurantSettingsDto
): RestaurantSettingsFormValues => ({
  ...settings,
  city: settings.city ?? "",
  address: settings.address ?? "",
  addressComment: settings.addressComment ?? "",
  phone: settings.phone ?? "",
  deliveryPrice: fromKopecks(settings.deliveryPrice),
  primaryColor: settings.primaryColor ?? "",
});

export const getRestaurantSettingsRequest = (
  values: RestaurantSettingsFormValues
): RestaurantSettingsDto => ({
  ...values,
  city: values.city.trim() || null,
  address: values.address.trim() || null,
  addressComment: values.addressComment.trim() || null,
  phone: values.phone.trim() || null,
  deliveryPrice: toKopecks(values.deliveryPrice),
  paymentMethods: PAYMENT_METHODS.filter((method) =>
    values.paymentMethods.includes(method)
  ),
  primaryColor: values.primaryColor.trim().toLowerCase() || null,
});

export const getRestaurantSettingsPatch = (
  values: RestaurantSettingsFormValues,
  initialValues: RestaurantSettingsFormValues
): UpdateRestaurantSettingsRequest | null => {
  const submitted = values.deliveryEnabled
    ? values
    : {
        ...values,
        deliveryPrice: initialValues.deliveryPrice,
        leadMinutes: initialValues.leadMinutes,
        intervalMinutes: initialValues.intervalMinutes,
      };
  const current = getRestaurantSettingsRequest(submitted);
  const initial = getRestaurantSettingsRequest(initialValues);
  // Manual edits clear coordinates. Undoing the edit should keep the saved point.
  if (current.city === initial.city && current.address === initial.address) {
    current.coordinates ??= initial.coordinates;
  }
  return getChangedFields(current, initial);
};

const deliveryPriceSchema = yup
  .number()
  .typeError("Введите цену доставки")
  .min(0, "Цена доставки не должна быть отрицательной")
  .max(
    DELIVERY_PRICE_MAX_RUBLES,
    `Цена доставки не должна превышать ${formatKopecks(DELIVERY_PRICE_MAX)}`
  )
  .required("Введите цену доставки");

export const hasRestaurantSettingsChanges = (
  values: RestaurantSettingsFormValues,
  initialValues: RestaurantSettingsFormValues
): boolean => {
  // Formik validates on submit. Don't convert unfinished price input to kopecks during render.
  if (
    values.deliveryEnabled &&
    values.deliveryPrice !== initialValues.deliveryPrice &&
    !deliveryPriceSchema.isValidSync(values.deliveryPrice)
  )
    return true;
  return getRestaurantSettingsPatch(values, initialValues) !== null;
};

const settingsSchema = yup.object({
  ...scheduleFields,
  ...orderSettingsFields,
  city: contactFields.city.ensure(),
  address: contactFields.address.ensure(),
  phone: contactFields.phone.ensure(),
  addressComment: contactFields.addressComment.ensure(),
  deliveryPrice: deliveryPriceSchema,
  primaryColor: restaurantPrimaryColorSchema.default(""),
});
const settingsWithoutDelivery = settingsSchema.omit([
  "deliveryPrice",
  "leadMinutes",
  "intervalMinutes",
]);

export const restaurantSettingsFormValidationSchema: yup.ObjectSchema<RestaurantSettingsFormValues> =
  settingsSchema.when(".deliveryEnabled", {
    is: false,
    then: () => settingsWithoutDelivery,
  });
