"use client";

import { useField } from "formik";

import { Select, type AppSelectProps, type SelectValue } from "../select";
import { controlError } from "./control-error";

export type SelectFieldProps<Value extends SelectValue = string> = Omit<
  AppSelectProps<Value>,
  "name" | "error" | "value" | "defaultValue"
> & {
  name: string;
};

export const SelectField = <Value extends SelectValue = string>({
  name,
  onBlur,
  onChange,
  ...selectProps
}: SelectFieldProps<Value>) => {
  const [field, meta, helpers] = useField<Value | null>(name);

  return (
    <Select<Value>
      {...selectProps}
      error={controlError(meta)}
      name={name}
      onBlur={(event) => {
        field.onBlur(event);
        onBlur?.(event);
      }}
      onChange={(value, option) => {
        void helpers.setValue(value);
        onChange?.(value, option);
      }}
      value={field.value}
    />
  );
};
