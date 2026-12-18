"use client";

import { useField } from "formik";
import { AddressInput, type AppAddressInputProps } from "../address-input";
import { controlError } from "./control-error";

export type AddressInputFieldProps = Omit<
  AppAddressInputProps,
  "name" | "value" | "error" | "onChange"
> & {
  name: string;
  onChange?: AppAddressInputProps["onChange"];
};

export const AddressInputField = ({
  name,
  onBlur,
  onChange,
  ...props
}: AddressInputFieldProps) => {
  const [field, meta, helpers] = useField<string>(name);
  return (
    <AddressInput
      {...props}
      name={name}
      value={field.value ?? ""}
      error={controlError(meta)}
      onBlur={(event) => {
        field.onBlur(event);
        onBlur?.(event);
      }}
      onChange={(value, coordinates) => {
        void helpers.setValue(value);
        onChange?.(value, coordinates);
      }}
    />
  );
};
