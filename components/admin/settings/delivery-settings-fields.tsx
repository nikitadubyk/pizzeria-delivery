import { IconTruckDelivery } from "@tabler/icons-react";
import { useFormikContext } from "formik";

import {
  InputField,
  PriceInputField,
  SelectField,
  ToggleField,
} from "@/components/ui";
import { deliveryIntervalOptions } from "./config";
import { SettingsSectionHeading } from "./settings-section-heading";
import type {
  RestaurantSettingsFormValues,
  SettingsFieldsProps,
} from "./types";

export const DeliverySettingsFields = ({ disabled }: SettingsFieldsProps) => {
  const { values } = useFormikContext<RestaurantSettingsFormValues>();
  return (
    <section className="gap-md border-border pt-lg grid min-w-0 border-t">
      <SettingsSectionHeading icon={IconTruckDelivery} title="Доставка" />
      <ToggleField
        name="deliveryEnabled"
        label="Доставка доступна"
        disabled={disabled}
      />
      {values.deliveryEnabled && (
        <div className="gap-md grid max-w-3xl lg:grid-cols-3 lg:items-end">
          <PriceInputField
            autoComplete="off"
            disabled={disabled}
            label="Стоимость доставки, ₽"
            name="deliveryPrice"
          />
          <InputField
            name="leadMinutes"
            label="Минимальное время, мин"
            type="number"
            min={0}
            step={1}
            disabled={disabled}
          />
          <SelectField
            label="Интервал доставки"
            name="intervalMinutes"
            data={deliveryIntervalOptions}
            disabled={disabled}
            allowDeselect={false}
          />
        </div>
      )}
    </section>
  );
};
