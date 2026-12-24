"use client";

import { IconClock } from "@tabler/icons-react";
import { useFormikContext } from "formik";

import type { RestaurantScheduleSettings } from "@/api-contracts/restaurant-settings";
import {
  Button,
  CheckboxField,
  InputField,
  SelectField,
} from "@/components/ui";
import { cn } from "@/lib/class-names";
import { deliveryDayCount } from "@/lib/delivery-time";

import {
  deliveryIntervalOptions,
  getWeekFromFirstDay,
  workingTimeFields,
  workingWeek,
} from "./config";
import { SettingsSectionHeading } from "./settings-section-heading";
import type { WorkingHoursFieldsProps } from "./types";

const rowLayout = "gap-sm @xl:grid-cols-[9rem_1fr_1fr_8rem]";

export const WorkingHoursFields = ({ disabled }: WorkingHoursFieldsProps) => {
  const { values, setFieldValue } =
    useFormikContext<RestaurantScheduleSettings>();
  const copiedWeek = getWeekFromFirstDay(values.workingHours);

  return (
    <section className="gap-md border-border pt-lg grid min-w-0 border-t">
      <SettingsSectionHeading icon={IconClock} title="Время работы" />
      <div className="divide-border @container max-w-3xl divide-y">
        <div
          className={cn(
            rowLayout,
            "pb-xs text-caption-strong text-muted hidden @xl:grid"
          )}
          aria-hidden="true"
        >
          <span>День недели</span>
          {workingTimeFields.map(({ key, label }) => (
            <span key={key}>{label}</span>
          ))}
        </div>
        {workingWeek.map(({ day, label }, index) => {
          const name = `workingHours[${day}]`;
          const shift = values.workingHours[day];
          return (
            <div
              className={cn(rowLayout, "py-sm grid grid-cols-2 items-center")}
              role="group"
              aria-label={label}
              key={day}
            >
              <span className="text-label-lg">{label}</span>
              <CheckboxField
                name={`${name}.closed`}
                className="justify-self-end @xl:order-last"
                label="Выходной"
                aria-label={`${label}, выходной`}
                disabled={disabled}
              />
              {workingTimeFields.map(({ key, label: timeLabel }) => (
                <InputField
                  key={key}
                  type="time"
                  name={`${name}.${key}`}
                  label={timeLabel}
                  classNames={{ label: "@xl:sr-only" }}
                  aria-label={`${label}, ${timeLabel.toLowerCase()}`}
                  disabled={disabled || shift.closed}
                />
              ))}
              {index === 0 && copiedWeek && (
                <Button
                  type="button"
                  variant="ghost"
                  size="compact-sm"
                  className="text-caption-strong col-span-full min-h-7! justify-self-start px-0! shadow-none! @xl:order-last @xl:col-start-2"
                  classNames={{ label: "underline underline-offset-2" }}
                  disabled={disabled}
                  onClick={() => void setFieldValue("workingHours", copiedWeek)}
                >
                  Применить ко всем дням
                </Button>
              )}
            </div>
          );
        })}
      </div>
      <div className="gap-md grid max-w-3xl sm:grid-cols-2">
        <SelectField
          label="Интервал доставки"
          name="intervalMinutes"
          data={deliveryIntervalOptions}
          disabled={disabled}
          allowDeselect={false}
        />
        <InputField
          name="leadMinutes"
          label="Минимальное время доставки, мин"
          type="number"
          min={0}
          step={1}
          disabled={disabled}
        />
      </div>
      <p className="text-body-sm text-muted">
        Предзаказ доступен на {deliveryDayCount} дней, включая сегодня.
      </p>
    </section>
  );
};
