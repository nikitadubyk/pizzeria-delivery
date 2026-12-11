"use client";

import {
  PasswordInput as MantinePasswordInput,
  TextInput as MantineTextInput,
  type PasswordInputProps,
  type TextInputProps,
} from "@mantine/core";

export type AppInputProps = TextInputProps;
export type AppPasswordInputProps = PasswordInputProps;

export function Input(props: AppInputProps) {
  return <MantineTextInput {...props} />;
}

export function PasswordInput(props: AppPasswordInputProps) {
  return <MantinePasswordInput {...props} />;
}
