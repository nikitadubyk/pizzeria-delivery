import * as yup from "yup";

export const deliveryAddressSchema = yup
  .string()
  .trim()
  .required("Введите улицу и дом")
  .max(250, "До 250 символов")
  .matches(/\p{L}/u, "Укажите улицу")
  .matches(/\d/, "Укажите номер дома");
