import * as yup from "yup";

export const trimmedTextSchema = yup
  .string()
  .transform((_, original: unknown) =>
    typeof original === "string" ? original.trim() : original
  )
  .typeError("Введите текст");

export function hasUniqueIds(ids?: readonly string[]): boolean {
  return !ids || new Set(ids).size === ids.length;
}
