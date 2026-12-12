import { patchSchema, requiredIdSchema } from "@/app/api/common/validation";
import {
  MIN_PASSWORD_LENGTH,
  RESTAURANT_USER_ROLES,
  USER_EMAIL_MAX_LENGTH,
  USER_LIST_DEFAULT_LIMIT,
  USER_LIST_MAX_LIMIT,
  USER_NAME_MAX_LENGTH,
  USER_PHONE_PATTERN,
} from "@/api-contracts";
import { createSearchPaginationSchema } from "@/app/api/common/list-query";
import { passwordByteLengthTest } from "@/lib/validation/password";
import * as yup from "yup";

const nameSchema = yup
  .string()
  .trim()
  .max(
    USER_NAME_MAX_LENGTH,
    `Имя не должно превышать ${USER_NAME_MAX_LENGTH} символов`
  )
  .required("Имя пользователя обязательно");

const passwordSchema = yup
  .string()
  .min(
    MIN_PASSWORD_LENGTH,
    `Пароль должен содержать не менее ${MIN_PASSWORD_LENGTH} символов`
  )
  .test(passwordByteLengthTest)
  .required("Пароль обязателен");

export const superAdminLoginRequestSchema = yup.object({
  email: yup
    .string()
    .trim()
    .lowercase()
    .email("Введите корректный email")
    .required("Введите email"),
  password: passwordSchema.required("Введите пароль"),
});

export const superAdminRefreshRequestSchema = yup.object({
  refreshToken: yup.string().trim().required("Refresh token обязателен"),
});

export const authorizationHeaderSchema = yup.object({
  authorization: yup
    .string()
    .trim()
    .matches(/^Bearer \S+$/, "Требуется авторизация")
    .required("Требуется авторизация"),
});

export const restaurantUserListQuerySchema = createSearchPaginationSchema({
  defaultLimit: USER_LIST_DEFAULT_LIMIT,
  maxLimit: USER_LIST_MAX_LIMIT,
});

export const restaurantUserPathParamsSchema = yup.object({
  userId: requiredIdSchema("Идентификатор пользователя обязателен"),
});

const restaurantIdSchema = requiredIdSchema("Выберите ресторан");

const phoneSchema = yup
  .string()
  .trim()
  .matches(USER_PHONE_PATTERN, "Введите корректный номер телефона")
  .required("Телефон обязателен");

const optionalEmailSchema = yup
  .string()
  .nullable()
  .trim()
  .lowercase()
  .transform((value) => (value === "" ? null : value))
  .email("Введите корректный email")
  .max(
    USER_EMAIL_MAX_LENGTH,
    `Email не должен превышать ${USER_EMAIL_MAX_LENGTH} символов`
  )
  .optional();

const restaurantUserRoleSchema = yup
  .mixed<(typeof RESTAURANT_USER_ROLES)[number]>()
  .oneOf(RESTAURANT_USER_ROLES, "Выберите корректную роль")
  .required("Роль обязательна");

export const createRestaurantUserRequestSchema = yup.object({
  restaurantId: restaurantIdSchema,
  name: nameSchema,
  phone: phoneSchema,
  email: optionalEmailSchema,
  password: passwordSchema,
  role: restaurantUserRoleSchema,
  isActive: yup.boolean().optional(),
});

export const updateRestaurantUserRequestSchema = patchSchema(
  createRestaurantUserRequestSchema
);

export const employeeListQuerySchema = restaurantUserListQuerySchema;

export const employeePathParamsSchema = yup.object({
  employeeId: requiredIdSchema("Идентификатор сотрудника обязателен"),
});

export const createEmployeeRequestSchema =
  createRestaurantUserRequestSchema.pick([
    "name",
    "phone",
    "email",
    "password",
  ]);

export const updateEmployeeRequestSchema = patchSchema(
  createEmployeeRequestSchema.omit(["password"])
);

export const updateEmployeeStatusRequestSchema = yup.object({
  isActive: yup.boolean().required("Статус сотрудника обязателен"),
});

const tokenSubject = requiredIdSchema("Идентификатор пользователя обязателен");
export const superAdminAccessSchema = yup
  .object({
    sub: tokenSubject,
    type: yup.string().oneOf(["access"]).required(),
    role: yup.string().oneOf(["SUPER_ADMIN"]).required(),
  })
  .strict();
export const superAdminRefreshSchema = yup
  .object({
    sub: tokenSubject,
    type: yup.string().oneOf(["refresh"]).required(),
  })
  .strict();
