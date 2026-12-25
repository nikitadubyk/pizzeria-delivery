import { IconCreditCard } from "@tabler/icons-react";
import { PAYMENT_METHOD_OPTIONS } from "@/api-contracts/payments";
import { CheckboxField } from "@/components/ui";
import { SettingsSectionHeading } from "./settings-section-heading";
import type { SettingsFieldsProps } from "./types";

export const PaymentSettingsFields = ({ disabled }: SettingsFieldsProps) => (
  <section className="gap-md border-border pt-lg grid min-w-0 border-t">
    <SettingsSectionHeading icon={IconCreditCard} title="Способы оплаты" />
    <fieldset className="gap-md flex min-w-0 flex-wrap">
      <legend className="sr-only">Доступные способы оплаты</legend>
      {PAYMENT_METHOD_OPTIONS.map(({ value, label }, index) => (
        <CheckboxField
          key={value}
          name="paymentMethods"
          value={value}
          label={label}
          disabled={disabled}
          classNames={index ? { error: "sr-only" } : undefined}
        />
      ))}
    </fieldset>
  </section>
);
