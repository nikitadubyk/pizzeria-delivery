"use client";

import { useField } from "formik";
import { PinInput, type AppPinInputProps } from "../pin-input";
import { controlError } from "./control-error";

export type PinInputFieldProps = Omit<
  AppPinInputProps,
  "name" | "error" | "value" | "defaultValue"
> & { name: string };

export function PinInputField({
  name,
  onBlur,
  onChange,
  ...props
}: PinInputFieldProps) {
  const [field, meta, helpers] = useField<string>(name);
  return (
    <PinInput
      {...props}
      name={name}
      value={field.value}
      error={controlError(meta)}
      onChange={(value) => {
        void helpers.setValue(value);
        onChange?.(value);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          void helpers.setTouched(true);
        onBlur?.(event);
      }}
    />
  );
}
