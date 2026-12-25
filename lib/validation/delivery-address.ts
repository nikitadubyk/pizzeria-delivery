import { trimmedTextSchema } from "./common";

export const optionalDeliveryAddressSchema = trimmedTextSchema
  .max(250, "До 250 символов")
  .matches(/\p{L}/u, { message: "Укажите улицу", excludeEmptyString: true })
  .matches(/\d/, { message: "Укажите номер дома", excludeEmptyString: true });

export const deliveryAddressSchema = optionalDeliveryAddressSchema.required(
  "Введите улицу и дом"
);
