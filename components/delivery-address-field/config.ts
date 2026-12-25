import * as yup from "yup";
import { optionalDeliveryAddressSchema } from "@/lib/validation/delivery-address";
import type { DeliveryAddress } from "./types";

export const emptyDeliveryAddress: DeliveryAddress = {
  address: "",
  coordinates: null,
  entrance: "",
  floor: "",
  intercom: "",
  comment: "",
};

export const addressFormSchema = yup
  .object({
    address: optionalDeliveryAddressSchema,
    entrance: yup.string(),
    floor: yup.string(),
    intercom: yup.string(),
    comment: yup.string(),
  })
  .nullable();
