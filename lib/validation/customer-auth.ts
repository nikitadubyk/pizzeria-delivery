import * as yup from "yup";
import { VERIFICATION_CODE_LENGTH } from "@/api-contracts/customer-auth";

const phoneError = "Введите российский номер телефона";
export const customerPhoneSchema = yup
  .string()
  .matches(/^\+7\d{10}$/, phoneError)
  .required(phoneError);

const lengths = Object.values(VERIFICATION_CODE_LENGTH);
const codeError = "Введите код полностью";
export const verificationCodeSchema = yup
  .string()
  .strict()
  .typeError(codeError)
  .matches(/^\d+$/, codeError)
  .test("code-length", codeError, (code) =>
    lengths.some((length) => length === code?.length)
  )
  .required(codeError);
