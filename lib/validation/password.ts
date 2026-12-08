import { MAX_PASSWORD_LENGTH } from "@/api-contracts/super-admin";

export const PASSWORD_BYTE_LIMIT_MESSAGE =
  `Пароль не должен превышать ${MAX_PASSWORD_LENGTH} байта в UTF-8`;

export const isPasswordWithinByteLimit = (password: string): boolean =>
  new TextEncoder().encode(password).byteLength <= MAX_PASSWORD_LENGTH;

export const passwordByteLengthTest = {
  name: "password-byte-length",
  message: PASSWORD_BYTE_LIMIT_MESSAGE,
  test: (value: string | undefined) =>
    value === undefined || isPasswordWithinByteLimit(value),
};
