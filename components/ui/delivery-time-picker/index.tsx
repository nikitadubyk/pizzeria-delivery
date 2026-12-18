"use client";

import { useId, useState } from "react";
import {
  deliveryCutoff,
  deliveryTimeUnavailable,
  findDeliverySlot,
  type DeliverySlot,
} from "@/lib/delivery-time";
import { Button } from "../button";
import { DeliveryTimeDialog } from "./delivery-time-dialog";
import { DeliveryTimeOptions, quickButtonClass } from "./delivery-time-options";
import { dateLabel } from "./labels";
import type { DeliveryTimePickerProps } from "./types";
import { useDeliveryDays } from "./use-delivery-days";

export type { DeliveryTimePickerProps } from "./types";
export type { DeliverySchedule } from "@/lib/delivery-time";

export const DeliveryTimePicker = ({
  schedule,
  value,
  onChange,
  disabled,
  error,
}: DeliveryTimePickerProps) => {
  const days = useDeliveryDays(schedule);
  const [dialogDate, setDialogDate] = useState<string | null>(null);
  const errorId = useId();
  const selected = days && value ? findDeliverySlot(days, value) : undefined;
  const day = selected?.day ?? days?.find((item) => item.slots.length);
  const unavailable = days && value && !selected;
  const message = error ?? (unavailable ? deliveryTimeUnavailable : undefined);

  function select(slot: DeliverySlot) {
    if (slot.start.valueOf() <= deliveryCutoff(schedule.leadMinutes)) return;
    onChange(slot.start.toISOString());
    setDialogDate(null);
  }

  const options = {
    nearest: days?.[0]?.slots[0],
    selected: selected?.slot,
    onSelect: select,
  };
  const dialogDay = days?.find(
    (item) => item.date === dialogDate && item.slots.length
  );

  return (
    <fieldset
      className="text-text min-w-0"
      disabled={disabled}
      aria-describedby={message ? errorId : undefined}
    >
      <legend className="text-h4 mb-4">
        Время доставки
        {days && day && day !== days[0] && (
          <span className="text-primary-ink text-label ml-2">
            {dateLabel(day.date, days.indexOf(day)).full}
          </span>
        )}
      </legend>
      {!days ? (
        <div
          className="bg-surface-muted h-11 animate-pulse rounded-xl"
          aria-label="Загрузка времени доставки"
          role="status"
        />
      ) : !day ? (
        <p role="status" className="text-body-sm text-muted">
          На ближайшие дни нет доступного времени доставки.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <DeliveryTimeOptions quick day={day} {...options} />
            <Button
              type="button"
              className={quickButtonClass}
              classNames={{ label: "whitespace-normal" }}
              variant="muted"
              aria-haspopup="dialog"
              aria-expanded={dialogDate !== null}
              onClick={() => setDialogDate(day.date)}
            >
              Другое время
            </Button>
          </div>
          <DeliveryTimeDialog
            opened={dialogDate !== null && !disabled}
            onClose={() => setDialogDate(null)}
            days={days}
            day={dialogDay ?? day}
            onDayChange={setDialogDate}
            {...options}
          />
        </>
      )}
      {message && (
        <p
          className="text-caption text-danger-active mt-2"
          role="alert"
          id={errorId}
        >
          {message}
        </p>
      )}
    </fieldset>
  );
};
