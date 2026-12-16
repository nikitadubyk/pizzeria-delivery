import dayjs from "dayjs";
import parsePhoneNumber from "libphonenumber-js/max";
import * as yup from "yup";
import type {
  CaptchaRequest,
  SendCodeRequest,
  VerifyCodeRequest,
} from "@/api-contracts/customer-auth";
import {
  customerPhoneSchema,
  verificationCodeSchema,
} from "@/lib/validation/customer-auth";

const id = yup
  .string()
  .typeError("Неверный идентификатор")
  .lowercase()
  .uuid("Неверный идентификатор");

export const captchaSchema: yup.ObjectSchema<CaptchaRequest> = yup.object({
  requestId: id.required(),
  previousAttemptId: id.optional(),
  phone: customerPhoneSchema.transform((_, value: unknown) => {
    if (
      typeof value !== "string" ||
      value.length > 32 ||
      !/^[+\d ()-]+$/.test(value)
    )
      return "";
    const phone = parsePhoneNumber(value, {
      defaultCountry: "RU",
      extract: false,
    });
    return phone?.country === "RU" && phone.isValid() ? phone.number : "";
  }),
});
export const sendSchema: yup.ObjectSchema<SendCodeRequest> =
  captchaSchema.shape({
    captchaToken: yup
      .string()
      .strict()
      .max(2048, "Некорректная проверка")
      .required("Пройдите проверку")
      .typeError("Некорректная проверка"),
  });
export const verifySchema: yup.ObjectSchema<VerifyCodeRequest> = yup.object({
  attemptId: id.required(),
  code: verificationCodeSchema,
});
const date = yup
  .string()
  .datetime()
  .required()
  .test("calendar-date", "Укажите существующую дату в UTC", (value) => {
    const parsed = dayjs(value);
    return (
      parsed.isValid() &&
      parsed.toISOString().slice(0, 19) === value.slice(0, 19)
    );
  });
export const reportQuery = yup
  .object({
    restaurantId: yup.string().trim().max(128).required(),
    from: date,
    to: date,
  })
  .test("period", "Проверьте начало и конец периода", ({ from, to }) =>
    dayjs(from).isBefore(to)
  );
