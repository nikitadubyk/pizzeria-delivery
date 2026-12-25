"use client";

import { useField } from "formik";
import { AddressInputField, InputField, TextareaField } from "@/components/ui";
import type { DeliveryAddress, DeliveryAddressFieldProps } from "./types";

export { addressFormSchema, emptyDeliveryAddress } from "./config";
export type { DeliveryAddress, DeliveryAddressFieldProps } from "./types";

export const DeliveryAddressField = ({
  name,
  city,
  disabled,
}: DeliveryAddressFieldProps) => {
  const [{ value: coordinates }, , { setValue: setCoordinates }] = useField<
    DeliveryAddress["coordinates"]
  >(`${name}.coordinates`);

  return (
    <fieldset className="text-text grid min-w-0 gap-4" disabled={disabled}>
      <legend className="text-h4 mb-4">Адрес доставки</legend>
      <AddressInputField
        name={`${name}.address`}
        city={city}
        label="Улица, дом и квартира"
        placeholder="ул. Лесная, д. 12, кв. 34"
        disabled={disabled}
        onChange={(_, next) => {
          if (coordinates !== next) void setCoordinates(next, false);
        }}
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <InputField
          name={`${name}.entrance`}
          label="Подъезд"
          autoComplete="off"
        />
        <InputField name={`${name}.floor`} label="Этаж" autoComplete="off" />
        <InputField
          name={`${name}.intercom`}
          label="Домофон"
          autoComplete="off"
          className="col-span-2 sm:col-span-1"
        />
      </div>
      <TextareaField
        name={`${name}.comment`}
        label="Комментарий для курьера"
        placeholder="Например, вход со двора"
        minRows={2}
        autosize
        maxRows={4}
      />
    </fieldset>
  );
};
