import * as yup from "yup";
import {
  customerPhoneSchema,
  verificationCodeSchema,
} from "@/lib/validation/customer-auth";

export const phoneSchema = yup.object({ phone: customerPhoneSchema });
export const codeSchema = (digits: number) =>
  yup.object({
    code: verificationCodeSchema.length(digits, "Введите код полностью"),
  });

export const actionClassName =
  "min-h-13! h-auto! disabled:not-data-loading:bg-primary-soft! disabled:not-data-loading:text-primary-ink! min-w-0 px-3! py-3! shadow-none! [&_.mantine-Button-label]:whitespace-normal [&_.mantine-Button-label]:text-center";
export const phoneInputClassName =
  "text-h4 sm:text-h3 bg-text/5 placeholder:text-text/40 h-15 rounded-2xl border-transparent px-4 hover:bg-text/5 hover:border-primary/30 focus:border-primary/60 focus:ring-0 sm:h-16";
