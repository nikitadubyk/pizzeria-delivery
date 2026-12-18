import * as yup from "yup";
import {
  deliveryTimeUnavailable,
  isDeliveryTimeAvailable,
  type DeliverySchedule,
} from "../delivery-time";

export const deliveryTimeSchema = (schedule: DeliverySchedule) =>
  yup
    .string()
    .required("Выберите время доставки")
    .test(
      "available-delivery-time",
      deliveryTimeUnavailable,
      (value) => !value || isDeliveryTimeAvailable(schedule, value)
    );
