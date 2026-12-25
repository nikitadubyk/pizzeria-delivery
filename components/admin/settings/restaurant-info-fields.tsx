import { IconBuildingStore } from "@tabler/icons-react";
import { useFormikContext } from "formik";

import {
  AddressInputField,
  InputField,
  PhoneInputField,
  TextareaField,
} from "@/components/ui";
import { SettingsSectionHeading } from "./settings-section-heading";
import type {
  RestaurantSettingsFormValues,
  SettingsFieldsProps,
} from "./types";

export const RestaurantInfoFields = ({ disabled }: SettingsFieldsProps) => {
  const { values, setFieldValue } =
    useFormikContext<RestaurantSettingsFormValues>();
  const { city, address, coordinates } = values;

  return (
    <section className="gap-md grid min-w-0">
      <SettingsSectionHeading
        icon={IconBuildingStore}
        title="Контакты ресторана"
      />
      <div className="gap-md grid max-w-3xl sm:grid-cols-2">
        <InputField
          name="city"
          label="Город"
          autoComplete="address-level2"
          disabled={disabled}
          onChange={(event) => {
            if (coordinates && event.currentTarget.value.trim() !== city.trim())
              void setFieldValue("coordinates", null, false);
          }}
        />
        <PhoneInputField
          name="phone"
          id="restaurant-phone"
          label="Телефон"
          autoComplete="tel"
          disabled={disabled}
        />
        <AddressInputField
          name="address"
          className="sm:col-span-2"
          label="Адрес ресторана"
          city={city.trim() || undefined}
          disabled={disabled}
          onChange={(text, next) => {
            if (
              next === coordinates ||
              (!next && text.trim() === address.trim())
            )
              return;
            void setFieldValue("coordinates", next, false);
          }}
        />
        <TextareaField
          name="addressComment"
          label="Комментарий к адресу"
          placeholder="Например, вход со двора"
          minRows={2}
          autosize
          maxRows={4}
          disabled={disabled}
          className="sm:col-span-2"
        />
      </div>
    </section>
  );
};
