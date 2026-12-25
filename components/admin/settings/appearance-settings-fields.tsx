import { ColorInput } from "@mantine/core";
import { IconPalette } from "@tabler/icons-react";
import { useField } from "formik";

import { Button } from "@/components/ui";
import { SettingsSectionHeading } from "./settings-section-heading";
import type { SettingsFieldsProps } from "./types";

export const AppearanceSettingsFields = ({ disabled }: SettingsFieldsProps) => {
  const [field, meta, { setValue }] = useField<string>("primaryColor");
  return (
    <section className="gap-md grid min-w-0">
      <SettingsSectionHeading icon={IconPalette} title="Оформление витрины" />
      <ColorInput
        className="max-w-3xl"
        description="Цвет витрины. Чтобы вернуть цвет по умолчанию, нажмите «Сбросить», затем «Сохранить»."
        disabled={disabled}
        error={meta.touched && meta.error}
        fixOnBlur={false}
        format="hex"
        inputContainer={(input) => (
          <div className="gap-sm flex flex-col items-start sm:flex-row sm:items-center">
            <div className="w-full min-w-0 flex-1">{input}</div>
            <Button
              className="shrink-0"
              disabled={disabled || field.value === ""}
              onClick={() => void setValue("")}
              type="button"
              variant="secondary"
            >
              Сбросить
            </Button>
          </div>
        )}
        label="Основной цвет"
        name={field.name}
        onBlur={field.onBlur}
        onChange={(color) => void setValue(color)}
        placeholder="#RRGGBB"
        value={field.value}
      />
    </section>
  );
};
