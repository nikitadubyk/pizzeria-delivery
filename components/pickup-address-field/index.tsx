"use client";

import { Radio } from "@mantine/core";
import {
  IconCheck,
  IconClock,
  IconMapPin,
  IconPhone,
} from "@tabler/icons-react";
import { useField } from "formik";
import { useEffect } from "react";
import { controlError } from "@/components/ui/fields/control-error";
import type { PickupAddressFieldProps, PickupPoint } from "./types";

export { pickupPointIdSchema } from "./config";
export type { PickupAddressFieldProps, PickupPoint } from "./types";

const PointDetails = ({ name, address, hours, phone }: PickupPoint) => (
  <span className="grid min-w-0 flex-1 gap-3 wrap-anywhere">
    <span className="grid gap-0.5">
      <span className="text-label-lg">{address}</span>
      <span className="text-body-sm text-muted">{name}</span>
    </span>
    <span className="text-body-sm text-text flex flex-wrap gap-x-5 gap-y-1.5">
      <span className="flex items-center gap-2">
        <IconClock size={17} aria-hidden className="text-muted shrink-0" />
        {hours}
      </span>
      {phone && (
        <span className="flex items-center gap-2">
          <IconPhone size={17} aria-hidden className="text-muted shrink-0" />
          {phone}
        </span>
      )}
    </span>
  </span>
);

export const PickupAddressField = ({
  name,
  points,
  disabled,
}: PickupAddressFieldProps) => {
  const [{ value }, meta, { setValue, setTouched }] = useField<string | null>(
    name
  );
  const single = points.length === 1 ? points[0] : undefined;
  const selectedId =
    single?.id ?? points.find((point) => point.id === value)?.id ?? null;

  // Keep the submitted ID in sync when the available locations change.
  useEffect(() => {
    if (selectedId !== value) void setValue(selectedId);
  }, [selectedId, value, setValue]);

  if (points.length <= 1) {
    return (
      <section className="text-text grid min-w-0 gap-4">
        <h2 className="text-h4">Адрес самовывоза</h2>
        {single ? (
          <div className="border-primary bg-primary-soft text-primary-ink flex items-start gap-3 rounded-2xl border p-3 md:p-4">
            <IconMapPin
              size={22}
              aria-hidden
              className="hidden shrink-0 md:block"
            />
            <PointDetails {...single} />
            <IconCheck size={20} aria-hidden className="shrink-0" />
          </div>
        ) : (
          <p role="status" className="text-body-sm text-muted">
            Самовывоз сейчас недоступен
          </p>
        )}
      </section>
    );
  }

  return (
    <Radio.Group
      name={name}
      label="Адрес самовывоза"
      classNames={{ label: "text-h4 mb-4" }}
      value={selectedId ?? ""}
      error={controlError(meta)}
      onChange={(id) => {
        if (id === selectedId) return;
        void setTouched(true, false);
        void setValue(id);
      }}
    >
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        {points.map((point) => (
          <Radio.Card
            key={point.id}
            value={point.id}
            disabled={disabled}
            tabIndex={point.id === (selectedId ?? points[0].id) ? 0 : -1}
            className="min-w-0 items-start gap-3 p-3 md:p-4"
          >
            <IconMapPin
              size={22}
              aria-hidden
              className="hidden shrink-0 md:block"
            />
            <PointDetails {...point} />
            <Radio.Indicator disabled={disabled} />
          </Radio.Card>
        ))}
      </div>
    </Radio.Group>
  );
};
