"use client";

import { MultiSelect, type MultiSelectProps } from "@mantine/core";
import { useField } from "formik";

import { comboboxDefaults } from "@/components/theme-combobox";

import { controlError } from "./control-error";

export type MultiSelectFieldProps = Omit<
  MultiSelectProps,
  "name" | "error" | "value" | "defaultValue"
> & {
  name: string;
};

export function MultiSelectField({
  comboboxProps,
  name,
  onBlur,
  onChange,
  ...props
}: MultiSelectFieldProps) {
  const [field, meta, helpers] = useField<string[]>(name);

  return (
    <MultiSelect
      {...props}
      comboboxProps={comboboxProps && { ...comboboxDefaults, ...comboboxProps }}
      error={controlError(meta)}
      name={name}
      onBlur={(event) => {
        field.onBlur(event);
        onBlur?.(event);
      }}
      onChange={(value) => {
        void helpers.setValue(value);
        onChange?.(value);
      }}
      value={field.value}
    />
  );
}
