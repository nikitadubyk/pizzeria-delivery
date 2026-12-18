"use client";

import { useField } from "formik";
import {
  DeliveryTimePicker,
  type DeliveryTimePickerProps,
} from "../delivery-time-picker";
import { controlError } from "./control-error";

export type DeliveryTimeFieldProps = Omit<
  DeliveryTimePickerProps,
  "value" | "error" | "onChange"
> & { name: string };

export const DeliveryTimeField = ({
  name,
  ...props
}: DeliveryTimeFieldProps) => {
  const [field, meta, helpers] = useField<string>(name);
  return (
    <DeliveryTimePicker
      {...props}
      value={field.value ?? ""}
      error={controlError(meta)}
      onChange={(value) => {
        void helpers.setTouched(true, false);
        void helpers.setValue(value);
      }}
    />
  );
};
