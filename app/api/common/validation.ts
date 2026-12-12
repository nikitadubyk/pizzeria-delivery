import * as yup from "yup";

export const requiredIdSchema = (message: string) =>
  yup.string().trim().required(message);

const atLeastOneField = {
  name: "at-least-one-field",
  message: "Передайте хотя бы одно поле для обновления",
  test: (value: object | undefined) =>
    !!value && Object.values(value).some((field) => field !== undefined),
};

export function patchSchema<T extends yup.AnyObject>(
  schema: yup.ObjectSchema<T>
) {
  return schema.partial().stripUnknown().test(atLeastOneField);
}

export const removeImageRequestSchema = yup.object({
  imageRevision: yup.number().integer().min(0).max(2_147_483_647).required(),
});
