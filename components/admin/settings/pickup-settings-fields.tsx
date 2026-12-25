import { IconShoppingBag } from "@tabler/icons-react";
import { ToggleField } from "@/components/ui";
import { SettingsSectionHeading } from "./settings-section-heading";
import type { SettingsFieldsProps } from "./types";

export const PickupSettingsFields = ({ disabled }: SettingsFieldsProps) => (
  <section className="gap-md border-border pt-lg grid min-w-0 border-t">
    <SettingsSectionHeading icon={IconShoppingBag} title="Самовывоз" />
    <ToggleField
      name="pickupEnabled"
      label="Самовывоз доступен"
      disabled={disabled}
    />
  </section>
);
