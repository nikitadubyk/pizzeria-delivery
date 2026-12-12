"use client";

import {
  PasswordInput as MantinePasswordInput,
  TextInput as MantineTextInput,
  type PasswordInputProps,
  type TextInputProps,
} from "@mantine/core";

export type AppInputProps = TextInputProps;
export type AppPasswordInputProps = PasswordInputProps;

export const Input = (props: AppInputProps) => <MantineTextInput {...props} />;

export const PasswordInput = (props: AppPasswordInputProps) => (
  <MantinePasswordInput {...props} />
);
